import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react'

import { createPortal } from 'react-dom'

import { motion, AnimatePresence } from 'framer-motion'

// ── context ──────────────────────────────────────────────────────────────────
const Ctx = createContext(null)

// ── hook ─────────────────────────────────────────────────────────────────────
export function useContextMenu() {
  return useContext(Ctx)
}

// ── helpers ───────────────────────────────────────────────────────────────────
function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val))
}

// Build props for right-click on desktop + long-press on mobile
// Usage: spread {...contextMenuProps(items)} on any element
export function useContextMenuTrigger(buildItems) {
  const { show } = useContextMenu()
  const timerRef = useRef(null)
  const touchStartRef = useRef({ x: 0, y: 0 })

  const trigger = useCallback(
    (clientX, clientY) => {
      show(clientX, clientY, buildItems())
      const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
      if (hapticsEnabled) {
        import('../services/native.js').then(({ nativeBridge }) => {
          nativeBridge.triggerHaptic('medium')
        })
      }
    },
    [show, buildItems]
  )

  const onContextMenu = useCallback(
    (e) => {
      e.preventDefault()
      e.stopPropagation()
      trigger(e.clientX, e.clientY)
    },
    [trigger]
  )

  const onTouchStart = useCallback(
    (e) => {
      if (e.touches.length !== 1) return
      const touch = e.touches[0]
      touchStartRef.current = { x: touch.clientX, y: touch.clientY }

      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => {
        trigger(touch.clientX, touch.clientY)
        timerRef.current = null
      }, 500)
    },
    [trigger]
  )

  const onTouchMove = useCallback((e) => {
    if (e.touches.length !== 1 || !timerRef.current) return
    const touch = e.touches[0]
    const dx = Math.abs(touch.clientX - touchStartRef.current.x)
    const dy = Math.abs(touch.clientY - touchStartRef.current.y)
    if (dx > 8 || dy > 8) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const onTouchEnd = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  return {
    onContextMenu,
    onTouchStart,
    onTouchMove,
    onTouchEnd,
  }
}

// ── menu item shape ───────────────────────────────────────────────────────────
// { label, icon, shortcut?, action, danger?, disabled?, divider? }

// ── provider ─────────────────────────────────────────────────────────────────
export function ContextMenuProvider({ children }) {
  const [menu, setMenu] = useState(null) // { x, y, items, activeIdx }
  const [activeIdx, setIdx] = useState(0)
  const menuRef = useRef(null)

  const show = useCallback((rawX, rawY, items) => {
    // Clamp so menu never clips offscreen
    const W = window.innerWidth,
      H = window.innerHeight
    const MENU_W = 220,
      MENU_H = Math.min(items.length * 38 + 16, 420)
    const x = clamp(rawX, 8, W - MENU_W - 8)
    const y = clamp(rawY, 8, H - MENU_H - 8)
    setMenu({ x, y, items })
    setIdx(0)
  }, [])

  const hide = useCallback(() => setMenu(null), [])

  // Close on outside click / Escape / scroll
  useEffect(() => {
    if (!menu) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        hide()
        return
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setIdx((i) => Math.min(i + 1, menu.items.length - 1))
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setIdx((i) => Math.max(i - 1, 0))
      }
      if (e.key === 'Enter') {
        const item = menu.items[activeIdx]
        if (item && !item.divider && !item.disabled) {
          item.action()
          hide()
        }
      }
    }
    const onClickOut = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) hide()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClickOut)
    document.addEventListener('touchstart', onClickOut)
    document.addEventListener('scroll', hide, { passive: true, capture: true })
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onClickOut)
      document.removeEventListener('touchstart', onClickOut)
      document.removeEventListener('scroll', hide, { capture: true })
    }
  }, [menu, activeIdx, hide])

  const exec = (item) => {
    if (!item.disabled) {
      item.action()
      hide()
    }
  }

  return (
    <Ctx.Provider value={{ show, hide }}>
      {children}

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {menu && (
              <>
                {/* Invisible backdrop for touch devices */}
                <div
                  style={{ position: 'fixed', inset: 0, zIndex: 9000 }}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    hide()
                  }}
                />

                <motion.div
                  ref={menuRef}
                  key="ctx-menu"
                  initial={{ opacity: 0, scale: 0.92, y: -6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.92, y: -6 }}
                  transition={{ duration: 0.13, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    position: 'fixed',
                    left: menu.x,
                    top: menu.y,
                    zIndex: 9001,
                    minWidth: 220,
                    background: 'rgba(13,13,15,0.97)',
                    border: '1px solid rgba(255,255,255,0.09)',
                    borderRadius: 14,
                    boxShadow:
                      '0 24px 56px rgba(0,0,0,0.7), 0 0 0 1px rgba(249,115,22,0.04), inset 0 1px 0 rgba(255,255,255,0.04)',
                    overflow: 'hidden',
                    padding: '6px',
                    fontFamily: "'Inter', sans-serif",
                    userSelect: 'none',
                  }}
                >
                  {menu.items.map((item, i) => {
                    if (item.divider) {
                      return (
                        <div
                          key={`div-${i}`}
                          style={{
                            height: 1,
                            margin: '5px 8px',
                            background: 'rgba(255,255,255,0.06)',
                          }}
                        />
                      )
                    }
                    const isActive = activeIdx === i
                    return (
                      <div
                        key={item.label}
                        onClick={() => exec(item)}
                        onMouseEnter={() => setIdx(i)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '8px 10px',
                          borderRadius: 9,
                          cursor: item.disabled ? 'not-allowed' : 'pointer',
                          opacity: item.disabled ? 0.38 : 1,
                          background: isActive
                            ? item.danger
                              ? 'rgba(239,68,68,0.12)'
                              : 'rgba(249,115,22,0.1)'
                            : 'transparent',
                          transition: 'background 0.1s',
                        }}
                      >
                        {/* Icon bubble */}
                        <span
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 8,
                            flexShrink: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 14,
                            background: isActive
                              ? item.danger
                                ? 'rgba(239,68,68,0.18)'
                                : 'rgba(249,115,22,0.14)'
                              : 'rgba(255,255,255,0.05)',
                            border: `1px solid ${
                              isActive
                                ? item.danger
                                  ? 'rgba(239,68,68,0.3)'
                                  : 'rgba(249,115,22,0.25)'
                                : 'rgba(255,255,255,0.06)'
                            }`,
                            transition: 'all 0.1s',
                          }}
                        >
                          {item.icon}
                        </span>

                        {/* Label */}
                        <span
                          style={{
                            flex: 1,
                            fontSize: 13,
                            fontWeight: 500,
                            color: item.danger
                              ? isActive
                                ? '#f87171'
                                : '#ef4444'
                              : isActive
                                ? '#fff'
                                : '#d4d4d8',
                            transition: 'color 0.1s',
                          }}
                        >
                          {item.label}
                        </span>

                        {/* Shortcut */}
                        {item.shortcut && (
                          <kbd
                            style={{
                              background: 'rgba(255,255,255,0.05)',
                              border: '1px solid rgba(255,255,255,0.09)',
                              borderRadius: 5,
                              padding: '1px 5px',
                              fontSize: 10,
                              color: '#52525b',
                              fontFamily: 'monospace',
                            }}
                          >
                            {item.shortcut}
                          </kbd>
                        )}

                        {/* Active left bar */}
                        {isActive && (
                          <div
                            style={{
                              position: 'absolute',
                              left: 0,
                              top: 6,
                              bottom: 6,
                              width: 3,
                              borderRadius: '0 2px 2px 0',
                              background: item.danger ? '#ef4444' : '#f97316',
                            }}
                          />
                        )}
                      </div>
                    )
                  })}
                </motion.div>
              </>
            )}
          </AnimatePresence>,
          document.body
        )}
    </Ctx.Provider>
  )
}

// ── Swipe action overlay (shows on swipe) ─────────────────────────────────────
export function SwipeActionHint({ direction, label, color = '#ef4444', icon = '🗑️', visible }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          style={{
            position: 'absolute',
            [direction === 'left' ? 'right' : 'left']: 0,
            top: 0,
            bottom: 0,
            display: 'flex',
            alignItems: 'center',
            padding: '0 20px',
            gap: 6,
            background: color,
            borderRadius: direction === 'left' ? '0 12px 12px 0' : '12px 0 0 12px',
            color: '#fff',
            fontSize: 13,
            fontWeight: 700,
            pointerEvents: 'none',
          }}
        >
          <span>{icon}</span>
          <span>{label}</span>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ── PRESET ITEM BUILDERS ──────────────────────────────────────────────────────

export function habitMenuItems({
  onComplete,
  onSkip,
  onEdit,
  onDuplicate,
  onDelete,
  onMarkAll,
  onResetStreak,
  onChangeCategory,
} = {}) {
  return [
    { icon: '✅', label: 'Complete', action: onComplete || (() => {}) },
    { icon: '⏭️', label: 'Skip Today', action: onSkip || (() => {}) },
    { divider: true },
    { icon: '✏️', label: 'Edit', action: onEdit || (() => {}) },
    { icon: '📋', label: 'Duplicate', action: onDuplicate || (() => {}) },
    { icon: '🏷️', label: 'Change Category', action: onChangeCategory || (() => {}) },
    { divider: true },
    { icon: '🎯', label: 'Mark All Complete', action: onMarkAll || (() => {}) },
    { icon: '🔄', label: 'Reset Streak', action: onResetStreak || (() => {}) },
    { divider: true },
    { icon: '🗑️', label: 'Delete', action: onDelete || (() => {}), danger: true },
  ]
}

export function mealMenuItems({
  onDuplicate,
  onEdit,
  onDelete,
  onFavorite,
  onTemplate,
  onCopyNutrition,
  onShare,
} = {}) {
  return [
    { icon: '📋', label: 'Duplicate Meal', action: onDuplicate || (() => {}) },
    { icon: '✏️', label: 'Edit', action: onEdit || (() => {}) },
    { icon: '⭐', label: 'Favorite', action: onFavorite || (() => {}) },
    { divider: true },
    { icon: '📄', label: 'Add to Template', action: onTemplate || (() => {}) },
    { icon: '📊', label: 'Copy Nutrition', action: onCopyNutrition || (() => {}) },
    { icon: '📤', label: 'Share', action: onShare || (() => {}) },
    { divider: true },
    { icon: '🗑️', label: 'Delete', action: onDelete || (() => {}), danger: true },
  ]
}

export function workoutMenuItems({
  onRepeat,
  onEdit,
  onRename,
  onDuplicate,
  onDelete,
  onFavorite,
  onExport,
} = {}) {
  return [
    { icon: '🔁', label: 'Repeat Workout', action: onRepeat || (() => {}), shortcut: 'R' },
    { icon: '✏️', label: 'Edit', action: onEdit || (() => {}) },
    { icon: '🏷️', label: 'Rename', action: onRename || (() => {}) },
    { icon: '📋', label: 'Duplicate', action: onDuplicate || (() => {}) },
    { icon: '⭐', label: 'Favorite', action: onFavorite || (() => {}) },
    { divider: true },
    { icon: '📤', label: 'Export', action: onExport || (() => {}) },
    { divider: true },
    { icon: '🗑️', label: 'Delete', action: onDelete || (() => {}), danger: true },
  ]
}

export function weightMenuItems({ onEdit, onDelete, onCompare, onViewTrend } = {}) {
  return [
    { icon: '✏️', label: 'Edit Entry', action: onEdit || (() => {}) },
    { icon: '📊', label: 'View Trend', action: onViewTrend || (() => {}) },
    { icon: '⚖️', label: 'Compare', action: onCompare || (() => {}) },
    { divider: true },
    { icon: '🗑️', label: 'Delete', action: onDelete || (() => {}), danger: true },
  ]
}

export function bulkMenuItems({
  selected = 0,
  onDelete,
  onExport,
  onArchive,
  onComplete,
  onMove,
  onDuplicate,
} = {}) {
  return [
    { icon: '✅', label: `Complete ${selected} items`, action: onComplete || (() => {}) },
    { icon: '📤', label: 'Export selected', action: onExport || (() => {}) },
    { icon: '📂', label: 'Move to...', action: onMove || (() => {}) },
    { icon: '📋', label: 'Duplicate all', action: onDuplicate || (() => {}) },
    { icon: '📦', label: 'Archive', action: onArchive || (() => {}) },
    { divider: true },
    { icon: '🗑️', label: `Delete ${selected} items`, action: onDelete || (() => {}), danger: true },
  ]
}
