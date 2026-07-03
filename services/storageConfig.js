/**
 * FitOS X — Storage Config
 * Single source of truth for storage mode.
 * Persisted to localStorage. Read everywhere via getConfig().
 */

export const STORAGE_MODES = {
  LOCAL: 'local',
  CLOUD: 'cloud',
}

export const CLOUD_PROVIDERS = {
  FIREBASE: 'firebase',
  NONE: 'none',
}

const CONFIG_KEY = 'fitos_storage_config'

const DEFAULTS = {
  mode: STORAGE_MODES.LOCAL,
  provider: CLOUD_PROVIDERS.NONE,
  autoSync: true,
}

export function getConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_KEY)
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : { ...DEFAULTS }
  } catch {
    return { ...DEFAULTS }
  }
}

export function setConfig(partial) {
  const current = getConfig()
  const next = { ...current, ...partial }
  localStorage.setItem(CONFIG_KEY, JSON.stringify(next))
  window.dispatchEvent(new CustomEvent('fitos-storage-config-change', { detail: next }))
  return next
}

export function isCloudMode() {
  return getConfig().mode === STORAGE_MODES.CLOUD
}

export function isLocalMode() {
  return getConfig().mode === STORAGE_MODES.LOCAL
}
