// ── SHARED UTILITY HOOKS & ICONS ──────────────────────────────────────────────

// useLocalStorage hook
export function useLocalStorage(key, initialValue) {
  const { useState } = require('react')
  const [value, setValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key)
      return item ? JSON.parse(item) : initialValue
    } catch {
      return initialValue
    }
  })
  const set = (val) => {
    try {
      const v = val instanceof Function ? val(value) : val
      setValue(v)
      window.localStorage.setItem(key, JSON.stringify(v))
    } catch (e) {
      console.error(e)
    }
  }
  return [value, set]
}
