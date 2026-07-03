import { useMemo, useEffect, useRef, useState } from 'react'

import toast from 'react-hot-toast'

import { motion, useMotionValue, animate } from 'framer-motion'

import { todayKey } from '../store/useFitStore.js'

import { HABITS, WORKOUTS, DIET_PLAN, SCHEDULE, DAYS, DAY_MAPPING } from '../data.js'

import {
  useProfile,
  useHabits,
  useWater,
  useMeals,
  useWeights,
  useToggleHabit,
  useAddWater,
  useSteps,
} from '../hooks/useFitQuery.js'

const getDayName = () => {
  const d = new Date().getDay()
  return DAYS[d === 0 ? 6 : d - 1]
}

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
        // If it's a decimal, round to 1 decimal place, else round to integer
        ref.current.textContent = to.toString().includes('.') ? v.toFixed(1) : Math.round(v)
      }
    })
  }, [val, to])
  return <span ref={ref}>0</span>
}

function RingProgress({ pct, size = 88, stroke = 7, color = '#f97316' }) {
  const r = (size - stroke * 2) / 2
  const circ = 2 * Math.PI * r
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="rgba(39,39,42,0.7)"
        strokeWidth={stroke}
      />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeDasharray={circ}
        initial={{ strokeDashoffset: circ }}
        animate={{ strokeDashoffset: circ * (1 - Math.min(100, pct) / 100) }}
        transition={{ duration: 1, ease: 'easeOut' }}
        strokeLinecap="round"
      />
    </svg>
  )
}

function ScheduleAdvisor() {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(t)
  }, [])
  const mins = now.getHours() * 60 + now.getMinutes()
  let ai = SCHEDULE.length - 1
  for (let i = 0; i < SCHEDULE.length; i++) {
    const next = i < SCHEDULE.length - 1 ? SCHEDULE[i + 1].hour * 60 + SCHEDULE[i + 1].min : 24 * 60
    if (mins >= SCHEDULE[i].hour * 60 + SCHEDULE[i].min && mins < next) {
      ai = i
      break
    }
  }
  const cur = SCHEDULE[ai],
    nxt = SCHEDULE[(ai + 1) % SCHEDULE.length]
  return (
    <div className="space-y-3">
      <div>
        <div className="flex items-center gap-1.5 text-[10px] font-bold text-orange-400 uppercase tracking-widest mb-2">
          <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-ping-slow inline-block" />
          Active Now
        </div>
        <div className="flex items-center gap-3">
          <span className="text-2xl">{cur.icon}</span>
          <div>
            <div className="text-sm font-bold text-white">{cur.activity}</div>
            <div className="text-[11px] text-zinc-500 mt-0.5">{cur.time}</div>
          </div>
        </div>
      </div>
      <div className="border-t border-zinc-800/50 pt-3 opacity-60">
        <div className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest mb-1">
          Up Next
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xl">{nxt.icon}</span>
          <div>
            <div className="text-xs font-semibold text-zinc-400">{nxt.activity}</div>
            <div className="text-[10px] text-zinc-500">{nxt.time}</div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Staggered variants
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100, damping: 15 } },
}

export default function Dashboard({ setTab }) {
  const { data: profile } = useProfile()
  const { data: habits = {} } = useHabits()
  const { data: water = {} } = useWater()
  const { data: meals = {} } = useMeals()
  const { data: weights = {} } = useWeights()
  const { data: stepsData = {} } = useSteps()

  const { mutate: toggleHabit } = useToggleHabit()
  const { mutate: addWater } = useAddWater()

  const dayName = getDayName()
  const fullDay = DAY_MAPPING[dayName]
  const today = todayKey()
  const todayWorkout = WORKOUTS[fullDay]
  const todayDiet = DIET_PLAN[fullDay]

  const todayWater = water[today] || 0
  const todaySteps = stepsData[today] || 0

  const lastWeight = useMemo(() => {
    const vals = Object.values(weights).filter(Boolean)
    return vals.length ? +vals[vals.length - 1] : +(profile?.startWeight || 100)
  }, [weights, profile])

  const { doneCount, habitPct } = useMemo(() => {
    let done = 0
    HABITS.forEach((_, i) => {
      if (habits[`${today}-h${i}`]) done++
    })
    return { doneCount: done, habitPct: Math.round((done / HABITS.length) * 100) }
  }, [habits, today])

  const waterPct = Math.min(100, Math.round((todayWater / 3500) * 100))
  const stepsPct = Math.min(100, Math.round((todaySteps / +(profile?.stepGoal || 10000)) * 100))

  const streak = useMemo(() => {
    let s = 0
    for (let i = 0; i < 90; i++) {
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

  const { calGoal, calsConsumed, calsLeft } = useMemo(() => {
    const goal = Math.round(
      (10 * lastWeight +
        6.25 * (profile?.heightCm || 180) -
        5 * (profile?.age || 20) +
        (profile?.gender === 'male' ? 5 : -161)) *
        1.375 *
        0.85
    )
    const consumed = ['breakfast', 'lunch', 'snack', 'dinner']
      .filter((m) => meals[`${today}-${m}`])
      .reduce((s, m) => s + (todayDiet[m]?.calories || 0), 0)
    return { calGoal: goal, calsConsumed: consumed, calsLeft: Math.max(0, goal - consumed) }
  }, [lastWeight, profile, meals, today, todayDiet])

  const lost = Math.max(0, +(profile?.startWeight || 100) - lastWeight).toFixed(1)
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening'

  // Confetti Goal triggers
  const confettiFiredRef = useRef({ habits: false, water: false, steps: false })

  useEffect(() => {
    if (habitPct >= 100 && !confettiFiredRef.current.habits) {
      confettiFiredRef.current.habits = true
      import('../services/confetti.js').then(({ launchConfetti }) => launchConfetti())
      toast('🏆 Goal unlocked: 100% Habits Complete!', {
        icon: '✨',
        style: {
          background: '#18181b',
          color: '#fff',
          border: '1px solid rgba(16,185,129,0.3)',
          borderRadius: '12px',
        },
      })
    }
    if (waterPct >= 100 && !confettiFiredRef.current.water) {
      confettiFiredRef.current.water = true
      import('../services/confetti.js').then(({ launchConfetti }) => launchConfetti())
      toast('💧 Hydration Goal Complete! Superb!', {
        icon: '✨',
        style: {
          background: '#18181b',
          color: '#fff',
          border: '1px solid rgba(14,165,233,0.3)',
          borderRadius: '12px',
        },
      })
    }
    if (stepsPct >= 100 && !confettiFiredRef.current.steps) {
      confettiFiredRef.current.steps = true
      import('../services/confetti.js').then(({ launchConfetti }) => launchConfetti())
      toast('👟 Steps Goal Reached! Keep moving!', {
        icon: '✨',
        style: {
          background: '#18181b',
          color: '#fff',
          border: '1px solid rgba(16,185,129,0.3)',
          borderRadius: '12px',
        },
      })
    }

    if (habitPct < 100) confettiFiredRef.current.habits = false
    if (waterPct < 100) confettiFiredRef.current.water = false
    if (stepsPct < 100) confettiFiredRef.current.steps = false
  }, [habitPct, waterPct, stepsPct])

  return (
    <motion.div
      className="space-y-dashboard"
      variants={containerVariants}
      initial="hidden"
      animate="show"
    >
      {/* Welcome banner */}
      <motion.div
        className="rounded-2xl p-6 relative overflow-hidden"
        variants={itemVariants}
        style={{
          background: 'linear-gradient(135deg,rgba(249,115,22,0.12),rgba(236,72,153,0.08))',
          border: '1px solid rgba(249,115,22,0.18)',
        }}
      >
        <div className="absolute right-6 top-4 text-7xl opacity-[0.06] select-none">⚡</div>
        <div className="text-[11px] text-orange-400 font-bold uppercase tracking-widest">
          {greeting}
        </div>
        <h2
          className="text-2xl font-black text-white mt-1"
          style={{ fontFamily: "'Space Grotesk',sans-serif" }}
        >
          {profile?.name || 'Tejas'} 👋
        </h2>
        <p className="text-zinc-500 text-sm mt-1">
          {fullDay}'s mission is ready. Stay consistent — results follow discipline.
        </p>
        <div className="mt-4 flex items-center gap-3 flex-wrap">
          <div
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold"
            style={{
              background: 'rgba(249,115,22,0.12)',
              border: '1px solid rgba(249,115,22,0.25)',
              color: '#f97316',
            }}
          >
            🔥 <CountUp to={streak} /> day streak
          </div>
          <div
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold"
            style={{
              background: 'rgba(16,185,129,0.08)',
              border: '1px solid rgba(16,185,129,0.2)',
              color: '#10b981',
            }}
          >
            📉 <CountUp to={lost} />
            kg lost
          </div>
          <div
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold"
            style={{
              background: 'rgba(14,165,233,0.08)',
              border: '1px solid rgba(14,165,233,0.2)',
              color: '#0ea5e9',
            }}
          >
            💧 <CountUp to={todayWater} />
            ml today
          </div>
          <div
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold"
            style={{
              background: 'rgba(16,185,129,0.08)',
              border: '1px solid rgba(16,185,129,0.25)',
              color: '#10b981',
            }}
          >
            👟 <CountUp to={todaySteps} /> steps
          </div>
        </div>
      </motion.div>

      {/* Stat cards */}
      <motion.div
        className="grid grid-cols-2 md:grid-cols-4 grid-dashboard"
        variants={itemVariants}
      >
        {[
          {
            icon: '⚖️',
            label: 'Current Weight',
            value: lastWeight,
            unit: 'kg',
            sub: `Goal: ${profile?.goalWeight || 80}kg`,
          },
          { icon: '🔥', label: 'Streak', value: streak, unit: ' days', sub: '80%+ compliance' },
          {
            icon: '🍽️',
            label: 'Calories Left',
            value: calsLeft,
            unit: '',
            sub: `of ${calGoal} kcal`,
          },
          {
            icon: '✅',
            label: 'Habits Done',
            value: doneCount,
            suffix: `/${HABITS.length}`,
            sub: `${habitPct}% complete`,
          },
        ].map(({ icon, label, value, unit, suffix, sub }) => (
          <div key={label} className="stat-card">
            <div className="text-2xl mb-2">{icon}</div>
            <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
              {label}
            </div>
            <div className="text-2xl font-black text-white mt-1">
              <CountUp to={value} />
              {unit || ''}
              {suffix || ''}
            </div>
            <div className="text-[11px] text-zinc-500 mt-0.5">{sub}</div>
          </div>
        ))}
      </motion.div>

      {/* Progress rings */}
      <motion.div className="grid grid-cols-3 grid-dashboard" variants={itemVariants}>
        {[
          { label: 'Habits', pct: habitPct, color: '#f97316', icon: '✅' },
          { label: 'Water', pct: waterPct, color: '#0ea5e9', icon: '💧' },
          { label: 'Steps', pct: stepsPct, color: '#10b981', icon: '👟' },
        ].map(({ label, pct, color, icon }) => (
          <div key={label} className="glass-panel rounded-2xl p-4 flex flex-col items-center gap-2">
            <div className="relative flex items-center justify-center">
              <RingProgress pct={pct} color={color} />
              <div className="absolute flex flex-col items-center">
                <span className="text-xl">{icon}</span>
                <span className="text-sm font-black text-white">
                  <CountUp to={pct} />%
                </span>
              </div>
            </div>
            <div className="text-xs font-semibold text-zinc-500">{label}</div>
          </div>
        ))}
      </motion.div>

      {/* Split habits + advisor | workout + diet + water */}
      <div className="grid grid-cols-1 lg:grid-cols-3 grid-dashboard">
        {/* Left: Habits + schedule */}
        <motion.div className="lg:col-span-2 space-y-dashboard" variants={itemVariants}>
          <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-white">Today's Habits</h3>
              <button
                onClick={() => setTab('habits')}
                className="text-[11px] text-orange-400 font-semibold hover:text-orange-300 transition-colors"
              >
                View Grid →
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {HABITS.map((h, i) => {
                const k = `${today}-h${i}`
                const done = !!habits[k]
                return (
                  <motion.div
                    key={i}
                    onClick={() => toggleHabit(k)}
                    whileTap={{ scale: 0.97 }}
                    whileHover={{ scale: 1.01 }}
                    className="flex items-center gap-3 p-3 rounded-xl cursor-pointer select-none transition-all"
                    style={{
                      background: done ? 'rgba(249,115,22,0.07)' : 'rgba(24,24,27,0.5)',
                      border: `1px solid ${done ? 'rgba(249,115,22,0.25)' : 'rgba(63,63,70,0.35)'}`,
                      opacity: done ? 0.7 : 1,
                    }}
                  >
                    <motion.div
                      className="w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0"
                      style={{
                        background: done ? '#f97316' : 'transparent',
                        border: done ? 'none' : '2px solid #52525b',
                      }}
                      animate={{ scale: done ? [1, 1.2, 1] : 1 }}
                      transition={{ duration: 0.3 }}
                    >
                      {done && <span className="text-white text-[10px] font-black">✓</span>}
                    </motion.div>
                    <span className="text-xs font-semibold text-zinc-300">
                      {h.icon} {h.name}
                    </span>
                  </motion.div>
                )
              })}
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
            <h3 className="font-bold text-white mb-4">🕒 Live Schedule</h3>
            <ScheduleAdvisor />
          </div>
        </motion.div>

        {/* Right: workout + diet + water quick */}
        <motion.div className="space-y-dashboard" variants={itemVariants}>
          <div
            className="rounded-2xl overflow-hidden"
            style={{ border: '1px solid rgba(255,255,255,0.05)' }}
          >
            <div className={`p-4 text-white bg-gradient-to-r ${todayWorkout.color}`}>
              <div className="text-[10px] uppercase font-bold tracking-widest bg-black/20 px-2 py-0.5 rounded-full inline-block mb-2">
                {fullDay}
              </div>
              <div className="text-lg font-black">
                {todayWorkout.emoji} {todayWorkout.type}
              </div>
              <div className="text-xs opacity-75 mt-0.5">{todayWorkout.subtitle}</div>
            </div>
            <div className="p-4" style={{ background: 'rgba(18,18,20,0.85)' }}>
              {todayWorkout.exercises.slice(0, 3).map((ex, i) => (
                <div
                  key={i}
                  className="flex justify-between text-xs py-1.5 border-b border-zinc-800/30 last:border-0"
                >
                  <span className="text-zinc-300 font-semibold">{ex.name}</span>
                  <span className="text-zinc-500 font-bold">{ex.sets}</span>
                </div>
              ))}
              <button
                onClick={() => setTab('workout')}
                className="w-full mt-3 py-2 rounded-xl text-xs font-semibold transition-all"
                style={{
                  background: 'rgba(249,115,22,0.1)',
                  border: '1px solid rgba(249,115,22,0.2)',
                  color: '#f97316',
                }}
              >
                Start Workout →
              </button>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-4 border border-zinc-800/40">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-bold text-white text-sm">🍽️ Today's Meals</h3>
              <button
                onClick={() => setTab('nutrition')}
                className="text-[11px] text-violet-400 font-semibold"
              >
                Log →
              </button>
            </div>
            {['breakfast', 'lunch', 'snack', 'dinner'].map((m) => (
              <div
                key={m}
                className="flex justify-between items-center py-1.5 border-b border-zinc-800/25 last:border-0"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs">{meals[`${today}-${m}`] ? '✅' : '⬜'}</span>
                  <span className="text-xs text-zinc-400 capitalize font-semibold">{m}</span>
                </div>
                <span className="text-[10px] font-bold text-emerald-400">
                  {todayDiet[m]?.protein}
                </span>
              </div>
            ))}
          </div>

          <div className="glass-panel rounded-2xl p-4 border border-zinc-800/40">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-bold text-white text-sm">💧 Quick Water</h3>
              <span className="text-sky-400 font-bold text-sm">
                <CountUp to={todayWater} />
                ml
              </span>
            </div>
            <div className="progress-bar mb-3">
              <motion.div
                className="progress-fill"
                initial={{ width: 0 }}
                animate={{ width: `${waterPct}%` }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                style={{ background: 'linear-gradient(90deg,#0ea5e9,#38bdf8)' }}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[250, 500].map((ml) => (
                <button
                  key={ml}
                  onClick={() => addWater({ date: today, ml })}
                  className="py-2 rounded-xl text-xs font-bold transition-all hover:opacity-80"
                  style={{
                    background: 'rgba(14,165,233,0.1)',
                    border: '1px solid rgba(14,165,233,0.2)',
                    color: '#0ea5e9',
                  }}
                >
                  +{ml}ml
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  )
}
