/**
 * Connection orchestration shared by the sidebar page and the agent tool.
 * Non-secret facts (address, user name) live in state.json; the password lives
 * in the profile credential store. All writes go through one queue so two
 * clicks, or a click and a tool call, cannot drive the relay at the same time.
 */
import { PduClient, PduError, normalizeBaseUrl } from './pdu-client.js'

const CREDENTIAL_KEY = 'dsh-pdu-controller/device'

/** Minimal adapter over the profile credential service with a memory fallback. */
class CredentialStore {
  constructor(ctx, logger) {
    this.ctx = ctx
    this.logger = logger
    this.memory = null
  }

  service() {
    try {
      return this.ctx.get('credentials') ?? null
    } catch {
      return null
    }
  }

  async read() {
    const service = this.service()
    if (!service) return this.memory
    try {
      const record = await service.readRecord(CREDENTIAL_KEY)
      if (!record) return this.memory
      if (record.kind === 'grant' && record.payload && typeof record.payload === 'object') return record.payload
      return null
    } catch (error) {
      this.logger.warn(`[pdu-controller] cannot read credentials: ${error?.message ?? error}`)
      return this.memory
    }
  }

  async write(payload) {
    const service = this.service()
    this.memory = payload
    if (!service) return { persisted: false }
    const clean = JSON.parse(JSON.stringify(payload))
    try {
      await service.modifyRecord(CREDENTIAL_KEY, async () => ({ kind: 'grant', payload: clean }))
      return { persisted: true }
    } catch (error) {
      this.logger.warn(`[pdu-controller] cannot persist credentials: ${error?.message ?? error}`)
      return { persisted: false }
    }
  }

  async clear() {
    this.memory = null
    const service = this.service()
    if (!service) return
    try {
      await service.deleteRecord(CREDENTIAL_KEY)
    } catch (error) {
      this.logger.warn(`[pdu-controller] cannot clear credentials: ${error?.message ?? error}`)
    }
  }
}

export class PduService {
  constructor(options) {
    this.logger = options.logger
    this.store = options.store
    this.credentials = new CredentialStore(options.ctx, options.logger)
    this.client = new PduClient({ logger: options.logger })
    this.queue = Promise.resolve()
  }

  /** Load the saved address and password; no network call is made here. */
  async init() {
    await this.store.load()
    const saved = this.store.data.connection
    if (!saved?.baseUrl || !saved?.username) return
    const secret = await this.credentials.read()
    if (!secret?.password) return
    try {
      this.client.configure({
        baseUrl: saved.baseUrl,
        username: saved.username,
        password: secret.password,
      })
    } catch (error) {
      this.logger.warn(`[pdu-controller] ignoring saved connection: ${error?.message ?? error}`)
    }
  }

  /** Run one state-changing task at a time. */
  run(task) {
    const next = this.queue.then(task, task)
    this.queue = next.then(() => {}, () => {})
    return next
  }

  get connected() {
    return this.client.configured
  }

  savedConnection() {
    if (this.client.connection) {
      return { baseUrl: this.client.connection.baseUrl, username: this.client.connection.username }
    }
    const saved = this.store.data.connection
    return saved?.baseUrl ? { baseUrl: saved.baseUrl, username: saved.username } : null
  }

  /** State for the page: connected snapshot, or the saved address for prefill. */
  async state(options = {}) {
    if (!this.client.configured) {
      return { connected: false, connection: this.savedConnection(), outlets: [], device: null, metrics: null }
    }
    return this.client.snapshot({ refresh: options.refresh === true })
  }

  async connect(input) {
    return this.run(async () => {
      const baseUrl = normalizeBaseUrl(input?.baseUrl)
      const username = String(input?.username ?? '').trim()
      const password = String(input?.password ?? '')
      if (!username) throw new PduError('invalid-username', '请填写设备用户名')
      if (!password) throw new PduError('invalid-password', '请填写设备密码')

      const previous = this.client.connection
      this.client.configure({ baseUrl, username, password })
      let probe
      try {
        probe = await this.client.probe()
      } catch (error) {
        if (previous) this.client.configure(previous)
        else this.client.forget()
        throw error
      }
      const persistence = await this.credentials.write({ username, password })
      this.store.data.connection = { baseUrl: probe.baseUrl, username: probe.username }
      await this.store.flush()
      const snapshot = await this.client.snapshot({ refresh: true })
      return {
        snapshot,
        probe,
        persisted: persistence.persisted,
        message: `已连接 ${probe.model || 'PDU'}（${probe.baseUrl}）`,
      }
    })
  }

  async disconnect() {
    return this.run(async () => {
      this.client.forget()
      this.store.data.connection = null
      await this.credentials.clear()
      await this.store.flush()
      return { message: '已断开 PDU 连接' }
    })
  }

  async refresh() {
    return this.client.snapshot({ refresh: true })
  }

  /** Read the new state after a write; a read failure must not mask the write. */
  async captureAfterWrite() {
    try {
      return { snapshot: await this.client.snapshot({ refresh: true }) }
    } catch (error) {
      return { snapshot: null, warning: error?.message ?? String(error) }
    }
  }

  async setOutlet(no, mode) {
    return this.run(async () => {
      const result = await this.client.setOutlet(no, mode)
      // A reboot takes the device offline, so there is nothing to read back.
      if (mode === 'reboot') return { ...result, snapshot: null }
      const captured = await this.captureAfterWrite()
      return { ...result, ...captured }
    })
  }

  async setAll(mode) {
    return this.run(async () => {
      const results = await this.client.setAll(mode)
      const captured = mode === 'reboot' ? { snapshot: null } : await this.captureAfterWrite()
      return { results, ...captured }
    })
  }

  async renameOutlet(no, name) {
    return this.run(async () => {
      const outlet = await this.client.renameOutlet(no, name)
      const captured = await this.captureAfterWrite()
      return { outlet, ...captured, message: `已将第 ${no} 路插座重命名为「${outlet.name}」` }
    })
  }

  async setLock(no, locked) {
    return this.run(async () => {
      const outlet = await this.client.setLock(no, locked)
      const captured = await this.captureAfterWrite()
      return { outlet, ...captured, message: `已${outlet.locked ? '锁定' : '解锁'}第 ${no} 路插座` }
    })
  }
}
