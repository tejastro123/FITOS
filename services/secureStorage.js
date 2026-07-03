// FitOS X Secure Device Storage Service (Web Crypto AES-GCM)
import { dbInstance } from './db.js'

const ALGO = 'AES-GCM'
const KEY_NAME = 'fitos_secure_master_key'
const CONFIG_NAME = 'fitos_secure_storage_config'

// Map database stores to security categories
const STORE_CATEGORIES = {
  profile: 'preferences',
  habits: 'preferences',
  water: 'health',
  weights: 'health',
  sleep: 'health',
  journal: 'preferences',
  meals: 'preferences',
  mealsLog: 'preferences',
  customFoods: 'preferences',
  recipes: 'preferences',
  exercises: 'preferences',
  groceries: 'preferences',
  measurements: 'health', // Measurements includes health records, cached charts, and offline AI data
  steps: 'health',
  photos: 'photos',
}

class SecureStorageManager {
  constructor() {
    this.masterKeyHex = null
    this.config = {
      health: false,
      photos: false,
      ai_data: false,
      preferences: false,
      pinLockEnabled: false,
      faceUnlockEnabled: false,
      fingerprintUnlockEnabled: false,
      pinCode: '1234',
      autoLockTime: 0, // In minutes (0 = never)
      secureSession: false,
      encryptedCredentials: false,
    }
    this.migrationProgress = {
      isMigrating: false,
      percent: 0,
      currentTable: '',
    }
    this.initPromise = this.init()
  }

  async init() {
    // 1. Load or generate secure master encryption key
    let key = localStorage.getItem(KEY_NAME)
    if (!key) {
      key = await this.generateMasterKey()
      localStorage.setItem(KEY_NAME, key)
      console.log('[Secure Storage] New cryptographically secure master key generated.')
    }
    this.masterKeyHex = key

    // 2. Load encryption config
    const savedConfig = localStorage.getItem(CONFIG_NAME)
    if (savedConfig) {
      try {
        this.config = { ...this.config, ...JSON.parse(savedConfig) }
      } catch (e) {
        console.error('[Secure Storage] Error parsing configuration:', e)
      }
    } else {
      // Save default configuration
      localStorage.setItem(CONFIG_NAME, JSON.stringify(this.config))
    }
  }

  async getMasterKey() {
    await this.initPromise
    return this.masterKeyHex
  }

  // Generate 256-bit AES key
  async generateMasterKey() {
    const key = await window.crypto.subtle.generateKey({ name: ALGO, length: 256 }, true, [
      'encrypt',
      'decrypt',
    ])
    const exported = await window.crypto.subtle.exportKey('raw', key)
    return this.bufToHex(exported)
  }

  // Rotation / backup keys
  async rotateMasterKey(progressCallback) {
    await this.initPromise
    const oldKeyHex = this.masterKeyHex
    const newKeyHex = await this.generateMasterKey()

    // Perform full re-encryption migration across all stores
    this.migrationProgress.isMigrating = true
    this.migrationProgress.percent = 0

    try {
      const stores = Object.keys(STORE_CATEGORIES)
      let processed = 0

      for (const storeName of stores) {
        this.migrationProgress.currentTable = storeName
        if (progressCallback) progressCallback({ ...this.migrationProgress })

        const keys = await dbInstance.getKeys(storeName)
        for (let i = 0; i < keys.length; i++) {
          const key = keys[i]
          const rawValue = await dbInstance.getDirect(storeName, key) // Bypass normal get decryption

          if (rawValue && rawValue.encrypted) {
            // Decrypt with old key, encrypt with new key
            const decrypted = await this.decryptValue(rawValue, oldKeyHex)
            const reEncrypted = await this.encryptValue(decrypted, newKeyHex)
            await dbInstance.putDirect(storeName, key, reEncrypted)
          }
        }

        processed++
        this.migrationProgress.percent = Math.round((processed / stores.length) * 100)
        if (progressCallback) progressCallback({ ...this.migrationProgress })
      }

      this.masterKeyHex = newKeyHex
      localStorage.setItem(KEY_NAME, newKeyHex)
      console.log('[Secure Storage] Master Key Rotation Completed Successfully.')
      return true
    } catch (error) {
      console.error('[Secure Storage] Key Rotation Failed:', error)
      throw error
    } finally {
      this.migrationProgress.isMigrating = false
    }
  }

  isCategoryEnabled(category) {
    return !!this.config[category]
  }

  isStoreEncryptionEnabled(storeName) {
    const category = STORE_CATEGORIES[storeName]
    if (!category) return false

    // Check custom sub-mapping (e.g. measurements holds health, ai_data, reports)
    if (storeName === 'measurements') {
      return this.config.health
    }
    return !!this.config[category]
  }

  async toggleCategoryEncryption(category, enable, progressCallback) {
    await this.initPromise
    if (this.config[category] === enable) return true // Already in desired state

    this.migrationProgress.isMigrating = true
    this.migrationProgress.percent = 0

    try {
      // Save configuration immediately so new writes match state
      this.config[category] = enable
      localStorage.setItem(CONFIG_NAME, JSON.stringify(this.config))

      // Identify stores associated with this category
      const targetStores = Object.entries(STORE_CATEGORIES)
        .filter(([_, cat]) => cat === category)
        .map(([store]) => store)

      const totalTasks = targetStores.length
      let completedTasks = 0

      for (const storeName of targetStores) {
        this.migrationProgress.currentTable = storeName
        if (progressCallback) progressCallback({ ...this.migrationProgress })

        const keys = await dbInstance.getKeys(storeName)
        for (let i = 0; i < keys.length; i++) {
          const key = keys[i]
          const rawValue = await dbInstance.getDirect(storeName, key)

          if (enable) {
            // Encrypt plain records
            if (rawValue && !rawValue.encrypted) {
              const encrypted = await this.encryptValue(rawValue, this.masterKeyHex)
              await dbInstance.putDirect(storeName, key, encrypted)
            }
          } else {
            // Decrypt encrypted records
            if (rawValue && rawValue.encrypted) {
              const decrypted = await this.decryptValue(rawValue, this.masterKeyHex)
              await dbInstance.putDirect(storeName, key, decrypted)
            }
          }
        }

        completedTasks++
        this.migrationProgress.percent = Math.round((completedTasks / totalTasks) * 100)
        if (progressCallback) progressCallback({ ...this.migrationProgress })
      }

      return true
    } catch (e) {
      console.error(`[Secure Storage] Migration failed for ${category}:`, e)
      // Rollback config state on error
      this.config[category] = !enable
      localStorage.setItem(CONFIG_NAME, JSON.stringify(this.config))
      throw e
    } finally {
      this.migrationProgress.isMigrating = false
    }
  }

  // --- Core Encryption Wrappers ---

  async encryptIfNeeded(storeName, value) {
    await this.initPromise
    if (!value) return value
    if (!this.isStoreEncryptionEnabled(storeName)) return value

    // If it's already encrypted, do not double encrypt
    if (value && typeof value === 'object' && value.encrypted) return value

    try {
      return await this.encryptValue(value, this.masterKeyHex)
    } catch (e) {
      console.error(`[Secure Storage] Encryption failed for store ${storeName}:`, e)
      return value // Fallback to raw on failure
    }
  }

  async decryptIfNeeded(storeName, value) {
    await this.initPromise
    if (!value) return value

    // Check if the value is encrypted (regardless of whether store encryption is currently on or off)
    if (value && typeof value === 'object' && value.encrypted) {
      try {
        return await this.decryptValue(value, this.masterKeyHex)
      } catch (e) {
        console.error(`[Secure Storage] Decryption failed for store ${storeName}:`, e)
        return value // Fallback to raw
      }
    }
    return value
  }

  async encryptValue(value, keyHex) {
    const text = typeof value === 'object' ? JSON.stringify(value) : String(value)
    const keyBuf = this.hexToBuf(keyHex)
    const key = await window.crypto.subtle.importKey('raw', keyBuf, ALGO, false, ['encrypt'])
    const iv = window.crypto.getRandomValues(new Uint8Array(12))
    const encodedText = new TextEncoder().encode(text)
    const encryptedBuf = await window.crypto.subtle.encrypt({ name: ALGO, iv }, key, encodedText)

    return {
      ciphertext: this.bufToHex(encryptedBuf),
      iv: this.bufToHex(iv),
      encrypted: true,
    }
  }

  async decryptValue(encryptedObj, keyHex) {
    if (!encryptedObj || !encryptedObj.encrypted || !encryptedObj.ciphertext || !encryptedObj.iv) {
      return encryptedObj
    }
    const keyBuf = this.hexToBuf(keyHex)
    const key = await window.crypto.subtle.importKey('raw', keyBuf, ALGO, false, ['decrypt'])
    const iv = new Uint8Array(this.hexToBuf(encryptedObj.iv))
    const ciphertext = this.hexToBuf(encryptedObj.ciphertext)
    const decryptedBuf = await window.crypto.subtle.decrypt({ name: ALGO, iv }, key, ciphertext)
    const text = new TextDecoder().decode(decryptedBuf)
    try {
      return JSON.parse(text)
    } catch (e) {
      return text
    }
  }

  // --- Statistics & Diagnostics ---
  async getEncryptionStats() {
    await this.initPromise
    const stats = {}
    const stores = Object.keys(STORE_CATEGORIES)

    for (const storeName of stores) {
      const keys = await dbInstance.getKeys(storeName)
      let encryptedCount = 0
      let plainCount = 0

      for (const key of keys) {
        const item = await dbInstance.getDirect(storeName, key)
        if (item && item.encrypted) {
          encryptedCount++
        } else if (item !== undefined) {
          plainCount++
        }
      }

      stats[storeName] = {
        total: keys.length,
        encrypted: encryptedCount,
        plain: plainCount,
        category: STORE_CATEGORIES[storeName],
      }
    }

    return stats
    // --- Secure Session Storage & Encrypted Credentials ---
  }

  async setSessionItem(key, value) {
    await this.initPromise
    if (this.config.secureSession) {
      try {
        const encrypted = await this.encryptValue(value, this.masterKeyHex)
        sessionStorage.setItem(key, JSON.stringify(encrypted))
      } catch (e) {
        console.error('[Secure Storage] Session encryption failed:', e)
        sessionStorage.setItem(
          key,
          typeof value === 'object' ? JSON.stringify(value) : String(value)
        )
      }
    } else {
      sessionStorage.setItem(key, typeof value === 'object' ? JSON.stringify(value) : String(value))
    }
  }

  async getSessionItem(key) {
    await this.initPromise
    const val = sessionStorage.getItem(key)
    if (!val) return null
    try {
      const parsed = JSON.parse(val)
      if (parsed && parsed.encrypted) {
        return await this.decryptValue(parsed, this.masterKeyHex)
      }
      return parsed
    } catch (e) {
      return val
    }
  }

  async setCredential(key, value) {
    await this.initPromise
    const storageKey = `fitos_cred_${key}`
    if (this.config.encryptedCredentials) {
      try {
        const encrypted = await this.encryptValue(value, this.masterKeyHex)
        localStorage.setItem(storageKey, JSON.stringify(encrypted))
      } catch (e) {
        console.error('[Secure Storage] Credential encryption failed:', e)
        localStorage.setItem(
          storageKey,
          typeof value === 'object' ? JSON.stringify(value) : String(value)
        )
      }
    } else {
      localStorage.setItem(
        storageKey,
        typeof value === 'object' ? JSON.stringify(value) : String(value)
      )
    }
  }

  async getCredential(key) {
    await this.initPromise
    const storageKey = `fitos_cred_${key}`
    const val = localStorage.getItem(storageKey)
    if (!val) return null
    try {
      const parsed = JSON.parse(val)
      if (parsed && parsed.encrypted) {
        return await this.decryptValue(parsed, this.masterKeyHex)
      }
      return parsed
    } catch (e) {
      return val
    }
  }

  async updateSecurityConfig(newFields) {
    await this.initPromise
    const oldConfig = { ...this.config }
    this.config = { ...this.config, ...newFields }
    localStorage.setItem(CONFIG_NAME, JSON.stringify(this.config))

    // Handle credential migration on toggle change
    if (
      newFields.hasOwnProperty('encryptedCredentials') &&
      newFields.encryptedCredentials !== oldConfig.encryptedCredentials
    ) {
      const encryptCreds = newFields.encryptedCredentials
      const prefix = 'fitos_cred_'
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key && key.startsWith(prefix)) {
          const val = localStorage.getItem(key)
          if (val) {
            try {
              if (encryptCreds) {
                let isEncrypted = false
                try {
                  const parsed = JSON.parse(val)
                  if (parsed && parsed.encrypted) isEncrypted = true
                } catch (e) {
                  console.error(`[Secure Storage] Failed parsing credential key: ${key}`, e)
                }

                if (!isEncrypted) {
                  const encrypted = await this.encryptValue(val, this.masterKeyHex)
                  localStorage.setItem(key, JSON.stringify(encrypted))
                }
              } else {
                try {
                  const parsed = JSON.parse(val)
                  if (parsed && parsed.encrypted) {
                    const decrypted = await this.decryptValue(parsed, this.masterKeyHex)
                    localStorage.setItem(key, decrypted)
                  }
                } catch (e) {
                  console.error(`[Secure Storage] Failed decrypting credential key: ${key}`, e)
                }
              }
            } catch (err) {
              console.error(`[Secure Storage] Failed migrating credential key: ${key}`, err)
            }
          }
        }
      }
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('fitos-security-update', { detail: this.config }))
    }
    return this.config
  }

  // --- WebAuthn Biometrics ---

  async registerWebAuthn() {
    if (!window.PublicKeyCredential) {
      throw new Error('WebAuthn (biometrics) is not supported by your browser/device.')
    }
    const challenge = window.crypto.getRandomValues(new Uint8Array(32))
    const userId = window.crypto.getRandomValues(new Uint8Array(16))

    const options = {
      publicKey: {
        challenge,
        rp: { name: 'FitOS X' },
        user: {
          id: userId,
          name: 'user@fitos.app',
          displayName: 'FitOS X User',
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },   // ES256
          { type: 'public-key', alg: -257 },  // RS256
        ],
        authenticatorSelection: {
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 60000,
      },
    }

    const credential = await navigator.credentials.create(options)
    if (!credential) throw new Error('Failed to create biometric credential.')

    const credIdHex = this.bufToHex(credential.rawId)
    localStorage.setItem('fitos_webauthn_cred_id', credIdHex)
    return credIdHex
  }

  async authenticateWebAuthn() {
    if (!window.PublicKeyCredential) {
      throw new Error('WebAuthn (biometrics) is not supported by your browser/device.')
    }
    const credIdHex = localStorage.getItem('fitos_webauthn_cred_id')
    if (!credIdHex) {
      throw new Error('No registered biometric credential found. Please register biometrics in Settings.')
    }

    const credId = this.hexToBuf(credIdHex)
    const challenge = window.crypto.getRandomValues(new Uint8Array(32))

    const options = {
      publicKey: {
        challenge,
        allowCredentials: [
          {
            type: 'public-key',
            id: credId,
          },
        ],
        userVerification: 'required',
        timeout: 60000,
      },
    }

    const assertion = await navigator.credentials.get(options)
    return !!assertion
  }

  // --- Utility Conversions ---

  bufToHex(buf) {
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  }

  hexToBuf(hex) {
    const bytes = new Uint8Array(hex.length / 2)
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(hex.substr(i * 2, 2), 16)
    }
    return bytes.buffer
  }
}

export const secureStorage = new SecureStorageManager()
