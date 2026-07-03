// FitOS X - Native IndexedDB Platform Database
const DB_NAME = 'fitos_indexeddb'
const DB_VERSION = 2
const STORES = [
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
  'syncQueue',
  'photos',
]

class FitOSDB {
  constructor() {
    this.db = null
    this.initPromise = this.init()
  }

  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION)

      request.onerror = (e) => {
        console.error('IndexedDB open error:', e)
        reject(e)
      }

      request.onsuccess = (e) => {
        this.db = e.target.result
        resolve(this.db)
      }

      request.onupgradeneeded = (e) => {
        const db = e.target.result
        STORES.forEach((store) => {
          if (!db.objectStoreNames.contains(store)) {
            // All stores use a simple key/value layout
            db.createObjectStore(store)
          }
        })
      }
    })
  }

  async getDb() {
    if (!this.db) {
      await this.initPromise
    }
    return this.db
  }

  // Direct raw CRUD (bypasses encryption) for migrations
  async getDirect(storeName, key) {
    const db = await this.getDb()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([storeName], 'readonly')
      const store = transaction.objectStore(storeName)
      const request = store.get(key)

      request.onsuccess = (e) => resolve(e.target.result)
      request.onerror = (e) => reject(e.target.error)
    })
  }

  async putDirect(storeName, key, value) {
    const db = await this.getDb()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([storeName], 'readwrite')
      const store = transaction.objectStore(storeName)
      const request = store.put(value, key)

      request.onsuccess = () => resolve(value)
      request.onerror = (e) => reject(e.target.error)
    })
  }

  // Basic CRUD
  async get(storeName, key) {
    const rawVal = await this.getDirect(storeName, key)
    const { secureStorage } = await import('./secureStorage.js')
    return await secureStorage.decryptIfNeeded(storeName, rawVal)
  }

  async put(storeName, key, value) {
    const { secureStorage } = await import('./secureStorage.js')
    const encryptedVal = await secureStorage.encryptIfNeeded(storeName, value)
    await this.putDirect(storeName, key, encryptedVal)
    return value
  }

  async delete(storeName, key) {
    const db = await this.getDb()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([storeName], 'readwrite')
      const store = transaction.objectStore(storeName)
      const request = store.delete(key)

      request.onsuccess = () => resolve(true)
      request.onerror = (e) => reject(e.target.error)
    })
  }

  async getAll(storeName) {
    const db = await this.getDb()
    const rawList = await new Promise((resolve, reject) => {
      const transaction = db.transaction([storeName], 'readonly')
      const store = transaction.objectStore(storeName)
      const request = store.getAll()

      request.onsuccess = (e) => resolve(e.target.result)
      request.onerror = (e) => reject(e.target.error)
    })

    const { secureStorage } = await import('./secureStorage.js')
    return await Promise.all(rawList.map((item) => secureStorage.decryptIfNeeded(storeName, item)))
  }

  async getKeys(storeName) {
    const db = await this.getDb()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([storeName], 'readonly')
      const store = transaction.objectStore(storeName)
      const request = store.getAllKeys()

      request.onsuccess = (e) => resolve(e.target.result)
      request.onerror = (e) => reject(e.target.error)
    })
  }

  // Get all entries as a key-value object map
  async getAsObjectMap(storeName) {
    const db = await this.getDb()
    const rawMap = await new Promise((resolve, reject) => {
      const transaction = db.transaction([storeName], 'readonly')
      const store = transaction.objectStore(storeName)
      const map = {}

      store.openCursor().onsuccess = (event) => {
        const cursor = event.target.result
        if (cursor) {
          map[cursor.key] = cursor.value
          cursor.continue()
        } else {
          resolve(map)
        }
      }
      transaction.onerror = (e) => reject(e.target.error)
    })

    const { secureStorage } = await import('./secureStorage.js')
    const decryptedMap = {}
    for (const [key, val] of Object.entries(rawMap)) {
      decryptedMap[key] = await secureStorage.decryptIfNeeded(storeName, val)
    }
    return decryptedMap
  }

  // Multi-store ACID Transaction Helper
  async runTransaction(storeNames, mode, callback) {
    const db = await this.getDb()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeNames, mode)

      transaction.oncomplete = () => resolve(true)
      transaction.onerror = (e) => reject(e.target.error)
      transaction.onabort = () => reject(new Error('Transaction aborted'))

      callback(transaction)
    })
  }

  async clear(storeName) {
    const db = await this.getDb()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([storeName], 'readwrite')
      const store = transaction.objectStore(storeName)
      const request = store.clear()

      request.onsuccess = () => resolve(true)
      request.onerror = (e) => reject(e.target.error)
    })
  }
}

export const dbInstance = new FitOSDB()
