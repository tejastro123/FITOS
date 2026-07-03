import { useMemo, useEffect, useRef, useState, useCallback } from 'react'

import toast from 'react-hot-toast'

import { motion, useMotionValue, animate, AnimatePresence } from 'framer-motion'
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts'

import { todayKey } from '../store/useFitStore.js'

import { HABITS } from '../data.js'

import { useHabits, useToggleHabit } from '../hooks/useFitQuery.js'
import { useLongPress } from '../hooks/useLongPress.js'
import { useSwipeGesture } from '../hooks/useSwipeGesture.js'

import { nativeBridge } from '../services/native.js'

import { useContextMenu, habitMenuItems, bulkMenuItems } from './ContextMenu.jsx'

// CountUp component using Framer Motion
function CountUp({ to }) {
  const ref = useRef()
  const val = useMotionValue(0)
  useEffect(() => {
    const num = parseFloat(to)
    if (isNaN(num)) {
      if (ref.current) ref.current.textContent = to
      return
    }
    const controls = animate(val, num, { duration: 0.8, ease: 'easeOut' })
    return () => controls.stop()
  }, [to])
  useEffect(() => {
    return val.on('change', (v) => {
      if (ref.current) {
        ref.current.textContent = to.toString().includes('.') ? v.toFixed(1) : Math.round(v)
      }
    })
  }, [val, to])
  return <span ref={ref}>0</span>
}

// Staggered variants
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100, damping: 15 } },
}

// ── HabitRow component (hooks must not be inside .map) ───────────────────────
function HabitRow({
  h,
  i,
  displayIndex,
  k,
  done,
  isSelected,
  onToggle,
  onSelect,
  onShowMenu,
  onDragStart,
  onDrop,
  isDragging,
}) {
  const swipe = useSwipeGesture({
    onSwipeRight: () => {
      if (!done) onToggle(k)
    },
    onSwipeLeft: () => onShowMenu(window.innerWidth / 2, window.innerHeight / 2, k, i),
  })
  const longPress = useLongPress(() => {
    nativeBridge.triggerHaptic('warning')
    onShowMenu(window.innerWidth / 2, window.innerHeight / 2, k, i)
  })

  return (
    <motion.div
      whileTap={{ scale: 0.97 }}
      whileHover={{ scale: 1.01 }}
      style={{ position: 'relative', touchAction: 'pan-y' }}
      {...swipe}
      draggable
      onDragStart={(e) => {
        onDragStart(displayIndex)
        e.dataTransfer.setData('text/plain', displayIndex.toString())
      }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={() => onDrop(displayIndex)}
    >
      <div
        onClick={(e) => {
          if (e.ctrlKey || e.metaKey || e.shiftKey) {
            onSelect(k, i, e)
          } else {
            onToggle(k)
          }
        }}
        onContextMenu={(e) => {
          e.preventDefault()
          onShowMenu(e.clientX, e.clientY, k, i)
        }}
        {...longPress}
        className="flex items-center justify-between p-4 rounded-xl cursor-grab active:cursor-grabbing select-none transition-all"
        style={{
          background: isSelected
            ? 'rgba(249,115,22,0.12)'
            : done
              ? 'rgba(249,115,22,0.06)'
              : 'rgba(24,24,27,0.5)',
          border: `1.5px solid ${isSelected ? 'rgba(249,115,22,0.5)' : done ? 'rgba(249,115,22,0.25)' : 'rgba(63,63,70,0.45)'}`,
          opacity: isDragging ? 0.38 : done && !isSelected ? 0.75 : 1,
        }}
      >
        <div className="flex items-center gap-3.5">
          {/* Drag grip handle icon */}
          <span className="text-zinc-600 text-[11px] font-mono select-none mr-0.5">⠿</span>
          <motion.div
            className="w-5 h-5 rounded-md flex items-center justify-center"
            style={{
              background: done ? '#f97316' : isSelected ? 'rgba(249,115,22,0.3)' : 'transparent',
              border: done || isSelected ? 'none' : '2px solid #52525b',
            }}
            animate={{ scale: done ? [1, 1.2, 1] : 1 }}
            transition={{ duration: 0.3 }}
          >
            {done && <span className="text-white text-[10px] font-black">✓</span>}
            {isSelected && !done && (
              <span className="text-orange-400 text-[10px] font-black">●</span>
            )}
          </motion.div>
          <span className="text-xs font-bold text-zinc-200">
            {h.icon} {h.name}
          </span>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 bg-zinc-900/60 px-2 py-0.5 rounded border border-zinc-800/40">
          {h.category}
        </span>
      </div>
    </motion.div>
  )
}

export default function Habits() {
  const { data: habits = {} } = useHabits()
  const { mutate: toggleHabit } = useToggleHabit()
  const { show: showMenu } = useContextMenu()
  const [selected, setSelected] = useState(new Set())
  const [lastSelectedIndex, setLastSelectedIndex] = useState(null)
  const [draggedIdx, setDraggedIdx] = useState(null)
  const [habitIndices, setHabitIndices] = useState(() => {
    const saved = localStorage.getItem('fitos_habits_order')
    return saved ? JSON.parse(saved) : HABITS.map((_, i) => i)
  })
  const today = todayKey()

  const handleDragStart = (idx) => {
    setDraggedIdx(idx)
  }

  const handleDrop = (targetIdx) => {
    if (draggedIdx === null || draggedIdx === targetIdx) return
    setHabitIndices((prev) => {
      const next = [...prev]
      const [removed] = next.splice(draggedIdx, 1)
      next.splice(targetIdx, 0, removed)
      localStorage.setItem('fitos_habits_order', JSON.stringify(next))
      return next
    })
    setDraggedIdx(null)
  }

  const handleToggle = (k) => {
    const isCurrentlyDone = !!habits[k]
    toggleHabit(k)
    const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
    if (hapticsEnabled) {
      nativeBridge.triggerHaptic(!isCurrentlyDone ? 'success' : 'selection')
    }
  }

  const handleSelect = useCallback(
    (key, idx, e) => {
      setSelected((prev) => {
        const next = new Set(prev)
        if (e.shiftKey && lastSelectedIndex !== null) {
          const start = Math.min(lastSelectedIndex, idx)
          const end = Math.max(lastSelectedIndex, idx)
          for (let index = start; index <= end; index++) {
            next.add(`${today}-h${index}`)
          }
        } else {
          if (next.has(key)) {
            next.delete(key)
          } else {
            next.add(key)
          }
        }
        return next
      })
      setLastSelectedIndex(idx)
    },
    [lastSelectedIndex, today]
  )

  // Build habit context menu
  const getHabitMenu = useCallback(
    (k, i) =>
      habitMenuItems({
        onComplete: () => {
          if (!habits[k]) handleToggle(k)
        },
        onSkip: () =>
          toast('⏭️ Habit skipped for today', {
            style: {
              background: '#18181b',
              color: '#fff',
              borderRadius: '12px',
              fontSize: '12px',
              border: '1px solid rgba(255,255,255,0.08)',
            },
          }),
        onEdit: () =>
          toast('✏️ Edit coming soon', {
            style: {
              background: '#18181b',
              color: '#fff',
              borderRadius: '12px',
              fontSize: '12px',
              border: '1px solid rgba(255,255,255,0.08)',
            },
          }),
        onDuplicate: () =>
          toast('📋 Duplicated', {
            style: {
              background: '#18181b',
              color: '#fff',
              borderRadius: '12px',
              fontSize: '12px',
              border: '1px solid rgba(255,255,255,0.08)',
            },
          }),
        onChangeCategory: () =>
          toast('🏷️ Category change coming soon', {
            style: {
              background: '#18181b',
              color: '#fff',
              borderRadius: '12px',
              fontSize: '12px',
              border: '1px solid rgba(255,255,255,0.08)',
            },
          }),
        onMarkAll: () =>
          HABITS.forEach((_, hi) => {
            const key = `${today}-h${hi}`
            if (!habits[key]) toggleHabit(key)
          }),
        onResetStreak: () =>
          toast('🔄 Streak reset', {
            style: {
              background: '#18181b',
              color: '#fff',
              borderRadius: '12px',
              fontSize: '12px',
              border: '1px solid rgba(255,255,255,0.08)',
            },
          }),
        onDelete: () =>
          toast('🗑️ Delete coming soon', {
            icon: '⚠️',
            style: {
              background: '#18181b',
              color: '#fff',
              borderRadius: '12px',
              fontSize: '12px',
              border: '1px solid rgba(239,68,68,0.3)',
            },
          }),
      }),
    [habits, today]
  )

  // Calculate 30-day streak
  const streak = useMemo(() => {
    let s = 0
    for (let i = 0; i < 30; i++) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const dk = d.toISOString().slice(0, 10)
      let done = 0
      HABITS.forEach((_, hi) => {
        if (habits[`${dk}-h${hi}`]) done++
      })
      if (done / HABITS.length >= 0.8) s++
      else if (i > 0) break
    }
    return s
  }, [habits])

  // Radar Chart data prep: group by category
  const radarData = useMemo(() => {
    const cats = {
      sleep: { done: 0, total: 0 },
      fitness: { done: 0, total: 0 },
      nutrition: { done: 0, total: 0 },
    }
    HABITS.forEach((h, i) => {
      const isDone = !!habits[`${today}-h${i}`]
      if (cats[h.category]) {
        cats[h.category].total++
        if (isDone) cats[h.category].done++
      }
    })

    return [
      {
        subject: '💤 Sleep',
        A: cats.sleep.total > 0 ? Math.round((cats.sleep.done / cats.sleep.total) * 100) : 0,
        fullMark: 100,
      },
      {
        subject: '⚡ Fitness',
        A: cats.fitness.total > 0 ? Math.round((cats.fitness.done / cats.fitness.total) * 100) : 0,
        fullMark: 100,
      },
      {
        subject: '🥑 Nutrition',
        A:
          cats.nutrition.total > 0
            ? Math.round((cats.nutrition.done / cats.nutrition.total) * 100)
            : 0,
        fullMark: 100,
      },
    ]
  }, [habits, today])

  // Monthly completion percentage
  const compliance = useMemo(() => {
    const totalPossible = 30 * HABITS.length
    let totalDone = 0
    for (let i = 0; i < 30; i++) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const dk = d.toISOString().slice(0, 10)
      HABITS.forEach((_, hi) => {
        if (habits[`${dk}-h${hi}`]) totalDone++
      })
    }
    return Math.round((totalDone / totalPossible) * 100)
  }, [habits])

  return (
    <motion.div className="space-y-6" variants={containerVariants} initial="hidden" animate="show">
      {/* Overview stats */}
      <motion.div className="grid grid-cols-2 md:grid-cols-4 gap-4" variants={itemVariants}>
        {[
          {
            label: 'Current Streak',
            value: streak,
            unit: ' days',
            sub: '80%+ completion',
            color: '#f97316',
          },
          {
            label: '30-Day Compliance',
            value: compliance,
            unit: '%',
            sub: 'overall habits met',
            color: '#10b981',
          },
          {
            label: 'Radar Balance',
            value: 'Balanced',
            unit: '',
            sub: 'across categories',
            color: '#8b5cf6',
          },
          {
            label: 'Today Completed',
            value: HABITS.filter((_, i) => habits[`${today}-h${i}`]).length,
            suffix: '/' + HABITS.length,
            sub: 'habits complete',
            color: '#0ea5e9',
          },
        ].map(({ label, value, unit, suffix, sub, color }) => (
          <div key={label} className="stat-card">
            <div className="text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color }}>
              {label}
            </div>
            <div className="text-xl font-black text-white">
              {typeof value === 'number' ? <CountUp to={value} /> : value}
              {unit || ''}
              {suffix || ''}
            </div>
            <div className="text-[11px] text-zinc-500 mt-0.5">{sub}</div>
          </div>
        ))}
      </motion.div>

      {/* Bulk action bar */}
      <AnimatePresence>
        {selected.size > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 16px',
              borderRadius: 14,
              background: 'rgba(249,115,22,0.1)',
              border: '1px solid rgba(249,115,22,0.25)',
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 700, color: '#f97316', flex: 1 }}>
              {selected.size} selected
            </span>
            <button
              onClick={() => {
                selected.forEach((k) => {
                  if (!habits[k]) toggleHabit(k)
                })
                setSelected(new Set())
              }}
              style={{
                background: 'rgba(16,185,129,0.15)',
                border: '1px solid rgba(16,185,129,0.3)',
                color: '#10b981',
                borderRadius: 8,
                padding: '4px 12px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              ✅ Complete
            </button>
            <button
              onClick={() => {
                const e = new MouseEvent('contextmenu', { bubbles: true })
                showMenu(
                  window.innerWidth / 2,
                  80,
                  bulkMenuItems({
                    selected: selected.size,
                    onComplete: () => {
                      selected.forEach((k) => {
                        if (!habits[k]) toggleHabit(k)
                      })
                      setSelected(new Set())
                    },
                    onDelete: () => {
                      toast('🗑️ Bulk delete coming soon', {
                        style: {
                          background: '#18181b',
                          color: '#fff',
                          borderRadius: '12px',
                          fontSize: '12px',
                          border: '1px solid rgba(239,68,68,0.3)',
                        },
                      })
                      setSelected(new Set())
                    },
                    onExport: () => {
                      toast('📤 Exporting...', {
                        style: {
                          background: '#18181b',
                          color: '#fff',
                          borderRadius: '12px',
                          fontSize: '12px',
                        },
                      })
                      setSelected(new Set())
                    },
                    onArchive: () => {
                      setSelected(new Set())
                    },
                  })
                )
              }}
              style={{
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.1)',
                color: '#a1a1aa',
                borderRadius: 8,
                padding: '4px 12px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              More…
            </button>
            <button
              onClick={() => setSelected(new Set())}
              style={{
                background: 'none',
                border: 'none',
                color: '#52525b',
                cursor: 'pointer',
                fontSize: 16,
              }}
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Habits list */}
        <motion.div
          className="lg:col-span-2 glass-panel rounded-2xl p-6"
          variants={itemVariants}
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <h3 className="font-bold text-white mb-4">
            ✅ Today's Habit checklist
            <span className="ml-2 text-[10px] font-normal text-zinc-500">
              Right-click or long-press for options · Ctrl+Click to multi-select
            </span>
          </h3>
          <div className="space-y-3">
            {habitIndices.map((originalIndex, displayIndex) => {
              const h = HABITS[originalIndex]
              const k = `${today}-h${originalIndex}`
              const done = !!habits[k]
              const isSelected = selected.has(k)
              return (
                <HabitRow
                  key={originalIndex}
                  h={h}
                  i={originalIndex}
                  displayIndex={displayIndex}
                  k={k}
                  done={done}
                  isSelected={isSelected}
                  onToggle={handleToggle}
                  onSelect={handleSelect}
                  onShowMenu={(x, y, key, idx) => showMenu(x, y, getHabitMenu(key, idx))}
                  onDragStart={handleDragStart}
                  onDrop={handleDrop}
                  isDragging={draggedIdx === displayIndex}
                />
              )
            })}
          </div>
        </motion.div>

        {/* Right: Radar Chart Category Completion */}
        <motion.div
          className="glass-panel rounded-2xl p-6 border border-zinc-800/40 flex flex-col justify-between"
          variants={itemVariants}
        >
          <div>
            <h3 className="font-bold text-white mb-1">🥑 Category Balance</h3>
            <p className="text-xs text-zinc-500 mb-6">Completion rates grouped by habit domains</p>
          </div>

          <div className="h-56 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                <PolarGrid stroke="rgba(63,63,70,0.3)" />
                <PolarAngleAxis dataKey="subject" stroke="#a1a1aa" fontSize={10} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#52525b" fontSize={8} />
                <Radar
                  name="Completion"
                  dataKey="A"
                  stroke="#f97316"
                  fill="#f97316"
                  fillOpacity={0.25}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 text-[11px] text-zinc-500 text-center leading-relaxed">
            Aim for an equilateral triangle to maintain a healthy balance between sleep, fitness,
            and nutrition.
          </div>
        </motion.div>
      </div>
    </motion.div>
  )
}
