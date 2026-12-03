/**
 * dsh-pdu-controller — Host half.
 *
 * Registers the JSON routes used by the sidebar page and the model-facing
 * `pdu_power` tool. Both read and write through one PduService, so the page and
 * the agent share the device connection and cannot drive a relay concurrently.
 */
import os from 'node:os'
import path from 'node:path'
import { createHandlers } from './lib/routes.js'
import { PduService } from './lib/service.js'
import { StateStore } from './lib/state-store.js'
import { createToolDefinition } from './lib/tool.js'

/** Plugin row name. */
export const name = 'pdu-controller'

/** Host services this plugin needs. */
export const inject = ['connection', 'tools']

/** Resolve the plugin data directory under the DSH home. */
function resolveDataDirectory(ctx) {
  try {
    const homePath = ctx.get('dshHomePath')
    if (typeof homePath === 'function') return homePath('pdu-controller')
  } catch {
    // fall through
  }
  const home = process.env.DSH_HOME?.trim() || path.join(os.homedir(), '.dsh')
  return path.join(home, 'pdu-controller')
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 */
export async function apply(ctx) {
  const logger = {
    info: typeof ctx.logger?.info === 'function' ? ctx.logger.info.bind(ctx.logger) : () => {},
    warn: typeof ctx.logger?.warn === 'function' ? ctx.logger.warn.bind(ctx.logger) : () => {},
    error: typeof ctx.logger?.error === 'function' ? ctx.logger.error.bind(ctx.logger) : () => {},
  }
  const dataDirectory = resolveDataDirectory(ctx)
  const store = new StateStore(dataDirectory, { logger })
  const service = new PduService({ ctx, logger, store })
  await service.init()

  // Route registration belongs to the plugin lifetime. A duplicate path throws
  // and is logged instead of taking the whole profile down.
  ctx.effect(() => {
    const disposers = []
    const handlers = createHandlers(service, { logger })
    const routes = [
      { path: '/api/pdu/state', methods: ['GET', 'HEAD'], requestBody: 'buffered', fetch: handlers.state },
      { path: '/api/pdu/action', methods: ['POST'], requestBody: 'buffered', fetch: handlers.action },
    ]
    for (const route of routes) {
      try {
        disposers.push(ctx.connection.fetch.register(route))
      } catch (error) {
        logger.warn(`[pdu-controller] cannot register ${route.path}: ${error?.message ?? error}`)
      }
    }
    logger.info(`[pdu-controller] ${disposers.length} routes registered (data: ${dataDirectory})`)
    return () => {
      for (const dispose of disposers) {
        try {
          Promise.resolve(dispose()).catch(() => {})
        } catch {
          // ignore
        }
      }
    }
  }, 'pdu-controller: fetch routes')

  try {
    ctx.tools.register(createToolDefinition(service))
    logger.info('[pdu-controller] pdu_power tool registered')
  } catch (error) {
    logger.warn(`[pdu-controller] cannot register pdu_power tool: ${error?.message ?? error}`)
  }

  logger.info(`[pdu-controller] host ready (${service.connected ? 'device configured' : 'waiting for login'})`)
}
