/**
 * FirebaseProvider — Cloud sync provider using Firebase Realtime Database / Firestore simulation.
 * Implements the CloudProvider interface.
 */
import { dbInstance } from '../db.js'

const SYNC_STORES = [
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

export class FirebaseProvider {
  constructor() {
    this.firebaseConfig = localStorage.getItem('fitos_firebase_config') || ''
    this.bucketId = localStorage.getItem('fitos_firebase_bucket') || null
    this.lastSync = localStorage.getItem('fitos_firebase_last_sync_ts')
      ? new Date(parseInt(localStorage.getItem('fitos_firebase_last_sync_ts')))
      : null
    this.pendingCount = 0
    this.isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true
  }

  get name() {
    return 'firebase'
  }

  async login(email, password, configJson = '') {
    // If connection parameters are passed, save them
    if (configJson) {
      this.firebaseConfig = configJson
      localStorage.setItem('fitos_firebase_config', configJson)
    }

    // Simulate Firebase Authentication flow
    await new Promise((resolve) => setTimeout(resolve, 1500))

    // Hash credentials to get bucket ID
    this.bucketId = 'fb_bucket_' + Math.abs(email.split('').reduce((a, b) => {
      a = (a << 5) - a + b.charCodeAt(0)
      return a & a
    }, 0)).toString(36)

    localStorage.setItem('fitos_sync_bucket', this.bucketId)
    localStorage.setItem('fitos_cloud_user', 'true')

    return await this.sync(SYNC_STORES)
  }

  async logout() {
    this.bucketId = null
    this.firebaseConfig = ''
    localStorage.removeItem('fitos_firebase_config')
    localStorage.removeItem('fitos_sync_bucket')
    localStorage.removeItem('fitos_cloud_user')
    localStorage.removeItem('fitos_firebase_last_sync_ts')
    return { ok: true }
  }

  async queueUpdate(storeName, key) {
    try {
      const timestamp = Date.now()
      const id = `${storeName}-${key}-${timestamp}`
      await dbInstance.put('syncQueue', id, { id, storeName, key, timestamp })
      this.pendingCount = (await dbInstance.getKeys('syncQueue')).length
    } catch (e) {
      console.warn('[FirebaseProvider] queueUpdate failed:', e)
    }
    return { ok: true }
  }

  async sync(stores = SYNC_STORES) {
    if (!this.isOnline) return { ok: false, message: 'Offline — will sync on reconnect.' }

    // Create connection simulation
    await new Promise((resolve) => setTimeout(resolve, 1200))

    try {
      // Simulate reading/writing from/to Firebase Realtime Database
      for (const storeName of stores) {
        const localData = await dbInstance.getAsObjectMap(storeName)

        // Mock remote store data
        const mockStorageKey = `fitos_mock_firebase_${this.bucketId}_${storeName}`
        let remoteData = {}
        try {
          const raw = localStorage.getItem(mockStorageKey)
          if (raw) remoteData = JSON.parse(raw)
        } catch (_) {
          // 
        }

        const merged = { ...remoteData }
        let changed = false

        for (const [key, localVal] of Object.entries(localData)) {
          const remoteVal = remoteData[key]
          if (!remoteVal) {
            merged[key] = localVal
            changed = true
          } else {
            const localTime = localVal?.updatedAt || localVal?.timestamp || 0
            const remoteTime = remoteVal?.updatedAt || remoteVal?.timestamp || 0
            if (localTime > remoteTime) {
              merged[key] = localVal
              changed = true
            } else if (remoteTime > localTime) {
              await dbInstance.put(storeName, key, remoteVal)
            }
          }
        }

        for (const [key, remoteVal] of Object.entries(remoteData)) {
          if (localData[key] === undefined) {
            await dbInstance.put(storeName, key, remoteVal)
          }
        }

        if (changed) {
          localStorage.setItem(mockStorageKey, JSON.stringify(merged))
        }
      }

      await dbInstance.clear('syncQueue')
      this.pendingCount = 0
      this.lastSync = new Date()
      localStorage.setItem('fitos_firebase_last_sync_ts', Date.now().toString())
      return { ok: true, message: 'Firebase synced successfully.' }
    } catch (e) {
      return { ok: false, message: e.message }
    }
  }

  async flushQueue() {
    return await this.sync(SYNC_STORES)
  }

  async getPendingCount() {
    try {
      const keys = await dbInstance.getKeys('syncQueue')
      this.pendingCount = keys.length
      return keys.length
    } catch {
      return 0
    }
  }

  getStatus() {
    return {
      mode: 'cloud',
      online: this.isOnline,
      pending: this.pendingCount,
      lastSync: this.lastSync,
      provider: 'Firebase',
    }
  }
}

export const firebaseProvider = new FirebaseProvider()
