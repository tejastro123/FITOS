import { useState, useEffect, useRef, useCallback, useMemo } from 'react'

import { useNavigate } from 'react-router-dom'

import { motion, AnimatePresence } from 'framer-motion'

// ── COMMAND REGISTRY ──────────────────────────────────────────────────────────
const NAV_COMMANDS = [
  {
    id: 'nav-dashboard',
    group: 'Navigation',
    icon: '⚡',
    label: 'Dashboard',
    shortcut: null,
    path: '/dashboard',
  },
  {
    id: 'nav-nutrition',
    group: 'Navigation',
    icon: '🍽️',
    label: 'Nutrition',
    shortcut: null,
    path: '/nutrition',
  },
  {
    id: 'nav-workout',
    group: 'Navigation',
    icon: '💪',
    label: 'Workout',
    shortcut: null,
    path: '/workout',
  },
  {
    id: 'nav-analytics',
    group: 'Navigation',
    icon: '📊',
    label: 'Analytics',
    shortcut: null,
    path: '/analytics',
  },
  {
    id: 'nav-sleep',
    group: 'Navigation',
    icon: '😴',
    label: 'Sleep',
    shortcut: null,
    path: '/sleep',
  },
  {
    id: 'nav-water',
    group: 'Navigation',
    icon: '💧',
    label: 'Water',
    shortcut: null,
    path: '/water',
  },
  {
    id: 'nav-habits',
    group: 'Navigation',
    icon: '✅',
    label: 'Habits',
    shortcut: null,
    path: '/habits',
  },
  {
    id: 'nav-steps',
    group: 'Navigation',
    icon: '🚶',
    label: 'Steps',
    shortcut: null,
    path: '/steps',
  },
  {
    id: 'nav-progress',
    group: 'Navigation',
    icon: '📈',
    label: 'Progress',
    shortcut: null,
    path: '/progress',
  },
  {
    id: 'nav-calendar',
    group: 'Navigation',
    icon: '📅',
    label: 'Calendar',
    shortcut: null,
    path: '/calendar',
  },
  {
    id: 'nav-journal',
    group: 'Navigation',
    icon: '📓',
    label: 'Journal',
    shortcut: null,
    path: '/journal',
  },
  {
    id: 'nav-achievements',
    group: 'Navigation',
    icon: '🏆',
    label: 'Achievements',
    shortcut: null,
    path: '/achievements',
  },
  {
    id: 'nav-widgets',
    group: 'Navigation',
    icon: '📱',
    label: 'Widgets',
    shortcut: null,
    path: '/widgets',
  },
  {
    id: 'nav-settings',
    group: 'Navigation',
    icon: '⚙️',
    label: 'Settings',
    shortcut: null,
    path: '/settings',
  },
  {
    id: 'nav-reports',
    group: 'Navigation',
    icon: '📋',
    label: 'Weekly Report',
    shortcut: null,
    path: '/report/weekly',
  },
]

const ACTION_COMMANDS = [
  {
    id: 'action-add-meal',
    group: 'Actions',
    icon: '🥗',
    label: 'Add Meal',
    event: 'fitos-cmd-add-meal',
  },
  {
    id: 'action-add-workout',
    group: 'Actions',
    icon: '🏋️',
    label: 'Add Workout',
    event: 'fitos-cmd-add-workout',
  },
  {
    id: 'action-log-water',
    group: 'Actions',
    icon: '💧',
    label: 'Log Water',
    event: 'fitos-cmd-log-water',
  },
  {
    id: 'action-add-weight',
    group: 'Actions',
    icon: '⚖️',
    label: 'Add Weight',
    event: 'fitos-cmd-add-weight',
  },
  {
    id: 'action-start-workout',
    group: 'Actions',
    icon: '▶️',
    label: 'Start Workout',
    event: 'fitos-cmd-start-workout',
  },
  {
    id: 'action-focus-timer',
    group: 'Actions',
    icon: '⏱️',
    label: 'Start Focus Timer',
    event: 'fitos-cmd-focus-timer',
  },
  {
    id: 'action-scan-food',
    group: 'Actions',
    icon: '📷',
    label: 'Scan Food',
    event: 'fitos-cmd-scan-food',
  },
  {
    id: 'action-export-pdf',
    group: 'Actions',
    icon: '📄',
    label: 'Export PDF',
    event: 'fitos-cmd-export-pdf',
  },
  {
    id: 'action-backup',
    group: 'Actions',
    icon: '☁️',
    label: 'Backup Data',
    event: 'fitos-cmd-backup',
  },
  {
    id: 'action-restore',
    group: 'Actions',
    icon: '♻️',
    label: 'Restore Backup',
    event: 'fitos-cmd-restore',
  },
  {
    id: 'action-share',
    group: 'Actions',
    icon: '📤',
    label: 'Share Progress',
    event: 'fitos-open-share',
  },
  {
    id: 'action-lock',
    group: 'Actions',
    icon: '🔒',
    label: 'Lock App',
    event: 'fitos-manual-lock',
  },
]

const AI_COMMANDS = [
  {
    id: 'ai-summarize-week',
    group: 'AI',
    icon: '✨',
    label: 'Summarize my week',
    prompt: 'summarize_week',
  },
  {
    id: 'ai-calorie-deficit',
    group: 'AI',
    icon: '🔢',
    label: 'Show calorie deficit',
    prompt: 'calorie_deficit',
  },
  {
    id: 'ai-protein-intake',
    group: 'AI',
    icon: '🥩',
    label: 'Analyze protein intake',
    prompt: 'protein_intake',
  },
  {
    id: 'ai-suggest-workout',
    group: 'AI',
    icon: '💡',
    label: 'Suggest workout',
    prompt: 'suggest_workout',
  },
  {
    id: 'ai-grocery-list',
    group: 'AI',
    icon: '🛒',
    label: 'Generate grocery list',
    prompt: 'grocery_list',
  },
]

const ALL_COMMANDS = [...NAV_COMMANDS, ...ACTION_COMMANDS, ...AI_COMMANDS]

const FAVORITES_KEY = 'fitos_cmd_favorites'
const RECENTS_KEY = 'fitos_cmd_recents'
const MAX_RECENTS = 5

function loadFavorites() {
  try {
    return JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]')
  } catch {
    return []
  }
}
function saveFavorites(ids) {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids))
}
function loadRecents() {
  try {
    return JSON.parse(localStorage.getItem(RECENTS_KEY) || '[]')
  } catch {
    return []
  }
}
function saveRecents(ids) {
  localStorage.setItem(RECENTS_KEY, JSON.stringify(ids))
}

// ── GROUP COLORS ──────────────────────────────────────────────────────────────
const GROUP_META = {
  Navigation: { color: '#0ea5e9', bg: 'rgba(14,165,233,0.12)', border: 'rgba(14,165,233,0.25)' },
  Actions: { color: '#f97316', bg: 'rgba(249,115,22,0.12)', border: 'rgba(249,115,22,0.25)' },
  AI: { color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)', border: 'rgba(139,92,246,0.25)' },
  Favorites: { color: '#ec4899', bg: 'rgba(236,72,153,0.12)', border: 'rgba(236,72,153,0.25)' },
  Recent: { color: '#a1a1aa', bg: 'rgba(161,161,170,0.08)', border: 'rgba(161,161,170,0.15)' },
}

// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function CommandPalette({ isOpen, onClose }) {
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const itemRefs = useRef({})

  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [favorites, setFavorites] = useState(loadFavorites)
  const [recents, setRecents] = useState(loadRecents)
  const [hoverIndex, setHoverIndex] = useState(null)

  // ── Focus input on open ───────────────────────────────────────────────────
  useEffect(() => {
    if (isOpen) {
      setQuery('')
      setActiveIndex(0)
      setTimeout(() => inputRef.current?.focus(), 60)
    }
  }, [isOpen])

  // ── Build flat result list ────────────────────────────────────────────────
  const results = useMemo(() => {
    const q = query.trim().toLowerCase()

    if (!q) {
      // Show: Favorites → Recents → top actions
      const favCmds = favorites
        .map((id) => ALL_COMMANDS.find((c) => c.id === id))
        .filter(Boolean)
        .map((c) => ({ ...c, group: 'Favorites' }))
      const recentCmds = recents
        .map((id) => ALL_COMMANDS.find((c) => c.id === id))
        .filter(Boolean)
        .map((c) => ({ ...c, group: 'Recent' }))
      const defaultCmds = ACTION_COMMANDS.slice(0, 4)

      // Deduplicate: fav + recent + default (no repeats)
      const seen = new Set([...favCmds.map((c) => c.id), ...recentCmds.map((c) => c.id)])
      const deduped = defaultCmds.filter((c) => !seen.has(c.id))

      return [...favCmds, ...recentCmds, ...deduped]
    }

    return ALL_COMMANDS.filter(
      (c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q)
    )
  }, [query, favorites, recents])

  // ── Group results for rendering ───────────────────────────────────────────
  const grouped = useMemo(() => {
    const map = new Map()
    results.forEach((cmd) => {
      if (!map.has(cmd.group)) map.set(cmd.group, [])
      map.get(cmd.group).push(cmd)
    })
    return map
  }, [results])

  // ── Flat indexed list for keyboard nav ────────────────────────────────────
  const flat = useMemo(() => results, [results])

  // ── Execute command ───────────────────────────────────────────────────────
  const execute = useCallback(
    (cmd) => {
      // Update recents
      const next = [cmd.id, ...recents.filter((id) => id !== cmd.id)].slice(0, MAX_RECENTS)
      setRecents(next)
      saveRecents(next)

      onClose()

      if (cmd.path) {
        navigate(cmd.path)
        return
      }
      if (cmd.event) {
        window.dispatchEvent(new CustomEvent(cmd.event))
        return
      }
      if (cmd.prompt) {
        window.dispatchEvent(
          new CustomEvent('fitos-ai-command', { detail: { prompt: cmd.prompt, label: cmd.label } })
        )
        return
      }
    },
    [navigate, onClose, recents]
  )

  // ── Toggle favorite ───────────────────────────────────────────────────────
  const toggleFav = useCallback((e, id) => {
    e.stopPropagation()
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
      saveFavorites(next)
      return next
    })
  }, [])

  // ── Keyboard navigation ───────────────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return
    const handle = (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIndex((i) => Math.min(i + 1, flat.length - 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIndex((i) => Math.max(i - 1, 0))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        if (flat[activeIndex]) execute(flat[activeIndex])
      } else if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [isOpen, flat, activeIndex, execute, onClose])

  // ── Scroll active item into view ──────────────────────────────────────────
  useEffect(() => {
    const el = itemRefs.current[activeIndex]
    if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [activeIndex])

  // ── Reset activeIndex on query change ────────────────────────────────────
  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  if (!isOpen) return null

  let flatIdx = -1

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="cp-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 999,
              background: 'rgba(0,0,0,0.72)',
              backdropFilter: 'blur(8px)',
            }}
          />

          {/* Panel */}
          <motion.div
            key="cp-panel"
            initial={{ opacity: 0, scale: 0.95, y: -16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -16 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            style={{
              position: 'fixed',
              top: '12vh',
              left: '50%',
              transform: 'translateX(-50%)',
              width: 'min(660px, 94vw)',
              zIndex: 1000,
              background: 'rgba(13,13,15,0.97)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '20px',
              boxShadow:
                '0 32px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(249,115,22,0.05), inset 0 1px 0 rgba(255,255,255,0.04)',
              overflow: 'hidden',
            }}
          >
            {/* Search bar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '16px 20px',
                borderBottom: '1px solid rgba(255,255,255,0.06)',
              }}
            >
              <span style={{ fontSize: '18px', opacity: 0.5, flexShrink: 0 }}>🔍</span>
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search commands, navigate, actions…"
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: '#fff',
                  fontSize: '15px',
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: 500,
                }}
              />
              {query && (
                <button
                  onClick={() => setQuery('')}
                  style={{
                    background: 'rgba(255,255,255,0.06)',
                    border: 'none',
                    color: '#71717a',
                    borderRadius: '6px',
                    width: '22px',
                    height: '22px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  ✕
                </button>
              )}
              <kbd
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: '#71717a',
                  borderRadius: '6px',
                  padding: '2px 8px',
                  fontSize: '11px',
                  fontFamily: 'Inter, sans-serif',
                  flexShrink: 0,
                }}
              >
                ESC
              </kbd>
            </div>

            {/* Results list */}
            <div
              ref={listRef}
              style={{
                maxHeight: '420px',
                overflowY: 'auto',
                padding: '8px',
                scrollbarWidth: 'thin',
                scrollbarColor: '#27272a transparent',
              }}
            >
              {flat.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '40px 0',
                    color: '#52525b',
                    fontSize: '13px',
                  }}
                >
                  <div style={{ fontSize: '32px', marginBottom: '8px' }}>🔍</div>
                  No commands found for "<span style={{ color: '#a1a1aa' }}>{query}</span>"
                </div>
              ) : (
                Array.from(grouped.entries()).map(([group, cmds]) => {
                  const meta = GROUP_META[group] || GROUP_META.Actions
                  return (
                    <div key={group} style={{ marginBottom: '4px' }}>
                      {/* Group header */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '6px 10px 4px',
                          fontSize: '10px',
                          fontWeight: 700,
                          letterSpacing: '0.1em',
                          textTransform: 'uppercase',
                          color: meta.color,
                          opacity: 0.7,
                        }}
                      >
                        <div
                          style={{
                            width: '4px',
                            height: '4px',
                            borderRadius: '50%',
                            background: meta.color,
                            opacity: 0.8,
                          }}
                        />
                        {group}
                      </div>

                      {cmds.map((cmd) => {
                        flatIdx++
                        const idx = flatIdx
                        const isActive = activeIndex === idx
                        const isFav = favorites.includes(cmd.id)

                        return (
                          <div
                            key={cmd.id}
                            ref={(el) => (itemRefs.current[idx] = el)}
                            onClick={() => execute(cmd)}
                            onMouseEnter={() => {
                              setActiveIndex(idx)
                              setHoverIndex(idx)
                            }}
                            onMouseLeave={() => setHoverIndex(null)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '12px',
                              padding: '10px 12px',
                              borderRadius: '12px',
                              cursor: 'pointer',
                              transition: 'background 0.12s ease, border-color 0.12s ease',
                              background: isActive
                                ? `linear-gradient(135deg, ${meta.bg}, rgba(255,255,255,0.02))`
                                : 'transparent',
                              border: `1px solid ${isActive ? meta.border : 'transparent'}`,
                              position: 'relative',
                            }}
                          >
                            {/* Icon bubble */}
                            <div
                              style={{
                                width: '34px',
                                height: '34px',
                                borderRadius: '10px',
                                flexShrink: 0,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '16px',
                                background: isActive ? meta.bg : 'rgba(255,255,255,0.04)',
                                border: `1px solid ${isActive ? meta.border : 'rgba(255,255,255,0.06)'}`,
                                transition: 'all 0.12s ease',
                              }}
                            >
                              {cmd.icon}
                            </div>

                            {/* Label + group */}
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div
                                style={{
                                  fontSize: '13.5px',
                                  fontWeight: 600,
                                  color: isActive ? '#fff' : '#d4d4d8',
                                  transition: 'color 0.12s',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {cmd.label}
                              </div>
                              <div
                                style={{
                                  fontSize: '11px',
                                  color: isActive ? meta.color : '#52525b',
                                  transition: 'color 0.12s',
                                  marginTop: '1px',
                                }}
                              >
                                {group === 'Favorites' || group === 'Recent'
                                  ? (ALL_COMMANDS.find((c) => c.id === cmd.id)?.group ?? group)
                                  : group}
                              </div>
                            </div>

                            {/* Right-side: shortcut + fav star */}
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                opacity: isActive || hoverIndex === idx ? 1 : 0,
                                transition: 'opacity 0.15s',
                              }}
                            >
                              {cmd.shortcut && (
                                <kbd
                                  style={{
                                    background: 'rgba(255,255,255,0.06)',
                                    border: '1px solid rgba(255,255,255,0.1)',
                                    color: '#71717a',
                                    borderRadius: '5px',
                                    padding: '1px 7px',
                                    fontSize: '10px',
                                    fontFamily: 'Inter, sans-serif',
                                  }}
                                >
                                  {cmd.shortcut}
                                </kbd>
                              )}
                              <button
                                onClick={(e) => toggleFav(e, cmd.id)}
                                title={isFav ? 'Remove from favorites' : 'Pin to favorites'}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  cursor: 'pointer',
                                  fontSize: '14px',
                                  padding: '2px 4px',
                                  borderRadius: '6px',
                                  color: isFav ? '#ec4899' : '#52525b',
                                  transition: 'color 0.15s, transform 0.15s',
                                  transform: isFav ? 'scale(1.1)' : 'scale(1)',
                                }}
                              >
                                {isFav ? '★' : '☆'}
                              </button>
                            </div>

                            {/* Active left bar */}
                            {isActive && (
                              <div
                                style={{
                                  position: 'absolute',
                                  left: 0,
                                  top: '8px',
                                  bottom: '8px',
                                  width: '3px',
                                  borderRadius: '0 2px 2px 0',
                                  background: meta.color,
                                  boxShadow: `0 0 8px ${meta.color}`,
                                }}
                              />
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )
                })
              )}
            </div>

            {/* Footer hints */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 20px',
                borderTop: '1px solid rgba(255,255,255,0.05)',
                fontSize: '11px',
                color: '#3f3f46',
                fontFamily: 'Inter, sans-serif',
              }}
            >
              <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                <span>
                  <kbd style={kbdStyle}>↑↓</kbd> navigate
                </span>
                <span>
                  <kbd style={kbdStyle}>↵</kbd> run
                </span>
                <span>
                  <kbd style={kbdStyle}>★</kbd> pin
                </span>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'linear-gradient(135deg,rgba(249,115,22,0.1),rgba(139,92,246,0.1))',
                  border: '1px solid rgba(249,115,22,0.15)',
                  borderRadius: '8px',
                  padding: '3px 10px',
                }}
              >
                <span style={{ fontSize: '13px' }}>⚡</span>
                <span style={{ color: '#71717a', fontWeight: 600 }}>FitOS Command</span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

const kbdStyle = {
  background: 'rgba(255,255,255,0.06)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: '4px',
  padding: '1px 5px',
  fontSize: '10px',
  marginRight: '3px',
  fontFamily: 'monospace',
}

// ── HOOK: open/close from anywhere ───────────────────────────────────────────
export function useCommandPalette() {
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    const handle = (e) => {
      // Ctrl+K / Cmd+K
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setIsOpen((o) => !o)
      }
    }
    // Also listen for custom open event (from mobile FAB / search button)
    const handleOpen = () => setIsOpen(true)

    window.addEventListener('keydown', handle)
    window.addEventListener('fitos-open-cmd', handleOpen)
    return () => {
      window.removeEventListener('keydown', handle)
      window.removeEventListener('fitos-open-cmd', handleOpen)
    }
  }, [])

  return { isOpen, open: () => setIsOpen(true), close: () => setIsOpen(false) }
}
