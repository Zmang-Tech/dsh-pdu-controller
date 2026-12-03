/**
 * Small JSON state file for non-secret connection facts. The password lives in
 * the profile credential store, never here.
 */
import fs from 'node:fs/promises'
import path from 'node:path'

export class StateStore {
  constructor(directory, options = {}) {
    this.directory = directory
    this.file = path.join(directory, 'state.json')
    this.logger = options.logger ?? null
    this.data = { connection: null }
    this.writing = null
  }

  async load() {
    let raw
    try {
      raw = await fs.readFile(this.file, 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') return this.data
      throw error
    }
    try {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') {
        const connection = parsed.connection
        this.data = {
          connection: connection && typeof connection === 'object'
            ? {
                baseUrl: typeof connection.baseUrl === 'string' ? connection.baseUrl : null,
                username: typeof connection.username === 'string' ? connection.username : null,
              }
            : null,
        }
      }
    } catch (error) {
      this.logger?.warn?.(`[pdu-controller] ignoring malformed state file: ${error?.message ?? error}`)
    }
    return this.data
  }

  /** Serialize writes so overlapping actions cannot interleave file contents. */
  flush() {
    this.writing = (this.writing ?? Promise.resolve())
      .catch(() => {})
      .then(async () => {
        await fs.mkdir(this.directory, { recursive: true })
        const temporary = `${this.file}.tmp`
        await fs.writeFile(temporary, JSON.stringify(this.data, null, 2), 'utf8')
        try {
          await fs.rename(temporary, this.file)
        } catch (error) {
          // Some Windows temp/profile locations refuse rename across a junction;
          // a direct write still leaves a complete file.
          if (error?.code !== 'EXDEV' && error?.code !== 'EPERM') throw error
          await fs.writeFile(this.file, JSON.stringify(this.data, null, 2), 'utf8')
          await fs.rm(temporary, { force: true })
        }
      })
    return this.writing
  }
}
