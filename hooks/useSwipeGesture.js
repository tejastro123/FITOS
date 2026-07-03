import { useRef, useCallback } from 'react'

/**
 * useSwipeGesture — horizontal swipe detection on touch devices.
 * @param {object} opts
 *   onSwipeLeft  — fired when user swipes left ≥ threshold px
 *   onSwipeRight — fired when user swipes right ≥ threshold px
 *   threshold    — min px to count as a swipe (default 72)
 * Returns props to spread on the container element.
 */
export function useSwipeGesture({ onSwipeLeft, onSwipeRight, threshold = 72 } = {}) {
  const start = useRef(null)

  const onTouchStart = useCallback((e) => {
    start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  }, [])

  const onTouchEnd = useCallback(
    (e) => {
      if (!start.current) return
      const dx = e.changedTouches[0].clientX - start.current.x
      const dy = e.changedTouches[0].clientY - start.current.y
      // Only count if horizontal dominates
      if (Math.abs(dx) < Math.abs(dy) * 1.5) {
        start.current = null
        return
      }
      if (dx < -threshold && onSwipeLeft) {
        const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
        if (hapticsEnabled) {
          import('../services/native.js').then(({ nativeBridge }) => {
            nativeBridge.triggerHaptic('light')
          })
        }
        onSwipeLeft(e)
      }
      if (dx > threshold && onSwipeRight) {
        const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
        if (hapticsEnabled) {
          import('../services/native.js').then(({ nativeBridge }) => {
            nativeBridge.triggerHaptic('light')
          })
        }
        onSwipeRight(e)
      }
      start.current = null
    },
    [onSwipeLeft, onSwipeRight, threshold]
  )

  const onTouchMove = useCallback((e) => {
    if (!start.current) return
    const dx = Math.abs(e.touches[0].clientX - start.current.x)
    const dy = Math.abs(e.touches[0].clientY - start.current.y)
    // Prevent page scroll only when clearly horizontal
    if (dx > dy * 1.5 && dx > 10) e.preventDefault()
  }, [])

  return { onTouchStart, onTouchEnd, onTouchMove }
}
