import { useRef, useCallback } from 'react'

/**
 * useLongPress — fires `callback` after `delay` ms of continuous press.
 * Works mouse + touch. Cancels on move/leave/up.
 * Returns props to spread on target element.
 */
export function useLongPress(callback, { delay = 600, onCancel } = {}) {
  const timer = useRef(null)
  const fired = useRef(false)

  const start = useCallback(
    (e) => {
      // Ignore right-clicks (handled separately)
      if (e.button === 2) return
      fired.current = false
      timer.current = setTimeout(() => {
        fired.current = true
        callback(e)
      }, delay)
    },
    [callback, delay]
  )

  const cancel = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
    if (!fired.current && onCancel) onCancel()
  }, [onCancel])

  const prevent = useCallback((e) => {
    if (fired.current) {
      e.preventDefault()
      e.stopPropagation()
    }
  }, [])

  return {
    onMouseDown: start,
    onMouseUp: cancel,
    onMouseLeave: cancel,
    onTouchStart: (e) => start(e.touches[0] || e),
    onTouchEnd: cancel,
    onTouchMove: cancel,
    onClick: prevent,
    // Prevent native context menu on desktop (we show our own)
    onContextMenu: (e) => {
      e.preventDefault()
    },
  }
}
