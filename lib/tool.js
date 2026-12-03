/**
 * Agent-facing `pdu_power` tool. It reads and drives the same PDU the sidebar
 * page uses. Credentials are entered by the user in the page; the tool never
 * receives or returns a password.
 */
import { PduError } from './pdu-client.js'

const ACTIONS = [
  'status',
  'refresh',
  'device_info',
  'on',
  'off',
  'reboot',
  'rename',
  'lock',
  'unlock',
  'all_on',
  'all_off',
  'all_reboot',
]

function summarize(snapshot) {
  if (!snapshot || snapshot.connected === false) {
    return {
      connected: false,
      connection: snapshot?.connection ?? null,
      hint: 'PDU 尚未连接，请在侧边栏「PDU 智能电源」页面填写设备 IP、用户名和密码',
    }
  }
  return {
    connected: true,
    connection: snapshot.connection,
    device: snapshot.device,
    metrics: {
      voltageV: snapshot.metrics.voltageV,
      currentA: snapshot.metrics.currentA,
      activePowerKw: snapshot.metrics.activePowerKw,
      powerFactor: snapshot.metrics.powerFactor,
      energyKwh: snapshot.metrics.energyKwh,
      frequencyHz: snapshot.metrics.frequencyHz,
      carbonKg: snapshot.metrics.carbonKg,
      alarm: snapshot.metrics.alarm,
    },
    outlets: snapshot.outlets.map(outlet => ({
      no: outlet.no,
      name: outlet.name,
      group: outlet.group,
      on: outlet.on,
      state: outlet.stateLabel,
      locked: outlet.locked,
    })),
    deviceTime: snapshot.deviceTime,
    fetchedAt: snapshot.fetchedAt,
  }
}

function outletNumber(args) {
  const no = Number(args?.outlet)
  if (!Number.isInteger(no) || no <= 0) throw new PduError('invalid-outlet', '请提供插座编号 outlet（从 1 开始，可先用 status 查看）')
  return no
}

export function createToolDefinition(service) {
  return {
    name: 'pdu_power',
    description:
      'Read and control the user\'s DPDU/Terpress PDU (power distribution unit) through the dsh-pdu-controller plugin. '
      + 'Use action=status first to list outlets and live electrical data. Switch one outlet with action=on/off/reboot '
      + 'and the outlet number; action=all_on/all_off/all_reboot affects every outlet. Also supports rename and lock/unlock. '
      + 'Powering off or rebooting cuts real equipment: confirm the outlet number and name in the status result before acting, '
      + 'and prefer reboot over off when the user wants a power cycle. The device connection (IP, user name, password) is '
      + 'configured by the user in the sidebar page and cannot be changed through this tool. Actions: ' + ACTIONS.join(', ') + '.',
    parameters: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ACTIONS,
          description: 'Operation to perform.',
        },
        outlet: {
          type: 'integer',
          description: 'Outlet number starting at 1, as shown by action=status. Required for single-outlet actions.',
        },
        name: {
          type: 'string',
          description: 'New outlet name (max 20 characters) for action=rename.',
        },
      },
      required: ['action'],
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(args, value) {
        return [{ type: 'text', text: JSON.stringify(value, null, 2) }]
      },
    },
    async execute(args) {
      const action = String(args?.action ?? '').trim()
      try {
        switch (action) {
          case 'status':
            return { ok: true, action, ...summarize(await service.state()) }
          case 'refresh':
            return { ok: true, action, ...summarize(await service.refresh()) }
          case 'device_info': {
            const snapshot = await service.state()
            return {
              ok: true,
              action,
              connected: snapshot.connected !== false,
              device: snapshot.device ?? null,
              metrics: snapshot.metrics ?? null,
              deviceTime: snapshot.deviceTime ?? null,
            }
          }
          case 'on':
          case 'off':
          case 'reboot': {
            const no = outletNumber(args)
            const result = await service.setOutlet(no, action)
            return {
              ok: true,
              action,
              message: result.message,
              verified: result.verified,
              outlet: {
                no: result.outlet.no,
                name: result.outlet.name,
                on: result.outlet.on,
                state: result.stateLabel ?? (result.outlet.on ? '闭合' : '断开'),
              },
            }
          }
          case 'rename': {
            const no = outletNumber(args)
            const name = String(args?.name ?? '').trim()
            if (!name) throw new PduError('invalid-name', '请提供新的插座名称 name')
            const result = await service.renameOutlet(no, name)
            return { ok: true, action, message: result.message, outlet: { no, name: result.outlet.name } }
          }
          case 'lock':
          case 'unlock': {
            const no = outletNumber(args)
            const result = await service.setLock(no, action === 'lock')
            return { ok: true, action, message: result.message, outlet: { no, locked: result.outlet.locked } }
          }
          case 'all_on':
          case 'all_off':
          case 'all_reboot': {
            const mode = action === 'all_on' ? 'on' : action === 'all_off' ? 'off' : 'reboot'
            const result = await service.setAll(mode)
            const label = mode === 'on' ? '开启' : mode === 'off' ? '关闭' : '重启'
            const failed = result.results.filter(item => !item.ok)
            return {
              ok: true,
              action,
              message: failed.length
                ? `已${label} ${result.results.length - failed.length} 路，${failed.length} 路未执行（${failed.map(item => item.name).join('、')}）`
                : `已依次${label}全部插座`,
              tone: failed.length ? 'warn' : 'success',
              results: result.results,
            }
          }
          default:
            throw new PduError('unknown-action', `未知操作：${action || '(空)'}`)
        }
      } catch (error) {
        return {
          ok: false,
          action,
          error: {
            code: error?.code ?? 'tool-failed',
            message: error instanceof Error ? error.message : String(error),
          },
        }
      }
    },
  }
}

export { ACTIONS, summarize }
