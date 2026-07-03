import React, { useState, useEffect, useRef } from 'react'

import { useNavigate, useLocation } from 'react-router-dom'

import toast from 'react-hot-toast'

import { useQueryClient } from '@tanstack/react-query'

import { useTheme } from '../hooks/useTheme.jsx'

import { nativeBridge } from '../services/native.js'

const NAV_TABS = [
  { id: 'dashboard', path: '/dashboard' },
  { id: 'widgets', path: '/widgets' },
  { id: 'analytics', path: '/analytics' },
  { id: 'steps', path: '/steps' },
  { id: 'nutrition', path: '/nutrition' },
  { id: 'workout', path: '/workout' },
  { id: 'habits', path: '/habits' },
  { id: 'progress', path: '/progress' },
  { id: 'calendar', path: '/calendar' },
  { id: 'water', path: '/water' },
  { id: 'sleep', path: '/sleep' },
  { id: 'journal', path: '/journal' },
  { id: 'achievements', path: '/achievements' },
  { id: 'settings', path: '/settings' },
]

export default function MobileGestureEngine() {
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const { themeMode, setThemeMode } = useTheme()

  // Pull to refresh states
  const [pullDistance, setPullDistance] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Edge Swipe visual indicator states
  const [edgeIndicator, setEdgeIndicator] = useState(null) // 'left' or 'right'

  // Touch tracking refs
  const touchStartRef = useRef({ x: 0, y: 0, time: 0 })
  const lastTapRef = useRef(0)

  // 1. Unified Touch Event Listener
  useEffect(() => {
    let activeSwipeableCard = null
    let cardStartX = 0
    let cardCurrentX = 0
    const cardMaxActionDistance = 120

    const triggerHaptic = (style = 'light') => {
      const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
      if (hapticsEnabled) {
        nativeBridge.triggerHaptic(style)
      }
    }

    const handleTouchStart = (e) => {
      const touch = e.touches[0]
      touchStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: Date.now(),
      }

      // Check for swipeable card target
      const card = e.target.closest('.swipeable-card')
      if (card) {
        activeSwipeableCard = card
        cardStartX = touch.clientX
        cardCurrentX = 0
        card.style.transition = 'none'
      } else {
        activeSwipeableCard = null
      }
    }

    const handleTouchMove = (e) => {
      if (e.touches.length === 1) {
        const touch = e.touches[0]
        const dx = touch.clientX - touchStartRef.current.x
        const dy = touch.clientY - touchStartRef.current.y

        // Swipeable card handling
        if (activeSwipeableCard) {
          cardCurrentX = dx
          const translateVal = Math.max(-cardMaxActionDistance, Math.min(cardMaxActionDistance, dx))
          activeSwipeableCard.style.transform = `translateX(${translateVal}px)`

          if (dx > 30) {
            activeSwipeableCard.setAttribute('data-swipe-dir', 'right')
          } else if (dx < -30) {
            activeSwipeableCard.setAttribute('data-swipe-dir', 'left')
          } else {
            activeSwipeableCard.removeAttribute('data-swipe-dir')
          }
          return
        }

        // Pull to refresh handling
        if (window.scrollY === 0 && dy > 0 && !isRefreshing) {
          if (Math.abs(dx) < dy * 0.5) {
            const pull = Math.min(140, dy * 0.4)
            setPullDistance(pull)
            if (pull > 80 && pullDistance <= 80) {
              triggerHaptic('medium')
            }
            if (dy > 10) {
              e.preventDefault()
            }
          }
        }
      }
    }

    const handleTouchEnd = (e) => {
      const touchTime = Date.now() - touchStartRef.current.time
      const sensitivity = Number(localStorage.getItem('fitos_gesture_sensitivity')) || 80
      const swipeTabsEnabled = localStorage.getItem('fitos_gesture_swipe_tabs') !== 'false'

      // 1. Swipeable Card snap/action
      if (activeSwipeableCard) {
        activeSwipeableCard.style.transition = 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)'

        if (cardCurrentX > sensitivity) {
          triggerHaptic('success')
          toast.success('Marked complete!')
          activeSwipeableCard.dispatchEvent(
            new CustomEvent('fitos-card-swipe-right', { bubbles: true })
          )
        } else if (cardCurrentX < -sensitivity) {
          triggerHaptic('warning')
          toast.error('Dismissed!')
          activeSwipeableCard.dispatchEvent(
            new CustomEvent('fitos-card-swipe-left', { bubbles: true })
          )
        }

        activeSwipeableCard.style.transform = ''
        activeSwipeableCard.removeAttribute('data-swipe-dir')
        activeSwipeableCard = null
        return
      }

      // 2. Pull to Refresh release
      if (pullDistance > 0 && !isRefreshing) {
        if (pullDistance >= 80) {
          setIsRefreshing(true)
          setPullDistance(80)
          triggerHaptic('success')
          toast.success('Syncing data...')

          queryClient
            .refetchQueries()
            .then(() => {
              setTimeout(() => {
                setIsRefreshing(false)
                setPullDistance(0)
              }, 800)
            })
            .catch(() => {
              setIsRefreshing(false)
              setPullDistance(0)
            })
        } else {
          setPullDistance(0)
        }
      }

      if (e.changedTouches.length !== 1) return
      const touch = e.changedTouches[0]
      const dx = touch.clientX - touchStartRef.current.x
      const dy = touch.clientY - touchStartRef.current.y
      const distance = Math.sqrt(dx * dx + dy * dy)

      // 3. Double Tap Detection
      if (distance < 10 && touchTime < 250) {
        const now = Date.now()
        if (now - lastTapRef.current < 300) {
          triggerHaptic('heavy')
          window.dispatchEvent(new CustomEvent('fitos-open-cmd'))
          toast.success('⚡ Search panel activated')
          lastTapRef.current = 0
          return
        }
        lastTapRef.current = now
      }

      // 4. Swipe Between Tabs
      if (
        swipeTabsEnabled &&
        touchTime < 350 &&
        Math.abs(dy) < 60 &&
        Math.abs(dx) > sensitivity * 1.25
      ) {
        const ignoreSwipe = e.target.closest('.no-swipe, .pinch-zoom-chart, input, textarea')
        if (ignoreSwipe) return

        const currentIdx = NAV_TABS.findIndex((t) => location.pathname === t.path)
        if (currentIdx !== -1) {
          if (dx < -(sensitivity * 1.25)) {
            const nextIdx = (currentIdx + 1) % NAV_TABS.length
            triggerHaptic('selection')
            navigate(NAV_TABS[nextIdx].path)
          } else if (dx > sensitivity * 1.25) {
            const prevIdx = (currentIdx - 1 + NAV_TABS.length) % NAV_TABS.length
            triggerHaptic('selection')
            navigate(NAV_TABS[prevIdx].path)
          }
        }
      }

      // 5. Edge Swipe Navigation
      if (touchTime < 300 && Math.abs(dy) < 50) {
        const startX = touchStartRef.current.x
        const W = window.innerWidth

        if (startX < 35 && dx > sensitivity) {
          triggerHaptic('selection')
          setEdgeIndicator('left')
          setTimeout(() => setEdgeIndicator(null), 300)
          navigate(-1)
        } else if (startX > W - 35 && dx < -sensitivity) {
          triggerHaptic('selection')
          setEdgeIndicator('right')
          setTimeout(() => setEdgeIndicator(null), 300)
          navigate('/settings')
        }
      }
    }

    window.addEventListener('touchstart', handleTouchStart, { passive: false })
    window.addEventListener('touchmove', handleTouchMove, { passive: false })
    window.addEventListener('touchend', handleTouchEnd)

    return () => {
      window.removeEventListener('touchstart', handleTouchStart)
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', handleTouchEnd)
    }
  }, [navigate, location, pullDistance, isRefreshing, queryClient])

  // 2. Multitouch theme cycling & Share hub triggers
  useEffect(() => {
    const handleTouchStartGlobal = (e) => {
      if (e.touches.length === 2) {
        const handleTwoFingerEnd = (endEvent) => {
          if (endEvent.touches.length === 0) {
            const themes = ['light', 'dark', 'amoled']
            const nextIdx = (themes.indexOf(themeMode) + 1) % themes.length
            setThemeMode(themes[nextIdx])
            toast.success(`Theme switched to ${themes[nextIdx].toUpperCase()}`, { icon: '🌓' })

            const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
            if (hapticsEnabled) {
              nativeBridge.triggerHaptic('medium')
            }
          }
          window.removeEventListener('touchend', handleTwoFingerEnd)
        }
        window.addEventListener('touchend', handleTwoFingerEnd)
      } else if (e.touches.length === 3) {
        const startY = (e.touches[0].clientY + e.touches[1].clientY + e.touches[2].clientY) / 3

        const handleThreeFingerMove = (moveEvent) => {
          if (moveEvent.touches.length === 3) {
            const currentY =
              (moveEvent.touches[0].clientY +
                moveEvent.touches[1].clientY +
                moveEvent.touches[2].clientY) /
              3
            if (currentY - startY > 120) {
              window.dispatchEvent(new CustomEvent('fitos-open-share'))
              toast.success('📤 Share Hub activated!')
              const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
              if (hapticsEnabled) {
                nativeBridge.triggerHaptic('heavy')
              }
              window.removeEventListener('touchmove', handleThreeFingerMove)
            }
          }
        }

        const handleThreeFingerEnd = () => {
          window.removeEventListener('touchmove', handleThreeFingerMove)
          window.removeEventListener('touchend', handleThreeFingerEnd)
        }

        window.addEventListener('touchmove', handleThreeFingerMove)
        window.addEventListener('touchend', handleThreeFingerEnd)
      }
    }

    window.addEventListener('touchstart', handleTouchStartGlobal)
    return () => {
      window.removeEventListener('touchstart', handleTouchStartGlobal)
    }
  }, [themeMode, setThemeMode])

  // 3. Swipe Up from bottom edge opens command palette
  useEffect(() => {
    const handleSwipeUp = (e) => {
      if (e.touches.length === 1) {
        const touch = e.touches[0]
        const H = window.innerHeight

        if (touch.clientY > H - 85) {
          const startY = touch.clientY
          const handleMove = (me) => {
            const currentY = me.touches[0].clientY
            if (startY - currentY > 70) {
              window.dispatchEvent(new CustomEvent('fitos-open-cmd'))
              toast.success('🔍 Search panel opened!')
              const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
              if (hapticsEnabled) {
                nativeBridge.triggerHaptic('medium')
              }
              window.removeEventListener('touchmove', handleMove)
            }
          }
          const handleEnd = () => {
            window.removeEventListener('touchmove', handleMove)
            window.removeEventListener('touchend', handleEnd)
          }
          window.addEventListener('touchmove', handleMove)
          window.addEventListener('touchend', handleEnd)
        }
      }
    }
    window.addEventListener('touchstart', handleSwipeUp)
    return () => window.removeEventListener('touchstart', handleSwipeUp)
  }, [])

  // 4. Device Shake Detection
  useEffect(() => {
    let lastX = null,
      lastY = null,
      lastZ = null
    const shakeThreshold = 18

    const handleMotion = (e) => {
      const acc = e.accelerationIncludingGravity
      if (!acc) return

      if (lastX !== null) {
        const dx = Math.abs(acc.x - lastX)
        const dy = Math.abs(acc.y - lastY)
        const dz = Math.abs(acc.z - lastZ)

        if (
          (dx > shakeThreshold && dy > shakeThreshold) ||
          (dx > shakeThreshold && dz > shakeThreshold) ||
          (dy > shakeThreshold && dz > shakeThreshold)
        ) {
          toast.success('✨ Opening AI Advisor... Ask me anything!', { icon: '🤖' })
          window.dispatchEvent(new CustomEvent('fitos-open-cmd'))
          const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
          if (hapticsEnabled) {
            nativeBridge.triggerHaptic('heavy')
          }
        }
      }

      lastX = acc.x
      lastY = acc.y
      lastZ = acc.z
    }

    if (window.DeviceMotionEvent) {
      window.addEventListener('devicemotion', handleMotion)
    }

    return () => {
      if (window.DeviceMotionEvent) {
        window.removeEventListener('devicemotion', handleMotion)
      }
    }
  }, [])

  // 5. Pinch to Zoom Charts
  useEffect(() => {
    const handleChartPinch = (e) => {
      const chart = e.target.closest('.pinch-zoom-chart, .recharts-responsive-container')
      if (!chart || e.touches.length !== 2) return

      e.preventDefault()
      const t1 = e.touches[0]
      const t2 = e.touches[1]
      const initialDist = Math.sqrt(
        Math.pow(t2.clientX - t1.clientX, 2) + Math.pow(t2.clientY - t1.clientY, 2)
      )
      const currentScale = Number(chart.getAttribute('data-zoom-scale') || '1')

      const handleMove = (me) => {
        if (me.touches.length === 2) {
          const mt1 = me.touches[0]
          const mt2 = me.touches[1]
          const dist = Math.sqrt(
            Math.pow(mt2.clientX - mt1.clientX, 2) + Math.pow(mt2.clientY - mt1.clientY, 2)
          )
          const factor = dist / initialDist
          const targetScale = Math.max(0.6, Math.min(2.5, currentScale * factor))

          chart.style.transform = `scale(${targetScale})`
          chart.setAttribute('data-zoom-scale', targetScale.toString())
        }
      }

      const handleEnd = () => {
        window.removeEventListener('touchmove', handleMove)
        window.removeEventListener('touchend', handleEnd)
      }

      window.addEventListener('touchmove', handleMove)
      window.addEventListener('touchend', handleEnd)
    }

    window.addEventListener('touchstart', handleChartPinch, { passive: false })
    return () => window.removeEventListener('touchstart', handleChartPinch)
  }, [])

  // 6. Bottom Sheet Drag-to-Dismiss Interactions
  useEffect(() => {
    const handleBottomSheetDrag = (e) => {
      const sheet = e.target.closest('.bottom-sheet')
      if (!sheet) return

      const touch = e.touches[0]
      const startY = touch.clientY
      sheet.style.transition = 'none'

      const handleMove = (me) => {
        const currentY = me.touches[0].clientY
        const dy = currentY - startY
        if (dy > 0) {
          sheet.style.transform = `translateY(${dy}px)`
        }
      }

      const handleEnd = (ee) => {
        const touchEnd = ee.changedTouches[0]
        const dy = touchEnd.clientY - startY

        sheet.style.transition = 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
        if (dy > 150) {
          sheet.style.transform = 'translateY(100%)'
          setTimeout(() => {
            const closeBtn = sheet.querySelector('.bottom-sheet-close')
            if (closeBtn) {
              closeBtn.click()
            } else {
              window.dispatchEvent(new CustomEvent('fitos-close-dialogs'))
            }
            sheet.style.transform = ''
          }, 200)
        } else {
          sheet.style.transform = ''
        }
        window.removeEventListener('touchmove', handleMove)
        window.removeEventListener('touchend', handleEnd)
      }

      window.addEventListener('touchmove', handleMove)
      window.addEventListener('touchend', handleEnd)
    }

    window.addEventListener('touchstart', handleBottomSheetDrag)
    return () => window.removeEventListener('touchstart', handleBottomSheetDrag)
  }, [])

  return (
    <>
      {pullDistance > 0 && (
        <div
          className="fixed top-0 left-0 right-0 z-[9999] flex items-center justify-center pointer-events-none transition-all duration-75"
          style={{
            transform: `translateY(${pullDistance}px) scale(${Math.min(1, pullDistance / 80)})`,
            opacity: Math.min(1, pullDistance / 60),
          }}
        >
          <div className="w-10 h-10 bg-zinc-900 border border-zinc-800 rounded-full flex items-center justify-center shadow-2xl">
            <span
              className={`text-sm ${isRefreshing ? 'animate-spin' : ''}`}
              style={{
                transform: `rotate(${pullDistance * 3}deg)`,
                color: pullDistance >= 80 ? 'var(--accent)' : '#71717a',
              }}
            >
              🔄
            </span>
          </div>
        </div>
      )}

      {edgeIndicator === 'left' && (
        <div className="fixed top-0 left-0 bottom-0 w-2.5 bg-gradient-to-r from-[var(--accent)]/40 to-transparent z-[9999] pointer-events-none animate-pulse" />
      )}
      {edgeIndicator === 'right' && (
        <div className="fixed top-0 right-0 bottom-0 w-2.5 bg-gradient-to-l from-[var(--accent)]/40 to-transparent z-[9999] pointer-events-none animate-pulse" />
      )}
    </>
  )
}
