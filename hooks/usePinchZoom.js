import { useState, useRef } from 'react'

export function usePinchZoom() {
  const [scale, setScale] = useState(1)
  const touchStartDistRef = useRef(null)
  const initialScaleRef = useRef(1)

  const onTouchStart = (e) => {
    if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      )
      touchStartDistRef.current = dist
      initialScaleRef.current = scale
    }
  }

  const onTouchMove = (e) => {
    if (e.touches.length === 2 && touchStartDistRef.current !== null) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      )
      const factor = dist / touchStartDistRef.current
      const newScale = Math.min(Math.max(1, initialScaleRef.current * factor), 2.5)
      setScale(newScale)
    }
  }

  const onTouchEnd = () => {
    touchStartDistRef.current = null
  }

  const resetZoom = () => {
    setScale(1)
    initialScaleRef.current = 1
  }

  return {
    scale,
    resetZoom,
    bind: {
      onTouchStart,
      onTouchMove,
      onTouchEnd,
    },
  }
}
