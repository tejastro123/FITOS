/**
 * LocalProvider — No-op cloud provider.
 * Implements the CloudProvider interface.
 * Used when user chooses Local Only mode.
 * All methods return success immediately — no network calls.
 */
export class LocalProvider {
  get name() {
    return 'local'
  }

  async login(_email, _password) {
    return { ok: true }
  }

  async logout() {
    return { ok: true }
  }

  async upload(_storeName, _data) {
    // No-op — data already in IndexedDB
    return { ok: true }
  }

  async download(_storeName) {
    // No remote — return null so caller keeps local data
    return { ok: true, data: null }
  }

  async sync(_stores) {
    // Nothing to sync in local mode
    return { ok: true, message: 'Local mode — no cloud sync needed.' }
  }

  async queueUpdate(_storeName, _key) {
    // No queue needed in local mode
    return { ok: true }
  }

  getStatus() {
    return { mode: 'local', online: true, pending: 0, lastSync: null }
  }
}

export const localProvider = new LocalProvider()
