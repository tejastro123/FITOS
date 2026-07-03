/* eslint-disable react/no-array-index-key */
import { useState, useEffect, useRef, useMemo } from 'react'

import toast from 'react-hot-toast'

import { motion } from 'framer-motion'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  AreaChart,
  Area,
} from 'recharts'

import { todayKey } from '../store/useFitStore.js'

import { WORKOUTS } from '../data.js'

import { useExercises, useToggleExercise } from '../hooks/useFitQuery.js'
import { useLongPress } from '../hooks/useLongPress.js'
import { useSwipeGesture } from '../hooks/useSwipeGesture.js'

import { nativeBridge } from '../services/native.js'

import ChartCard from './ChartCard.jsx'
import { useContextMenu, workoutMenuItems } from './ContextMenu.jsx'

const DAYS_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

function RestTimer() {
  const [dur, setDur] = useState(60)
  const [left, setLeft] = useState(60)
  const [running, setRunning] = useState(false)
  const ref = useRef(null)

  const handleTimerAction = () => {
    const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
    if (hapticsEnabled) {
      nativeBridge.triggerHaptic('light')
    }
  }

  const triggerTimerEndHaptic = () => {
    const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
    if (hapticsEnabled) {
      nativeBridge.triggerHaptic('warning')
    }
  }

  useEffect(() => {
    if (running) {
      ref.current = setInterval(() => {
        setLeft((p) => {
          if (p <= 1) {
            clearInterval(ref.current)
            setRunning(false)
            beep()
            triggerTimerEndHaptic()
            return 0
          }
          return p - 1
        })
      }, 1000)
    } else {
      clearInterval(ref.current)
    }
    return () => clearInterval(ref.current)
  }, [running])

  const beep = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.connect(g)
      g.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(880, ctx.currentTime)
      g.gain.setValueAtTime(0.15, ctx.currentTime)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8)
      osc.start()
      osc.stop(ctx.currentTime + 0.8)
    } catch (e) {
      // console.log(e.message)
    }
  }

  const pct = dur > 0 ? (left / dur) * 100 : 0
  const circ = 2 * Math.PI * 40

  return (
    <div className="glass-panel rounded-2xl p-6 border border-zinc-800/50 flex flex-col items-center gap-5">
      <div className="w-full text-left">
        <h3 className="font-bold text-white">⏱️ Rest Timer</h3>
        <p className="text-xs text-zinc-500 mt-0.5">Monitor rest intervals between sets</p>
      </div>
      <div className="relative w-36 h-36 flex items-center justify-center">
        <svg
          className="w-full h-full"
          style={{ transform: 'rotate(-90deg)' }}
          viewBox="0 0 100 100"
        >
          <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(39,39,42,0.8)" strokeWidth="6" />
          <motion.circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke="#f97316"
            strokeWidth="6"
            strokeDasharray={circ}
            initial={{ strokeDashoffset: circ }}
            animate={{ strokeDashoffset: circ * (1 - pct / 100) }}
            transition={{ duration: 0.3, ease: 'linear' }}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className="text-3xl font-black text-white">{left}s</span>
          <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">
            remaining
          </span>
        </div>
      </div>
      <div className="flex gap-2">
        {[30, 45, 60, 90].map((s) => (
          <button
            key={s}
            onClick={() => {
              setDur(s)
              setLeft(s)
              setRunning(false)
              handleTimerAction()
            }}
            className="px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all"
            style={
              dur === s
                ? {
                  background: 'rgba(249,115,22,0.15)',
                  border: '1px solid rgba(249,115,22,0.4)',
                  color: '#f97316',
                }
                : {
                  background: 'rgba(24,24,27,0.6)',
                  border: '1px solid rgba(63,63,70,0.5)',
                  color: '#71717a',
                }
            }
          >
            {s}s
          </button>
        ))}
      </div>
      <div className="flex gap-3 w-full">
        <button
          onClick={() => {
            setRunning(!running)
            handleTimerAction()
          }}
          className="flex-1 py-2.5 rounded-xl text-sm font-bold transition-all"
          style={
            running
              ? {
                background: 'rgba(39,39,42,0.8)',
                border: '1px solid rgba(63,63,70,0.5)',
                color: '#d4d4d8',
              }
              : {
                background: 'linear-gradient(135deg,#f97316,#ec4899)',
                color: '#fff',
                boxShadow: '0 4px 16px rgba(249,115,22,0.25)',
              }
          }
        >
          {running ? '⏸ Pause' : '▶ Start'}
        </button>
        <button
          onClick={() => {
            setRunning(false)
            setLeft(dur)
            handleTimerAction()
          }}
          className="px-4 py-2.5 rounded-xl text-sm font-bold transition-all"
          style={{
            background: 'rgba(24,24,27,0.6)',
            border: '1px solid rgba(63,63,70,0.5)',
            color: '#71717a',
          }}
        >
          ↺
        </button>
      </div>
    </div>
  )
}

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100, damping: 15 } },
}

function ExerciseRow({ ex, idx, k, isDone, onToggle, onShowMenu }) {
  const longPress = useLongPress(() => {
    nativeBridge.triggerHaptic('warning')
    onShowMenu(window.innerWidth / 2, window.innerHeight / 2, ex, idx)
  })
  const swipe = useSwipeGesture({
    onSwipeRight: () => onToggle(k, idx, isDone),
    onSwipeLeft: () => onShowMenu(window.innerWidth / 2, window.innerHeight / 2, ex, idx),
  })

  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      whileHover={{ scale: 1.01 }}
      style={{ position: 'relative', touchAction: 'pan-y' }}
      {...swipe}
    >
      <div
        onClick={() => onToggle(k, idx, isDone)}
        onContextMenu={(e) => {
          e.preventDefault()
          onShowMenu(e.clientX, e.clientY, ex, idx)
        }}
        {...longPress}
        className="glass-panel rounded-2xl p-4 cursor-pointer select-none transition-all"
        style={{
          border: `1px solid ${isDone ? 'rgba(16,185,129,0.3)' : 'rgba(63,63,70,0.4)'}`,
          opacity: isDone ? 0.65 : 1,
        }}
      >
        <div className="flex items-center gap-4">
          <motion.div
            className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm flex-shrink-0"
            style={
              isDone
                ? {
                  background: 'rgba(16,185,129,0.15)',
                  color: '#10b981',
                  border: '1px solid rgba(16,185,129,0.3)',
                }
                : {
                  background: 'rgba(249,115,22,0.1)',
                  color: '#f97316',
                  border: '1px solid rgba(249,115,22,0.2)',
                }
            }
            animate={{ scale: isDone ? [1, 1.2, 1] : 1 }}
            transition={{ duration: 0.3 }}
          >
            {isDone ? '✓' : idx + 1}
          </motion.div>
          <div className="flex-1">
            <h4
              className={`text-sm font-bold ${isDone ? 'line-through text-zinc-500' : 'text-zinc-200'}`}
            >
              {ex.name}
            </h4>
            <div className="flex items-center gap-3 mt-0.5">
              <span className="text-xs font-bold" style={{ color: '#f97316' }}>
                {ex.sets}
              </span>
              {ex.rest !== '—' && <span className="text-xs text-zinc-500">Rest: {ex.rest}</span>}
            </div>
            {ex.note && <p className="text-[11px] text-zinc-500 mt-1">💡 {ex.note}</p>}
          </div>
          <span
            className="text-[9px] text-zinc-700 hidden md:block"
            title="Right-click for options"
          >
            ⋮
          </span>
        </div>
      </div>
    </motion.div>
  )
}

export default function Workout() {
  const { data: exercises = {} } = useExercises()
  const { mutate: toggleExercise } = useToggleExercise()
  const { show: showMenu } = useContextMenu()

  const [activeDay, setActiveDay] = useState(
    DAYS_ORDER[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1]
  )
  const workout = WORKOUTS[activeDay]

  const done = workout.exercises.filter(
    (_, i) => exercises[`${todayKey()}-${activeDay}-${i}`]
  ).length
  const total = workout.exercises.length
  const pct = total > 0 ? Math.round((done / total) * 100) : 0

  const handleToggleExercise = (k, idx, isDone) => {
    toggleExercise(k)
    const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
    if (hapticsEnabled) {
      if (!isDone) {
        if (done + 1 === total) {
          nativeBridge.triggerHaptic('success')
          toast.success(
            `🎉 Workout Finished! Incredible job on completing today's ${workout.type} session!`,
            {
              style: {
                background: '#18181b',
                color: '#fff',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                fontSize: '12px',
                fontWeight: 'bold',
                borderRadius: '12px',
              },
            }
          )
        } else {
          nativeBridge.triggerHaptic('light')
        }
      } else {
        nativeBridge.triggerHaptic('selection')
      }
    }
  }

  // 1. Weekly Completion rate (Monday - Sunday) for current week
  const weeklyCompletion = useMemo(() => {
    const today = new Date()
    const dayOfWeek = today.getDay() // 0 = Sun, 1 = Mon...
    const mondayDiff = today.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1)

    return DAYS_ORDER.map((d, index) => {
      const w = WORKOUTS[d]
      const targetDate = new Date(today)
      targetDate.setDate(mondayDiff + index)
      const dateStr = targetDate.toISOString().slice(0, 10)

      const tCount = w.exercises.length
      let cCount = 0
      w.exercises.forEach((_, i) => {
        if (exercises[`${dateStr}-${d}-${i}`]) cCount++
      })

      return {
        name: d.slice(0, 3),
        Completed: cCount,
        Total: tCount,
        Percent: tCount > 0 ? Math.round((cCount / tCount) * 100) : 0,
      }
    })
  }, [exercises])

  // 2. Muscle Focus radar breakdown
  const muscleFocusData = useMemo(() => {
    const focusCounts = {
      Push: 0,
      Pull: 0,
      Legs: 0,
      Cardio: 0,
      Core: 0,
    }

    Object.keys(exercises).forEach((key) => {
      if (!exercises[key]) return
      const parts = key.split('-')
      if (parts.length < 5) return
      const day = parts[3]
      const idx = parseInt(parts[4])

      const w = WORKOUTS[day]
      if (!w || !w.exercises[idx]) return

      const exName = w.exercises[idx].name.toLowerCase()
      if (day === 'Monday') {
        if (exName.includes('plank')) focusCounts.Core++
        else focusCounts.Push++
      } else if (day === 'Tuesday') {
        if (exName.includes('crunch') || exName.includes('raise')) focusCounts.Core++
        else focusCounts.Legs++
      } else if (day === 'Wednesday') {
        if (
          exName.includes('walk') ||
          exName.includes('jack') ||
          exName.includes('knee') ||
          exName.includes('climber')
        )
          focusCounts.Cardio++
        else focusCounts.Core++
      } else if (day === 'Thursday') {
        focusCounts.Pull++
      } else if (day === 'Friday') {
        if (exName.includes('plank') || exName.includes('crunch')) focusCounts.Core++
        else focusCounts.Cardio++
      } else if (day === 'Saturday') {
        focusCounts.Push++
      } else {
        focusCounts.Cardio++
      }
    })

    return [
      { subject: 'Push (Chest)', A: focusCounts.Push },
      { subject: 'Pull (Back)', A: focusCounts.Pull },
      { subject: 'Legs (Lower)', A: focusCounts.Legs },
      { subject: 'Cardio', A: focusCounts.Cardio },
      { subject: 'Core (Abs)', A: focusCounts.Core },
    ]
  }, [exercises])

  // 3. Weekly Volume Trend (estimated minutes based on completions)
  const durationTrendData = useMemo(() => {
    const data = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const dateStr = d.toISOString().slice(0, 10)
      const dayName = DAYS_ORDER[d.getDay() === 0 ? 6 : d.getDay() - 1]
      const w = WORKOUTS[dayName]

      let cCount = 0
      if (w) {
        w.exercises.forEach((_, idx) => {
          if (exercises[`${dateStr}-${dayName}-${idx}`]) cCount++
        })
      }
      const durationMin = cCount * 8
      data.push({
        name: d.toLocaleDateString('en', { weekday: 'short' }),
        Minutes: durationMin,
      })
    }
    return data
  }, [exercises])

  return (
    <div className="space-y-6">
      <motion.div
        className="grid grid-cols-1 lg:grid-cols-3 gap-6"
        variants={containerVariants}
        initial="hidden"
        animate="show"
      >
        <motion.div className="lg:col-span-2 space-y-5" variants={itemVariants}>
          {/* Day selector */}
          <div
            className="flex gap-1.5 flex-wrap bg-zinc-900/60 p-2 rounded-2xl"
            style={{ border: '1px solid rgba(255,255,255,0.05)' }}
          >
            {DAYS_ORDER.map((d) => (
              <button
                key={d}
                onClick={() => setActiveDay(d)}
                className="flex-1 min-w-[56px] px-3 py-2 rounded-xl text-xs font-bold transition-all"
                style={
                  activeDay === d
                    ? {
                      background: 'rgba(24,24,27,0.9)',
                      color: '#fff',
                      border: '1px solid rgba(249,115,22,0.3)',
                    }
                    : { color: '#71717a' }
                }
              >
                {d.slice(0, 3)}
              </button>
            ))}
          </div>

          {/* Workout header */}
          <div className={`rounded-2xl overflow-hidden bg-gradient-to-r ${workout.color}`}>
            <div className="p-5 text-white">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-widest bg-black/20 px-2.5 py-1 rounded-full">
                    {activeDay}
                  </span>
                  <h2
                    className="text-2xl font-black mt-2"
                    style={{ fontFamily: "'Space Grotesk',sans-serif" }}
                  >
                    {workout.emoji} {workout.type}
                  </h2>
                  <p className="text-sm opacity-80">{workout.subtitle}</p>
                </div>
                <div className="flex flex-col items-end gap-2.5">
                  <button
                    onClick={() => window.dispatchEvent(new CustomEvent('fitos-open-share'))}
                    className="px-2.5 py-1.5 bg-black/35 hover:bg-black/50 text-white text-[10px] font-bold rounded-lg border border-white/10 transition-all flex items-center gap-1"
                  >
                    📤 Share Workout
                  </button>
                  <div className="text-right">
                    <div className="text-2xl font-black">
                      {done}/{total}
                    </div>
                    <div className="text-[9px] opacity-70 font-semibold uppercase tracking-wider">
                      exercises done
                    </div>
                  </div>
                </div>
              </div>
              <div
                className="mt-4 h-1.5 rounded-full overflow-hidden"
                style={{ background: 'rgba(0,0,0,0.25)' }}
              >
                <motion.div
                  className="h-full rounded-full bg-white"
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                />
              </div>
            </div>
          </div>

          {/* Exercise list */}
          <div className="space-y-2">
            {workout.exercises.map((ex, idx) => {
              const k = `${todayKey()}-${activeDay}-${idx}`
              const isDone = !!exercises[k]
              return (
                <ExerciseRow
                  key={idx}
                  ex={ex}
                  idx={idx}
                  k={k}
                  isDone={isDone}
                  onToggle={handleToggleExercise}
                  onShowMenu={(x, y, _exercise, _i) =>
                    showMenu(
                      x,
                      y,
                      workoutMenuItems({
                        onRepeat: () => {
                          handleToggleExercise(k, idx, true)
                        },
                        onEdit: () =>
                          toast('✏️ Edit exercises coming soon', {
                            style: {
                              background: '#18181b',
                              color: '#fff',
                              borderRadius: '12px',
                              fontSize: '12px',
                              border: '1px solid rgba(255,255,255,0.08)',
                            },
                          }),
                        onRename: () =>
                          toast('🏷️ Rename coming soon', {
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
                        onFavorite: () =>
                          toast('⭐ Saved to favorites', {
                            style: {
                              background: '#18181b',
                              color: '#fff',
                              borderRadius: '12px',
                              fontSize: '12px',
                              border: '1px solid rgba(255,255,255,0.08)',
                            },
                          }),
                        onExport: () => window.dispatchEvent(new CustomEvent('fitos-open-share')),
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
                      })
                    )
                  }
                />
              )
            })}
          </div>
        </motion.div>

        <motion.div className="space-y-5" variants={itemVariants}>
          <RestTimer />
          {/* Weekly overview */}
          <div
            className="glass-panel rounded-2xl p-5"
            style={{ border: '1px solid rgba(255,255,255,0.05)' }}
          >
            <h3 className="font-bold text-white mb-4">📅 Week Plan</h3>
            {DAYS_ORDER.map((d) => {
              const w = WORKOUTS[d]
              const dayDone = w.exercises.filter(
                (_, i) => exercises[`${todayKey()}-${d}-${i}`]
              ).length
              return (
                <div
                  key={d}
                  onClick={() => setActiveDay(d)}
                  className="flex items-center gap-3 py-2 cursor-pointer hover:opacity-80 transition-opacity"
                >
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ background: d === activeDay ? '#f97316' : 'rgba(63,63,70,0.8)' }}
                  />
                  <span className="text-xs font-semibold text-zinc-400 w-8">{d.slice(0, 3)}</span>
                  <span className="text-xs text-zinc-300 flex-1">
                    {w.emoji} {w.type}
                  </span>
                  <span className="text-[10px] font-bold text-zinc-500">
                    {dayDone}/{w.exercises.length}
                  </span>
                </div>
              )
            })}
          </div>
        </motion.div>
      </motion.div>

      {/* Workout Analytics and Intelligence Section */}
      <div className="space-y-6">
        <h3
          className="text-lg font-black text-white"
          style={{ fontFamily: "'Space Grotesk',sans-serif" }}
        >
          🔮 Workout Intelligence & Training Load
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* 1. Weekly Volume Trend (Area) */}
          <ChartCard
            title="⏱️ Active Training Volume"
            subtitle="Estimated workout duration (mins) based on completed sets"
            height={220}
          >
            <AreaChart data={durationTrendData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="colorWorkoutMin" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f97316" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(63,63,70,0.15)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
              <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
              <Tooltip formatter={(value) => `${value} mins`} />
              <Area
                type="monotone"
                dataKey="Minutes"
                stroke="#f97316"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorWorkoutMin)"
              />
            </AreaChart>
          </ChartCard>

          {/* 2. Completion Rates by Weekday (Bar) */}
          <ChartCard
            title="📈 Weekday Completion Rate"
            subtitle="Completion % of exercises per scheduled routine"
            height={220}
          >
            <BarChart data={weeklyCompletion} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <CartesianGrid stroke="rgba(63,63,70,0.15)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
              <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
              <Tooltip formatter={(value) => `${value}%`} />
              <Bar dataKey="Percent" fill="#ec4899" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartCard>

          {/* 3. Muscle Focus Breakdown (Radar) */}
          <ChartCard
            title="🎯 Muscle Focus Breakdown"
            subtitle="Distribution of completed movements across muscle classes"
            height={220}
          >
            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={muscleFocusData}>
              <PolarGrid stroke="rgba(63,63,70,0.2)" />
              <PolarAngleAxis dataKey="subject" stroke="#a1a1aa" fontSize={8} />
              <PolarRadiusAxis angle={30} domain={[0, 'auto']} stroke="#52525b" fontSize={8} />
              <Radar
                name="Movements"
                dataKey="A"
                stroke="#f97316"
                fill="#f97316"
                fillOpacity={0.25}
              />
              <Tooltip />
            </RadarChart>
          </ChartCard>
        </div>
      </div>
    </div>
  )
}
