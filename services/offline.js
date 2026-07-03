/**
 * FitOS X — Offline Service
 * Wraps online/offline detection, sync queue state, and reconnect flushing.
 * All data writes (api.js → IndexedDB) work 100% offline.
 * This layer tracks connectivity and triggers cloud sync on reconnect.
 */
import { dbInstance } from './db.js'

// Stores keyed by name — everything tracked by sync engine
export const OFFLINE_STORES = [
  'profile',
  'habits',
  'water',
  'weights',
  'sleep',
  'journal',
  'meals',
  'mealsLog',
  'customFoods',
  'recipes',
  'exercises',
  'groceries',
  'measurements',
  'steps',
]

class OfflineService {
  constructor() {
    this.isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true
    this.listeners = new Set()
    this.pendingQueueCount = 0
    this._init()
  }

  _init() {
    if (typeof window === 'undefined') return

    window.addEventListener('online', () => this._handleOnline())
    window.addEventListener('offline', () => this._handleOffline())

    // Count pending items on boot
    this._refreshPendingCount()
  }

  _handleOnline() {
    this.isOnline = true
    console.log('[Offline] Network restored. Flushing sync queue...')
    this._notify({ online: true })

    // Flush cloud sync on reconnect
    import('./sync.js').then(({ syncEngine }) => {
      syncEngine.flushQueue()
    })
  }

  _handleOffline() {
    this.isOnline = false
    console.log('[Offline] Network lost. Writes buffered to IndexedDB.')
    this._notify({ online: false })
  }

  _notify(payload) {
    this.listeners.forEach((cb) => {
      try {
        cb({ ...payload, pendingCount: this.pendingQueueCount })
      } catch (_) {}
    })
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('fitos-offline-state', {
          detail: { online: this.isOnline, pendingCount: this.pendingQueueCount },
        })
      )
    }
  }

  async _refreshPendingCount() {
    try {
      const keys = await dbInstance.getKeys('syncQueue')
      this.pendingQueueCount = keys.length
      this._notify({ online: this.isOnline })
    } catch (_) {
      this.pendingQueueCount = 0
    }
  }

  // Subscribe to connectivity changes
  subscribe(callback) {
    this.listeners.add(callback)
    // Immediately emit current state
    callback({ online: this.isOnline, pendingCount: this.pendingQueueCount })
    return () => this.listeners.delete(callback)
  }

  // Force check + refresh queue count
  async checkStatus() {
    await this._refreshPendingCount()
    return {
      online: this.isOnline,
      pendingCount: this.pendingQueueCount,
    }
  }

  // Manual flush — called from UI "Sync Now" button
  async manualSync() {
    if (!this.isOnline) return false
    const { syncEngine } = await import('./sync.js')
    const ok = await syncEngine.triggerSync(true)
    await this._refreshPendingCount()
    return ok
  }

  // Get queue contents for UI inspection
  async getQueueItems() {
    try {
      const keys = await dbInstance.getKeys('syncQueue')
      return keys
    } catch (_) {
      return []
    }
  }

  // Register a Service Worker message to update SW cache post-reconnect
  async notifyServiceWorker(type, payload = {}) {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type, ...payload })
    }
  }
}

export const offlineService = new OfflineService()
export default offlineService
