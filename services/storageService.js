/**
 * FitOS X — StorageService
 * Central storage router. All writes flow through here.
 *
 * Flow:
 *   UI → storageService.save(store, key, value)
 *        → IndexedDB.put()  (always, regardless of mode)
 *        → if (cloud mode) → provider.queueUpdate()  → sync on reconnect
 *        → if (local mode) → done, no cloud call
 *
 * IndexedDB is always the source of truth.
 * Cloud is an optional backup/sync layer.
 */
import { dbInstance } from './db.js'
import { firebaseProvider } from './providers/FirebaseProvider.js'
import { localProvider } from './providers/LocalProvider.js'
import { getConfig, setConfig, STORAGE_MODES } from './storageConfig.js'

class StorageService {
  constructor() {
    this._listeners = new Set()
    this._provider = null

    // Wire up connectivity tracking on cloud provider
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        if (this._provider?.isOnline !== undefined) {
          this._provider.isOnline = true
        }
        if (this.isCloud() && this._provider) {
          this._provider.flushQueue().then(() => this._notify())
        }
      })
      window.addEventListener('offline', () => {
        if (this._provider?.isOnline !== undefined) {
          this._provider.isOnline = false
        }
        this._notify()
      })

      // React to external config changes (e.g. Settings page switch)
      window.addEventListener('fitos-storage-config-change', () => {
        this._provider = this._resolveProvider()
        this._notify()
      })
    }

    this._provider = this._resolveProvider()
  }

  _resolveProvider() {
    const config = getConfig()
    if (config.mode === STORAGE_MODES.CLOUD) {
      const activeProvider = firebaseProvider
      activeProvider.isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true
      return activeProvider
    }
    return localProvider
  }

  isCloud() {
    return getConfig().mode === STORAGE_MODES.CLOUD
  }
  isLocal() {
    return getConfig().mode === STORAGE_MODES.LOCAL
  }

  // ── CORE WRITE ───────────────────────────────────────────────────────────────
  /**
   * Save a key/value to a store. Always writes IndexedDB first.
   * In cloud mode, queues the update for sync.
   */
  async save(storeName, key, value) {
    // 1. Always write IndexedDB (source of truth)
    const time = Date.now()
    let wrappedVal = value
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      wrappedVal = { ...value, updatedAt: time }
    }
    await dbInstance.put(storeName, key, wrappedVal)

    // 2. Cloud mode: queue for sync
    if (this.isCloud() && this._provider) {
      await this._provider.queueUpdate(storeName, key)
      this._notify()
    }

    return wrappedVal
  }

  // ── READ — always from IndexedDB ─────────────────────────────────────────────
  async get(storeName, key) {
    return dbInstance.get(storeName, key)
  }

  async getAsObjectMap(storeName) {
    return dbInstance.getAsObjectMap(storeName)
  }

  // ── SYNC ─────────────────────────────────────────────────────────────────────
  /** Manual sync — only meaningful in cloud mode. */
  async sync() {
    if (this.isLocal() || !this._provider) {
      return { ok: true, message: 'Local mode — no sync needed.' }
    }
    const result = await this._provider.sync()
    this._notify()
    return result
  }

  // ── AUTH ─────────────────────────────────────────────────────────────────────
  async loginCloud(email, password, firebaseConfigJson = '') {
    // Switch mode to cloud
    setConfig({ mode: STORAGE_MODES.CLOUD, provider: 'firebase' })

    this._provider = firebaseProvider
    const result = await firebaseProvider.login(email, password, firebaseConfigJson)
    this._notify()
    return result
  }

  async logoutCloud() {
    if (this._provider) {
      await this._provider.logout()
    }
    setConfig({ mode: STORAGE_MODES.LOCAL, provider: 'none' })
    this._provider = localProvider
    this._notify()
    return { ok: true }
  }

  // ── STATUS ───────────────────────────────────────────────────────────────────
  async getStatus() {
    const config = getConfig()
    if (config.mode === STORAGE_MODES.LOCAL || !this._provider) {
      return {
        mode: 'local',
        online: true,
        pending: 0,
        lastSync: null,
        lastSave: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
    }

    const pending = await this._provider.getPendingCount()
    const online = typeof navigator !== 'undefined' ? navigator.onLine : true
    return {
      mode: 'cloud',
      online,
      pending,
      lastSync: this._provider.lastSync,
      provider: config.provider?.toUpperCase() || 'FIREBASE',
    }
  }

  // ── SUBSCRIBE ────────────────────────────────────────────────────────────────
  subscribe(callback) {
    this._listeners.add(callback)
    this.getStatus().then((s) => {
      try {
        callback(s)
      } catch (_) {
        // 
      }
    })
    return () => this._listeners.delete(callback)
  }

  _notify() {
    this.getStatus().then((s) => {
      this._listeners.forEach((cb) => {
        try {
          cb(s)
        } catch (_) {
          // 
        }
      })
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('fitos-storage-status', { detail: s }))
      }
    })
  }

  // ── STORAGE USAGE ────────────────────────────────────────────────────────────
  async getStorageUsage() {
    try {
      if ('storage' in navigator && 'estimate' in navigator.storage) {
        const { usage } = await navigator.storage.estimate()
        return usage ? (usage / (1024 * 1024)).toFixed(1) : '—'
      }
    } catch (_) {
      // 
    }
    return '—'
  }
}

export const storageService = new StorageService()
export default storageService
