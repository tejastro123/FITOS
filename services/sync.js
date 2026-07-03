import { firebaseProvider } from './providers/FirebaseProvider.js'

class CloudSyncEngine {
  constructor() {
    this.syncInterval = null
    this.onStatusChange = () => {}
  }

  get bucketId() {
    return firebaseProvider.bucketId
  }

  set bucketId(val) {
    firebaseProvider.bucketId = val
  }

  get isOnline() {
    return firebaseProvider.isOnline
  }

  set isOnline(val) {
    firebaseProvider.isOnline = val
  }

  async init(statusCallback) {
    if (statusCallback) this.onStatusChange = statusCallback

    window.addEventListener('online', () => {
      firebaseProvider.isOnline = true
      this.onStatusChange('Online')
      this.flushQueue()
    })

    window.addEventListener('offline', () => {
      firebaseProvider.isOnline = false
      this.onStatusChange('Offline')
    })

    // Start periodic sync check every 45 seconds
    if (this.syncInterval) clearInterval(this.syncInterval)
    this.syncInterval = setInterval(() => {
      this.triggerSync()
    }, 45000)

    // Run initial sync check
    this.triggerSync()
  }

  async setCredentials(email, password) {
    this.onStatusChange('Syncing')
    const result = await firebaseProvider.login(email, password)
    if (result.ok) {
      this.onStatusChange('Synced')
    } else {
      this.onStatusChange('Sync Error')
    }
    return result
  }

  async logout() {
    await firebaseProvider.logout()
    this.onStatusChange('Offline')
  }

  async queueLocalUpdate(storeName, key) {
    await firebaseProvider.queueUpdate(storeName, key)
  }

  async triggerSync(forcePull = false) {
    this.onStatusChange('Syncing')
    const result = await firebaseProvider.sync()
    if (result.ok) {
      this.onStatusChange('Synced')
      return true
    } else {
      this.onStatusChange('Sync Error')
      return false
    }
  }

  async flushQueue() {
    return await this.triggerSync()
  }
}

export const syncEngine = new CloudSyncEngine()
export default syncEngine
