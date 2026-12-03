/**
 * Browser-facing JSON routes for the sidebar page. Every outcome uses one
 * envelope: `{ ok: true, ... }` or `{ ok: false, error: { code, message } }`.
 */
import { PduError } from './pdu-client.js'

const MAX_BODY_BYTES = 64 * 1024

function json(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

function errorResponse(error) {
  const code = error?.code ?? 'failed'
  const message = error instanceof Error ? error.message : String(error)
  let status = 400
  if (code === 'auth-failed' || code === 'session-expired') status = 401
  else if (code === 'unreachable' || code === 'http-error') status = 502
  else if (code === 'not-configured') status = 409
  return json({ ok: false, error: { code, message } }, status)
}

async function readBody(request) {
  const text = await request.text()
  if (text.length > MAX_BODY_BYTES) throw new PduError('body-too-large', '请求内容过大')
  if (!text) return {}
  try {
    const value = JSON.parse(text)
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new PduError('invalid-json', '请求内容必须是 JSON 对象')
    }
    return value
  } catch (error) {
    if (error instanceof PduError) throw error
    throw new PduError('invalid-json', '请求内容不是有效 JSON')
  }
}

function outletNumber(value) {
  const no = Number(value)
  if (!Number.isInteger(no) || no <= 0) throw new PduError('invalid-outlet', '插座编号必须是正整数')
  return no
}

function powerMode(value) {
  const mode = String(value ?? '').trim()
  if (!['on', 'off', 'reboot'].includes(mode)) throw new PduError('invalid-mode', '电源操作必须是 on、off 或 reboot')
  return mode
}

export function createHandlers(service, options = {}) {
  const logger = options.logger

  function guarded(handler) {
    return async request => {
      try {
        return await handler(request)
      } catch (error) {
        if (!(error instanceof PduError)) {
          logger?.warn?.(`[pdu-controller] route error: ${error?.stack ?? error}`)
        }
        return errorResponse(error)
      }
    }
  }

  /** GET /api/pdu/state?refresh=1 */
  const state = guarded(async request => {
    const url = new URL(request.url)
    const refresh = url.searchParams.get('refresh') === '1'
    try {
      const snapshot = await service.state({ refresh })
      return json({ ok: true, snapshot })
    } catch (error) {
      // A configured device that is offline or rejecting the login is not the
      // same as "not connected yet": report it so the page can offer retry and
      // disconnect instead of asking for the password again.
      if (service.connected) {
        return json({
          ok: true,
          snapshot: {
            connected: false,
            configured: true,
            connection: service.savedConnection(),
            error: { code: error?.code ?? 'failed', message: error instanceof Error ? error.message : String(error) },
          },
        })
      }
      throw error
    }
  })

  /** POST /api/pdu/action */
  const action = guarded(async request => {
    const body = await readBody(request)
    const name = String(body.action ?? '').trim()
    switch (name) {
      case 'connect': {
        const result = await service.connect({
          baseUrl: body.baseUrl,
          username: body.username,
          password: body.password,
        })
        return json({ ok: true, message: result.message, probe: result.probe, persisted: result.persisted, snapshot: result.snapshot })
      }
      case 'disconnect': {
        const result = await service.disconnect()
        return json({ ok: true, message: result.message, snapshot: await service.state() })
      }
      case 'refresh':
        return json({ ok: true, snapshot: await service.refresh() })
      case 'set': {
        const no = outletNumber(body.outlet)
        const mode = powerMode(body.mode)
        const result = await service.setOutlet(no, mode)
        const tone = result.verified === false || result.warning ? 'warn' : 'success'
        return json({ ok: true, message: result.message, tone, outlet: result.outlet, verified: result.verified, warning: result.warning, snapshot: result.snapshot })
      }
      case 'all': {
        const mode = powerMode(body.mode)
        const result = await service.setAll(mode)
        const label = mode === 'on' ? '开启' : mode === 'off' ? '关闭' : '重启'
        const failed = result.results.filter(item => !item.ok)
        const message = failed.length
          ? `已${label} ${result.results.length - failed.length} 路，${failed.length} 路未执行（${failed.map(item => item.name).join('、')}），请查看插座状态`
          : `已依次${label}全部插座`
        return json({
          ok: true,
          message,
          tone: failed.length ? 'warn' : 'success',
          results: result.results,
          warning: result.warning,
          snapshot: result.snapshot,
        })
      }
      case 'rename': {
        const no = outletNumber(body.outlet)
        const result = await service.renameOutlet(no, body.name)
        return json({ ok: true, message: result.message, outlet: result.outlet, snapshot: result.snapshot })
      }
      case 'lock': {
        const no = outletNumber(body.outlet)
        const result = await service.setLock(no, body.locked !== false)
        return json({ ok: true, message: result.message, outlet: result.outlet, snapshot: result.snapshot })
      }
      default:
        throw new PduError('unknown-action', `未知操作：${name || '(空)'}`)
    }
  })

  return { state, action }
}
