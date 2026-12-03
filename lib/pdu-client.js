/**
 * PDU HTTP client for the Terpress/DPDU web interface (model DPDUv3L and
 * siblings). The device authenticates with a client-side HMAC-SHA1 challenge
 * and keeps the session per client IP, without cookies:
 *
 *   sha1   = SHA1(password) as lowercase hex
 *   random = 20 chars from the login page's alphabet
 *   port   = HMAC-SHA1(key = sha1, message = random) as lowercase hex
 *   POST /EN/login.cgi  ip=<user>&port=<hmac>&radom=<random>
 *
 * Data pages are semicolon separated text; the control page returns a CSRF
 * token that the write endpoint requires.
 */
import { createHash, createHmac } from 'node:crypto'

const RANDOM_CHARS = 'ABCDEFGHJKMNPQRSTWXYZabcdefhijkmnprstwxyz2345678'
const REQUEST_TIMEOUT_MS = 8000
const PAGE_CACHE_MS = 20000
const ABOUT_CACHE_MS = 300000

export class PduError extends Error {
  constructor(code, message, details) {
    super(message)
    this.name = 'PduError'
    this.code = code
    this.details = details
  }
}

export function normalizeBaseUrl(value) {
  let text = String(value ?? '').trim()
  if (!text) throw new PduError('invalid-base-url', '请填写 PDU 的 IP 地址')
  if (!/^https?:\/\//i.test(text)) text = 'http://' + text
  let url
  try {
    url = new URL(text)
  } catch {
    throw new PduError('invalid-base-url', `无法识别的设备地址：${value}`)
  }
  if (!url.hostname) throw new PduError('invalid-base-url', `无法识别的设备地址：${value}`)
  return url.origin + url.pathname.replace(/\/+$/, '')
}

function randomToken(length) {
  let out = ''
  for (let i = 0; i < length; i += 1) {
    out += RANDOM_CHARS[Math.floor(Math.random() * RANDOM_CHARS.length)]
  }
  return out
}

function numberField(value) {
  const n = Number.parseFloat(String(value ?? '').replace(/[^\d.+-]/g, ''))
  return Number.isFinite(n) ? n : null
}

function textField(value) {
  const text = String(value ?? '').trim()
  return text && text !== '-' ? text : null
}

function looksLikeLoginPage(text) {
  return /action\s*=\s*["']?login\.cgi/i.test(text) || /name\s*=\s*["']?radom/i.test(text)
}

/** Split a semicolon record, dropping only the trailing empty field. */
function fields(text) {
  const list = String(text ?? '').split(';')
  while (list.length && list[list.length - 1] === '') list.pop()
  return list
}

export class PduClient {
  constructor(options = {}) {
    this.logger = options.logger ?? null
    this.connection = null
    this.sessionStartedAt = 0
    this.pageCache = null
    this.pageCachedAt = 0
    this.aboutCache = null
    this.aboutCachedAt = 0
    this.loginPromise = null
  }

  /** Store the login material; the next request opens a session. */
  configure(connection) {
    this.connection = {
      baseUrl: normalizeBaseUrl(connection.baseUrl),
      username: String(connection.username ?? '').trim(),
      password: String(connection.password ?? ''),
    }
    this.sessionStartedAt = 0
    this.pageCache = null
    this.aboutCache = null
    return this.connection
  }

  forget() {
    this.connection = null
    this.sessionStartedAt = 0
    this.pageCache = null
    this.aboutCache = null
  }

  get configured() {
    return Boolean(this.connection && this.connection.username && this.connection.password)
  }

  requireConnection() {
    if (!this.configured) {
      throw new PduError('not-configured', '还没有连接 PDU，请先在侧边栏填写设备 IP、用户名和密码')
    }
    return this.connection
  }

  url(path) {
    return this.requireConnection().baseUrl + path
  }

  async fetchText(path, options = {}) {
    const connection = this.requireConnection()
    const headers = { 'cache-control': 'no-cache' }
    let body
    if (options.method === 'POST') {
      headers['content-type'] = 'application/x-www-form-urlencoded'
      body = options.body
    }
    let response
    try {
      response = await fetch(connection.baseUrl + path, {
        method: options.method ?? 'GET',
        headers,
        body,
        redirect: 'follow',
        signal: AbortSignal.timeout(options.timeoutMs ?? REQUEST_TIMEOUT_MS),
      })
    } catch (cause) {
      const message = cause?.name === 'TimeoutError'
        ? `连接 PDU 超时（${connection.baseUrl}）`
        : `无法连接 PDU（${connection.baseUrl}）：${cause?.message ?? cause}`
      throw new PduError('unreachable', message)
    }
    const buffer = Buffer.from(await response.arrayBuffer())
    if (!response.ok) {
      throw new PduError('http-error', `PDU 返回 HTTP ${response.status}`, { status: response.status })
    }
    return buffer.toString('utf8')
  }

  /** Open one authenticated session. Concurrent callers share one login. */
  async login() {
    if (this.loginPromise) return this.loginPromise
    this.loginPromise = this.performLogin().finally(() => {
      this.loginPromise = null
    })
    return this.loginPromise
  }

  async performLogin() {
    const connection = this.requireConnection()
    const sha1 = createHash('sha1').update(connection.password, 'utf8').digest('hex')
    const random = randomToken(20)
    const signature = createHmac('sha1', sha1).update(random, 'utf8').digest('hex')
    const body = new URLSearchParams({ ip: connection.username, port: signature, radom: random }).toString()
    const text = await this.fetchText('/EN/login.cgi', { method: 'POST', body })
    if (text.includes('/home0.html')) {
      this.sessionStartedAt = Date.now()
      this.pageCache = null
      this.logger?.info?.(`[pdu-controller] logged in to ${connection.baseUrl} as ${connection.username}`)
      return true
    }
    // A second login while a session is already open answers with the login
    // form and logresult 2. The credentials were still checked by the device,
    // so accept the existing session once a data page proves it is usable.
    const result = await this.readLoginResult()
    if (result === '2' && (await this.hasAccess())) {
      this.sessionStartedAt = Date.now()
      this.pageCache = null
      this.logger?.info?.(`[pdu-controller] reusing the active session on ${connection.baseUrl}`)
      return true
    }
    this.sessionStartedAt = 0
    throw new PduError('auth-failed', '设备登录失败：用户名或密码错误')
  }

  /** The login page's own verdict: 1 wrong credentials, 2 already logged in. */
  async readLoginResult() {
    try {
      const text = await this.fetchText('/logresult.cgi?')
      return String(text).trim().split(';')[0]
    } catch {
      return ''
    }
  }

  /** True when a data page comes back instead of the login form. */
  async hasAccess() {
    try {
      const text = await this.fetchText('/home_Upload.cgi?t=' + Math.random())
      return !looksLikeLoginPage(text)
    } catch {
      return false
    }
  }

  /** GET a data page, re-authenticating once when the device returns the login form. */
  async get(path, options = {}) {
    this.requireConnection()
    let text = await this.fetchText(path)
    if (!looksLikeLoginPage(text)) return text
    if (options.retry === false) {
      throw new PduError('session-expired', 'PDU 会话已失效，请重新连接')
    }
    await this.login()
    text = await this.fetchText(path)
    if (looksLikeLoginPage(text)) throw new PduError('auth-failed', 'PDU 登录状态无效，请检查用户名和密码')
    return text
  }

  /** POST a write endpoint and return its response text. */
  async post(path, form) {
    this.requireConnection()
    let text = await this.fetchText(path, { method: 'POST', body: new URLSearchParams(form).toString() })
    if (looksLikeLoginPage(text)) {
      await this.login()
      text = await this.fetchText(path, { method: 'POST', body: new URLSearchParams(form).toString() })
      if (looksLikeLoginPage(text)) throw new PduError('auth-failed', 'PDU 登录状态无效，请重新连接')
    }
    return text
  }

  /**
   * Read the outlet page: names, current action state, lock flags and the CSRF
   * token the write endpoint requires.
   */
  async readOutletPage(force = false) {
    if (!force && this.pageCache && Date.now() - this.pageCachedAt < PAGE_CACHE_MS) return this.pageCache
    const text = await this.get('/switch_data_Onceload.cgi?')
    const f = fields(text)
    const outlets = []
    for (let index = 0; index < 8; index += 1) {
      const base = 2 + index * 5
      const no = textField(f[base])
      if (!no || !/^\d+$/.test(no)) continue
      const action = Number.parseInt(f[base + 3], 10)
      outlets.push({
        no: Number.parseInt(no, 10),
        name: textField(f[base + 1]) ?? `插座${no}`,
        group: Number.parseInt(f[base + 2], 10) || 0,
        action: Number.isFinite(action) ? action : 1,
        on: action === 1,
        locked: String(f[base + 4] ?? '').trim() === 'true',
      })
    }
    const tail = 2 + 8 * 5
    const page = {
      title: textField(f[0]) ?? '插座操作',
      header: textField(f[1]) ?? '',
      outlets,
      count: Number.parseInt(f[tail], 10) || outlets.length,
      currentPage: Number.parseInt(f[tail + 1], 10) || 1,
      totalPages: Number.parseInt(f[tail + 2], 10) || 1,
      username: textField(f[tail + 3]) ?? '',
      csrfToken: textField(f[tail + 4]) ?? '',
      pageIndex: Number.parseInt(f[tail + 5], 10) || 0,
    }
    if (!page.csrfToken) throw new PduError('protocol-error', 'PDU 没有返回控制令牌，页面协议可能已变化')
    this.pageCache = page
    this.pageCachedAt = Date.now()
    return page
  }

  /** Live outlet states plus the shared page header line. */
  async readOutletStatus() {
    const text = await this.get('/switch_control_Upload.cgi?t=' + Math.random())
    const f = fields(text)
    const states = []
    for (let index = 0; index < 8; index += 1) {
      const value = String(f[4 + index] ?? '').trim()
      if (!value) continue
      states.push({ no: index + 1, state: value, on: value === '闭合' })
    }
    return {
      token: textField(f[0]),
      time: textField(f[1]),
      alarm: textField(f[2]) ?? '无告警',
      alarmColor: textField(f[3]) ?? 'white',
      states,
    }
  }

  /** Whole-device metering values from the status page. */
  async readMetrics() {
    const text = await this.get('/home_Upload.cgi?t=' + Math.random())
    const f = fields(text)
    // The alarm block length varies with the attached sensor count, so the
    // timestamp and summary line are read from the tail of the record.
    const total = f.length
    const alarms = []
    for (let index = 20; index + 1 < total - 3; index += 2) {
      alarms.push({ label: textField(f[index]), color: textField(f[index + 1]) ?? 'white' })
    }
    return {
      model: textField(f[1]) ?? '',
      version: textField(f[2]) ?? '',
      voltageV: numberField(f[3]),
      currentA: numberField(f[4]),
      loadPercent: numberField(f[5]),
      loadColor: textField(f[6]),
      activePowerKw: numberField(f[7]),
      powerFactor: numberField(f[8]),
      energyKwh: numberField(f[9]),
      frequencyHz: numberField(f[10]),
      carbonKg: numberField(f[11]),
      temperature: [textField(f[12]), textField(f[14]), textField(f[16]), textField(f[18])],
      humidity: [textField(f[13]), textField(f[15]), textField(f[17]), textField(f[19])],
      alarms: {
        voltage: alarms[0] ?? null,
        current: alarms[1] ?? null,
        temperature: alarms.slice(2, 6),
        humidity: alarms.slice(6, 10),
        sensors: alarms.slice(10),
      },
      time: textField(f[total - 3]) ?? '',
      alarm: textField(f[total - 2]) ?? '无告警',
      alarmColor: textField(f[total - 1]) ?? 'white',
    }
  }

  /** Device identity: model, firmware, hardware, outlet count and uptime. */
  async readAbout(force = false) {
    if (!force && this.aboutCache && Date.now() - this.aboutCachedAt < ABOUT_CACHE_MS) return this.aboutCache
    const text = await this.get('/about_Onceload.cgi')
    const f = fields(text)
    const about = {
      token: textField(f[0]),
      model: textField(f[1]) ?? '',
      version: textField(f[2]) ?? '',
      hardware: textField(f[3]) ?? '',
      outletCount: Number.parseInt(f[4], 10) || null,
      firmwareDate: textField(f[5]) ?? '',
      uptime: textField(f[6]) ?? '',
      time: textField(f[7]) ?? '',
      alarm: textField(f[8]) ?? '无告警',
      alarmColor: textField(f[9]) ?? 'white',
    }
    this.aboutCache = about
    this.aboutCachedAt = Date.now()
    return about
  }

  /** Full state used by both the page and the agent tool. */
  async snapshot(options = {}) {
    this.requireConnection()
    const force = options.refresh === true
    const page = await this.readOutletPage(force)
    const live = await this.readOutletStatus()
    const metrics = await this.readMetrics()
    const about = await this.readAbout(force)
    const stateByNo = new Map(live.states.map(item => [item.no, item]))
    const outlets = page.outlets.map(item => {
      const state = stateByNo.get(item.no)
      return {
        no: item.no,
        name: item.name,
        group: item.group,
        locked: item.locked,
        on: state ? state.on : item.on,
        stateLabel: state ? state.state : item.on ? '闭合' : '断开',
      }
    })
    return {
      connected: true,
      connection: {
        baseUrl: this.connection.baseUrl,
        username: this.connection.username,
      },
      device: {
        model: about.model || metrics.model,
        version: about.version || metrics.version,
        hardware: about.hardware,
        outletCount: about.outletCount ?? outlets.length,
        firmwareDate: about.firmwareDate,
        uptime: about.uptime,
      },
      metrics: {
        voltageV: metrics.voltageV,
        currentA: metrics.currentA,
        loadPercent: metrics.loadPercent,
        loadColor: metrics.loadColor,
        activePowerKw: metrics.activePowerKw,
        powerFactor: metrics.powerFactor,
        energyKwh: metrics.energyKwh,
        frequencyHz: metrics.frequencyHz,
        carbonKg: metrics.carbonKg,
        temperature: metrics.temperature,
        humidity: metrics.humidity,
        alarm: metrics.alarm,
        alarmColor: metrics.alarmColor,
      },
      alarms: metrics.alarms,
      outlets,
      deviceTime: live.time || metrics.time,
      fetchedAt: new Date().toISOString(),
    }
  }

  /** Write one outlet's name, power action and lock flag. */
  async writeOutlet(outlet, changes) {
    let lastError = null
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const page = await this.readOutletPage(true)
      const target = page.outlets.find(item => item.no === Number(outlet?.no))
      if (!target) throw new PduError('unknown-outlet', `没有找到第 ${outlet?.no ?? '?'} 路插座`)
      if (!page.csrfToken) throw new PduError('protocol-error', 'PDU 没有返回控制令牌')
      const form = {
        switch_info_csrftoken1: page.csrfToken,
        No: String(target.no),
        Switch_Name: changes.name ?? target.name,
        switchONOFF: String(changes.action ?? target.action),
        Lock: changes.locked === undefined ? String(target.locked) : String(changes.locked),
      }
      try {
        await this.post('/switch_control_post.cgi', form)
        this.pageCache = null
        this.pageCachedAt = 0
        return { ...target, ...changes }
      } catch (error) {
        // A re-login between reading the token and writing it leaves the form
        // stale. Read a fresh page and retry once before reporting failure.
        lastError = error
        this.pageCache = null
        this.pageCachedAt = 0
        if (!['auth-failed', 'session-expired'].includes(error?.code)) throw error
      }
    }
    throw lastError ?? new PduError('write-failed', 'PDU 拒绝了这次写入')
  }

  /** Apply on/off/reboot to one outlet and report the state the device confirms. */
  async setOutlet(no, mode) {
    const action = mode === 'on' ? 1 : mode === 'off' ? 0 : mode === 'reboot' ? 2 : null
    if (action === null) throw new PduError('invalid-action', `不支持的电源操作：${mode}`)
    const page = await this.readOutletPage(true)
    const target = page.outlets.find(item => item.no === Number(no))
    if (!target) throw new PduError('unknown-outlet', `没有找到第 ${no} 路插座（共 ${page.outlets.length} 路）`)
    if (target.locked) throw new PduError('outlet-locked', `第 ${target.no} 路插座已锁定，请先在网页端解除锁定`)
    await this.writeOutlet(target, { action })
    if (mode === 'reboot') {
      return { outlet: { ...target, action, on: null }, verified: null, pending: true, message: `已向「${target.name}」发送重启指令` }
    }
    // The device applies the relay change asynchronously; give it a moment, then read back.
    await new Promise(resolve => setTimeout(resolve, 500))
    const live = await this.readOutletStatus()
    const state = live.states.find(item => item.no === target.no)
    const verifiedOn = state ? state.on : null
    const expectedOn = mode === 'on'
    return {
      outlet: { ...target, action, on: verifiedOn },
      verified: verifiedOn === expectedOn,
      stateLabel: state?.state ?? '',
      message: `已${mode === 'on' ? '开启' : '关闭'}「${target.name}」`,
    }
  }

  async renameOutlet(no, name) {
    const page = await this.readOutletPage(true)
    const target = page.outlets.find(item => item.no === Number(no))
    if (!target) throw new PduError('unknown-outlet', `没有找到第 ${no} 路插座`)
    const nextName = String(name ?? '').trim()
    if (!nextName) throw new PduError('invalid-name', '插座名称不能为空')
    if ([...nextName].length > 20) throw new PduError('invalid-name', '插座名称不能超过 20 个字符')
    await this.writeOutlet(target, { name: nextName })
    return { ...target, name: nextName }
  }

  async setLock(no, locked) {
    const page = await this.readOutletPage(true)
    const target = page.outlets.find(item => item.no === Number(no))
    if (!target) throw new PduError('unknown-outlet', `没有找到第 ${no} 路插座`)
    await this.writeOutlet(target, { locked: Boolean(locked) })
    return { ...target, locked: Boolean(locked) }
  }

  /** Switch every outlet in order. The device has no atomic batch endpoint. */
  async setAll(mode) {
    const page = await this.readOutletPage(true)
    const results = []
    for (const outlet of page.outlets) {
      if (mode !== 'reboot' && outlet.locked) {
        results.push({ no: outlet.no, name: outlet.name, ok: false, error: '已锁定' })
        continue
      }
      try {
        const result = await this.setOutlet(outlet.no, mode)
        results.push({ no: outlet.no, name: outlet.name, ok: true, on: result.outlet.on })
      } catch (error) {
        results.push({ no: outlet.no, name: outlet.name, ok: false, error: error?.message ?? String(error) })
      }
      await new Promise(resolve => setTimeout(resolve, 300))
    }
    return results
  }

  /** Probe the device without exposing credentials. */
  async probe() {
    await this.login()
    const about = await this.readAbout(true)
    return {
      baseUrl: this.connection.baseUrl,
      username: this.connection.username,
      model: about.model,
      version: about.version,
      outletCount: about.outletCount,
    }
  }
}
