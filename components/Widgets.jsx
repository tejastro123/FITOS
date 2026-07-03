import { useState, useEffect, useMemo } from 'react'

import toast from 'react-hot-toast'

import { motion, AnimatePresence } from 'framer-motion'

import { todayKey } from '../store/useFitStore.js'

import { HABITS, WORKOUTS, DIET_PLAN, DAYS, DAY_MAPPING } from '../data.js'

import {
  useProfile,
  useHabits,
  useWater,
  useMeals,
  useWeights,
  useSteps,
  useToggleHabit,
  useAddWater,
  useAddSteps,
} from '../hooks/useFitQuery.js'

import { backgroundServices } from '../services/backgroundServices.js'
import { nativeBridge } from '../services/native.js'

const getDayName = () => {
  const d = new Date().getDay()
  return DAYS[d === 0 ? 6 : d - 1]
}

export default function Widgets() {
  const { data: profile } = useProfile()
  const { data: habits = {} } = useHabits()
  const { data: water = {} } = useWater()
  const { data: meals = {} } = useMeals()
  const { data: weights = {} } = useWeights()
  const { data: stepsData = {} } = useSteps()

  const { mutate: toggleHabit } = useToggleHabit()
  const { mutate: addWater } = useAddWater()
  const { mutate: addSteps } = useAddSteps()

  const [bgLogs, setBgLogs] = useState(() => backgroundServices.logs)
  const [isBgRunning, setIsBgRunning] = useState(false)

  useEffect(() => {
    const handleLogsUpdate = (e) => {
      setBgLogs([...e.detail])
    }
    window.addEventListener('fitos-background-logs-update', handleLogsUpdate)
    return () => window.removeEventListener('fitos-background-logs-update', handleLogsUpdate)
  }, [])

  const handleRunBackground = async () => {
    setIsBgRunning(true)
    nativeBridge.triggerHaptic('selection')
    const tid = toast.loading('Running Background Services Daemon...')
    try {
      await backgroundServices.runAllTasks()
      toast.success('Background tasks finished successfully.', { id: tid })
    } catch (e) {
      toast.error('Background tasks failed: ' + e.message, { id: tid })
    } finally {
      setIsBgRunning(false)
    }
  }

  const handleClearBgLogs = () => {
    backgroundServices.logs = [
      {
        timestamp: new Date().toISOString(),
        task: 'Clear',
        message: 'Daemon logs cleared.',
        status: 'success',
      },
    ]
    backgroundServices.saveLogs()
    nativeBridge.triggerHaptic('light')
  }

  // App Date state
  const today = todayKey()
  const dayName = getDayName()
  const fullDay = DAY_MAPPING[dayName]
  const todayWorkout = WORKOUTS[fullDay]
  const todayDiet = DIET_PLAN[fullDay]

  // Data values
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

  // Calculate overall Health Score
  const healthScore = useMemo(() => {
    const stepsScore = Math.min(100, (todaySteps / 10000) * 100)
    const waterScore = Math.min(100, (todayWater / 3500) * 100)
    const habitsScore = habitPct
    const calRatio = calGoal > 0 ? calsConsumed / calGoal : 1
    const calScore =
      calRatio >= 0.8 && calRatio <= 1.15
        ? 100
        : calRatio < 0.8
          ? calRatio * 100
          : Math.max(0, 100 - (calRatio - 1.15) * 100)

    return Math.round(stepsScore * 0.3 + waterScore * 0.2 + habitsScore * 0.3 + calScore * 0.2)
  }, [todaySteps, todayWater, habitPct, calsConsumed, calGoal])

  // Simulator Screen Options: 'lock' or 'home'
  const [screenView, setScreenView] = useState('home')

  // Customization Options
  const [glassOpacity, setGlassOpacity] = useState(65)
  const [accentColor, setAccentColor] = useState('orange') // 'orange' | 'emerald' | 'sky' | 'pink' | 'violet'
  const [widgetSize, setWidgetSize] = useState('medium') // 'small' | 'medium' | 'large'

  // Enabled widgets state (saved to local storage)
  const [enabledHomeWidgets, setEnabledHomeWidgets] = useState(() => {
    const saved = localStorage.getItem('fitos_enabled_home_widgets')
    return saved
      ? JSON.parse(saved)
      : {
          water: true,
          calories: true,
          steps: true,
          workout: true,
          habits: true,
          sleep: true,
          health: true,
          timer: true,
          heartrate: true,
          hydrationWarning: true,
        }
  })

  const [enabledLockWidgets, setEnabledLockWidgets] = useState(() => {
    const saved = localStorage.getItem('fitos_enabled_lock_widgets')
    return saved
      ? JSON.parse(saved)
      : {
          waterMini: true,
          stepsMini: true,
          timerMini: true,
          caloriesMini: true,
          nextActivity: true,
          streakMini: true,
        }
  })

  // Local active countdown timer for simulated widgets
  const [restTimerLeft, setRestTimerLeft] = useState(60)
  const [restTimerRunning, setRestTimerRunning] = useState(false)

  useEffect(() => {
    let t
    if (restTimerRunning && restTimerLeft > 0) {
      t = setInterval(() => setRestTimerLeft((l) => l - 1), 1000)
    } else if (restTimerLeft === 0) {
      setRestTimerRunning(false)
      const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
      if (hapticsEnabled) nativeBridge.triggerHaptic('warning')
      toast.success('⏱️ Widget rest interval complete!')
      setRestTimerLeft(60)
    }
    return () => clearInterval(t)
  }, [restTimerRunning, restTimerLeft])

  // Heart Rate Simulation
  const [simulatedHR, setSimulatedHR] = useState(72)
  useEffect(() => {
    const t = setInterval(() => {
      setSimulatedHR((hr) => hr + (Math.random() > 0.5 ? 1 : -1) * Math.floor(Math.random() * 3))
    }, 2000)
    return () => clearInterval(t)
  }, [])

  // Hydration Hour Check (Alert if user water intake is lower than target progress of the day)
  const hydrationAlert = useMemo(() => {
    const currentHour = new Date().getHours()
    // Assume progress targets 300ml per hour from 8 AM to 8 PM
    const targetAtThisHour = Math.max(0, Math.min(3500, (currentHour - 8) * 300))
    return todayWater < targetAtThisHour && currentHour >= 8 && currentHour <= 20
  }, [todayWater])

  const saveHomeWidgets = (updated) => {
    setEnabledHomeWidgets(updated)
    localStorage.setItem('fitos_enabled_home_widgets', JSON.stringify(updated))
  }

  const saveLockWidgets = (updated) => {
    setEnabledLockWidgets(updated)
    localStorage.setItem('fitos_enabled_lock_widgets', JSON.stringify(updated))
  }

  const handleToggleHomeWidget = (key) => {
    const updated = { ...enabledHomeWidgets, [key]: !enabledHomeWidgets[key] }
    saveHomeWidgets(updated)
    nativeBridge.triggerHaptic('light')
  }

  const handleToggleLockWidget = (key) => {
    const updated = { ...enabledLockWidgets, [key]: !enabledLockWidgets[key] }
    saveLockWidgets(updated)
    nativeBridge.triggerHaptic('light')
  }

  const handleQuickLogWater = (ml) => {
    addWater({ date: today, ml })
    nativeBridge.triggerHaptic('success')
  }

  const handleQuickLogSteps = (val) => {
    addSteps({ date: today, val })
    nativeBridge.triggerHaptic('success')
  }

  const accentStyles = {
    orange: {
      color: '#f97316',
      bg: 'rgba(249,115,22,0.1)',
      border: 'rgba(249,115,22,0.3)',
      gradient: 'from-orange-500 to-pink-500',
    },
    emerald: {
      color: '#10b981',
      bg: 'rgba(16,185,129,0.1)',
      border: 'rgba(16,185,129,0.3)',
      gradient: 'from-emerald-500 to-teal-500',
    },
    sky: {
      color: '#0ea5e9',
      bg: 'rgba(14,165,233,0.1)',
      border: 'rgba(14,165,233,0.3)',
      gradient: 'from-sky-500 to-indigo-500',
    },
    pink: {
      color: '#ec4899',
      bg: 'rgba(236,72,153,0.1)',
      border: 'rgba(236,72,153,0.3)',
      gradient: 'from-pink-500 to-rose-500',
    },
    violet: {
      color: '#8b5cf6',
      bg: 'rgba(139,92,246,0.1)',
      border: 'rgba(139,92,246,0.3)',
      gradient: 'from-violet-500 to-purple-600',
    },
  }[accentColor]

  return (
    <div className="space-y-6">
      {/* Introduction Card */}
      <div
        className="glass-panel rounded-2xl p-6 relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg,rgba(139,92,246,0.08),rgba(14,165,233,0.06))',
          border: '1px solid rgba(139,92,246,0.18)',
        }}
      >
        <div className="absolute right-6 top-4 text-7xl opacity-[0.06] select-none">📱</div>
        <h2
          className="text-3xl font-black text-white"
          style={{ fontFamily: "'Space Grotesk',sans-serif" }}
        >
          Widget Center
        </h2>
        <p className="text-zinc-400 text-sm mt-1 max-w-2xl">
          Deploy and configure functional health widgets for your device Home Screen and Lock
          Screen. Synced with native sensors and local database records.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* ── LEFT PANEL: CONFIGURATION & STORE ─────────────────────────────── */}
        <div className="xl:col-span-5 space-y-6">
          {/* Customization Settings */}
          <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 space-y-5">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <span>🎨</span> Customization Engine
            </h3>

            <div className="space-y-4">
              {/* Theme Color Picker */}
              <div>
                <label className="text-xs text-zinc-500 font-bold uppercase tracking-wider block mb-2">
                  Accent Theme
                </label>
                <div className="flex gap-2">
                  {['orange', 'emerald', 'sky', 'pink', 'violet'].map((color) => (
                    <button
                      key={color}
                      onClick={() => setAccentColor(color)}
                      className="w-7 h-7 rounded-full border-2 transition-all flex items-center justify-center"
                      style={{
                        backgroundColor:
                          color === 'orange'
                            ? '#f97316'
                            : color === 'emerald'
                              ? '#10b981'
                              : color === 'sky'
                                ? '#0ea5e9'
                                : color === 'pink'
                                  ? '#ec4899'
                                  : '#8b5cf6',
                        borderColor: accentColor === color ? '#ffffff' : 'transparent',
                        transform: accentColor === color ? 'scale(1.1)' : 'scale(1)',
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Glass Opacity */}
              <div>
                <div className="flex justify-between text-xs text-zinc-500 font-bold uppercase tracking-wider mb-2">
                  <span>Glass Opacity</span>
                  <span className="text-white font-mono">{glassOpacity}%</span>
                </div>
                <input
                  type="range"
                  min="30"
                  max="95"
                  value={glassOpacity}
                  onChange={(e) => setGlassOpacity(parseInt(e.target.value))}
                  className="w-full h-1.5 bg-zinc-850 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>
            </div>
          </div>

          {/* Widget Store / Catalog */}
          <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <span>🏪</span> Widget Catalog
            </h3>

            <div className="space-y-3">
              {/* Home Screen Section */}
              <div>
                <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">
                  Home Screen Widgets
                </h4>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    {
                      key: 'water',
                      label: '💧 Water Tracker',
                      desc: 'Log intake, view target ring progress',
                    },
                    {
                      key: 'calories',
                      label: '🍽️ Daily Calories',
                      desc: 'Consumed vs remaining budget',
                    },
                    {
                      key: 'steps',
                      label: '🚶 Step Count',
                      desc: 'Mini progress steps & distance counter',
                    },
                    {
                      key: 'workout',
                      label: '💪 Workout Shortcut',
                      desc: "View today's routine & start session",
                    },
                    {
                      key: 'habits',
                      label: '✅ Habit Checklist',
                      desc: 'Quick-check habits from home screen',
                    },
                    {
                      key: 'sleep',
                      label: '😴 Sleep Summary',
                      desc: 'Last night duration & quality breakdown',
                    },
                    {
                      key: 'health',
                      label: '🏆 Health Score',
                      desc: 'Calculated unified score indicator',
                    },
                    { key: 'timer', label: '⏱️ Active Rest Timer', desc: 'Set and control timer' },
                    {
                      key: 'heartrate',
                      label: '💓 Heart Rate Tracker',
                      desc: 'Simulated live heart rate and zones',
                    },
                    {
                      key: 'hydrationWarning',
                      label: '⚠️ Hydration Warning',
                      desc: 'Alerts you if behind hourly target',
                    },
                  ].map((w) => (
                    <div
                      key={w.key}
                      className="flex items-center justify-between p-3 rounded-xl bg-zinc-950/30 border border-zinc-900/60 hover:bg-zinc-900/30 transition-all"
                    >
                      <div>
                        <div className="text-xs font-bold text-zinc-200">{w.label}</div>
                        <div className="text-[10px] text-zinc-500 mt-0.5">{w.desc}</div>
                      </div>
                      <button
                        onClick={() => handleToggleHomeWidget(w.key)}
                        className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all border ${
                          enabledHomeWidgets[w.key]
                            ? 'bg-zinc-900 text-zinc-200 border-zinc-700'
                            : 'bg-orange-500 text-zinc-950 border-orange-500'
                        }`}
                      >
                        {enabledHomeWidgets[w.key] ? 'Disable' : 'Enable'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Lock Screen Section */}
              <div className="pt-4 border-t border-zinc-900/50">
                <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">
                  Lock Screen Widgets
                </h4>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    {
                      key: 'waterMini',
                      label: '💧 Mini Water Intake',
                      desc: 'Circular progress ring showing goal',
                    },
                    {
                      key: 'stepsMini',
                      label: '🚶 Mini Steps taken',
                      desc: 'Circular percentage steps tracker',
                    },
                    { key: 'timerMini', label: '⏱️ Mini Rest timer', desc: 'Countdown indicator' },
                    {
                      key: 'caloriesMini',
                      label: '🍽️ Calories Remaining',
                      desc: 'Compact calorie status display',
                    },
                    {
                      key: 'nextActivity',
                      label: '📅 Next Activity',
                      desc: 'Shows upcoming scheduled routine',
                    },
                    {
                      key: 'streakMini',
                      label: '🔥 Streak Count',
                      desc: 'Compact badge showing active streak',
                    },
                  ].map((w) => (
                    <div
                      key={w.key}
                      className="flex items-center justify-between p-3 rounded-xl bg-zinc-950/30 border border-zinc-900/60 hover:bg-zinc-900/30 transition-all"
                    >
                      <div>
                        <div className="text-xs font-bold text-zinc-200">{w.label}</div>
                        <div className="text-[10px] text-zinc-500 mt-0.5">{w.desc}</div>
                      </div>
                      <button
                        onClick={() => handleToggleLockWidget(w.key)}
                        className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all border ${
                          enabledLockWidgets[w.key]
                            ? 'bg-zinc-900 text-zinc-200 border-zinc-700'
                            : 'bg-orange-500 text-zinc-950 border-orange-500'
                        }`}
                      >
                        {enabledLockWidgets[w.key] ? 'Disable' : 'Enable'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Background Services Daemon Control Center */}
          <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 space-y-4 text-left">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <span>⚙️</span> Background Daemon
              </h3>
              <span
                className={`text-[9px] font-bold px-2 py-0.5 rounded border ${
                  isBgRunning
                    ? 'bg-orange-500/10 text-orange-400 border-orange-500/20 animate-pulse'
                    : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                }`}
              >
                {isBgRunning ? 'Daemon Active' : 'Daemon Idle'}
              </span>
            </div>

            <p className="text-zinc-500 text-[11px] leading-relaxed">
              Triggers silent periodic background updates for Health sync, Cloud Backups, Reminder
              schedules, Weekly reports, AI insights, and Cache cleanup.
            </p>

            {/* Daemon Control Triggers */}
            <div className="flex gap-2">
              <button
                disabled={isBgRunning}
                onClick={handleRunBackground}
                className="flex-1 py-2 px-3 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-zinc-950 font-bold text-xs active:scale-95 transition-all flex items-center justify-center gap-1"
              >
                {isBgRunning ? '⚡ Running...' : '⚡ Force Background Run'}
              </button>
              <button
                onClick={handleClearBgLogs}
                className="py-2 px-3 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white font-bold text-xs active:scale-95 transition-all"
              >
                | Clear Logs
              </button>
            </div>

            {/* Task Matrix */}
            <div className="pt-2">
              <h4 className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-2">
                Registered Background Jobs
              </h4>
              <div className="grid grid-cols-2 gap-2 text-[10px]">
                {[
                  { name: 'Health Data Sync', desc: 'Sync telemetry sensors' },
                  { name: 'Cloud Backup', desc: 'Auto-sync local database' },
                  { name: 'Reminder Scheduler', desc: 'Hydration & exercise triggers' },
                  { name: 'Weekly Report Gen', desc: 'Pre-compile weekly metrics' },
                  { name: 'AI Insights Cache', desc: 'Coaching recommendations' },
                  { name: 'Cache Sweeper', desc: 'Purge stale DB metadata' },
                ].map((task) => (
                  <div
                    key={task.name}
                    className="p-2 rounded-lg bg-zinc-950/40 border border-zinc-900/60 flex flex-col justify-between"
                  >
                    <span className="font-bold text-zinc-300">{task.name}</span>
                    <span className="text-[8px] text-zinc-500 mt-0.5">{task.desc}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Real-time Logger Console */}
            <div className="space-y-1.5 pt-2">
              <div className="flex justify-between items-center">
                <h4 className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">
                  Execution Logs
                </h4>
                <span className="text-[8px] font-mono text-zinc-600">Max 50 entries</span>
              </div>
              <div className="h-40 rounded-xl bg-black/60 border border-zinc-900 p-2.5 overflow-y-auto font-mono text-[9px] text-zinc-400 space-y-1.5 scrollbar-thin">
                {bgLogs
                  .slice()
                  .reverse()
                  .map((log, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col gap-0.5 border-b border-zinc-950 pb-1.5 last:border-0 last:pb-0"
                    >
                      <div className="flex justify-between items-center text-[8px]">
                        <span className="text-zinc-650">
                          [{new Date(log.timestamp).toLocaleTimeString()}]
                        </span>
                        <span
                          className={`px-1 rounded text-[7px] uppercase font-bold ${
                            log.status === 'success'
                              ? 'bg-emerald-500/10 text-emerald-450'
                              : log.status === 'warning'
                                ? 'bg-orange-500/10 text-orange-400'
                                : 'bg-red-500/10 text-red-400'
                          }`}
                        >
                          {log.task}
                        </span>
                      </div>
                      <span className="text-zinc-300 break-words">{log.message}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT PANEL: INTERACTIVE SIMULATOR & WEB VIEW ───────────────────── */}
        <div className="xl:col-span-7 space-y-6 flex flex-col">
          {/* Interactive Screen Device Mockup */}
          <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex flex-col items-center">
            {/* View Toggles */}
            <div className="flex bg-zinc-950/60 p-1 rounded-xl border border-zinc-900 mb-6 max-w-xs w-full">
              <button
                onClick={() => {
                  setScreenView('home')
                  nativeBridge.triggerHaptic('light')
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  screenView === 'home'
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                📱 Home Screen
              </button>
              <button
                onClick={() => {
                  setScreenView('lock')
                  nativeBridge.triggerHaptic('light')
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  screenView === 'lock'
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                🔒 Lock Screen
              </button>
            </div>

            {/* Simulated Phone Case */}
            <div className="w-[320px] h-[640px] rounded-[40px] border-[12px] border-zinc-900 bg-zinc-950 shadow-2xl relative overflow-hidden flex flex-col">
              {/* Notch */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-zinc-900 rounded-b-2xl z-50 flex items-center justify-center">
                <div className="w-12 h-1 bg-black/60 rounded-full mb-1" />
                <div className="w-3 h-3 bg-zinc-800 rounded-full absolute right-5 top-1.5" />
              </div>

              {/* Status Bar */}
              <div className="px-6 pt-7 pb-2 flex justify-between items-center text-[10px] font-bold text-zinc-400 z-40 select-none">
                <span>9:41</span>
                <div className="flex items-center gap-1">
                  <span>📶</span>
                  <span>🔋 85%</span>
                </div>
              </div>

              {/* Dynamic wallpaper and Content depending on active tab */}
              <div className="flex-1 flex flex-col p-4 overflow-y-auto scrollbar-none z-10 relative">
                {screenView === 'lock' ? (
                  /* 🔒 Lock Screen Mockup */
                  <div className="flex-1 flex flex-col justify-between items-center py-8">
                    <div className="w-full flex flex-col items-center space-y-4">
                      {/* Date */}
                      <span className="text-[10px] font-black text-white/70 uppercase tracking-widest select-none">
                        {new Date().toLocaleDateString(undefined, {
                          weekday: 'long',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                      {/* Clock */}
                      <h2
                        className="text-5xl font-black text-white select-none leading-none"
                        style={{ fontFamily: "'Space Grotesk',sans-serif" }}
                      >
                        09:41
                      </h2>

                      {/* Lock Screen Widgets Area */}
                      <div className="grid grid-cols-4 gap-2 w-full px-2 pt-2 border-t border-white/5 bg-white/5 rounded-2xl backdrop-blur-md">
                        {enabledLockWidgets.waterMini && (
                          <div
                            className="flex flex-col items-center justify-center p-2 rounded-xl bg-black/20 text-center select-none"
                            title="Water Intake"
                          >
                            <span className="text-xs">💧</span>
                            <span className="text-[9px] font-bold text-white mt-1">
                              {waterPct}%
                            </span>
                          </div>
                        )}
                        {enabledLockWidgets.stepsMini && (
                          <div
                            className="flex flex-col items-center justify-center p-2 rounded-xl bg-black/20 text-center select-none"
                            title="Steps Taken"
                          >
                            <span className="text-xs">🚶</span>
                            <span className="text-[9px] font-bold text-white mt-1">
                              {stepsPct}%
                            </span>
                          </div>
                        )}
                        {enabledLockWidgets.timerMini && (
                          <div
                            className="flex flex-col items-center justify-center p-2 rounded-xl bg-black/20 text-center select-none"
                            title="Rest Timer"
                          >
                            <span className="text-xs">⏱️</span>
                            <span className="text-[9px] font-bold text-white mt-1">
                              {restTimerLeft}s
                            </span>
                          </div>
                        )}
                        {enabledLockWidgets.caloriesMini && (
                          <div
                            className="flex flex-col items-center justify-center p-2 rounded-xl bg-black/20 text-center select-none"
                            title="Calories Remaining"
                          >
                            <span className="text-[9px] font-black text-white">{calsLeft}</span>
                            <span className="text-[7px] text-zinc-500 font-bold uppercase tracking-wider mt-0.5">
                              kcal
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Extended lock widgets */}
                      <div className="w-full space-y-1.5">
                        {enabledLockWidgets.nextActivity && (
                          <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-md flex items-center justify-between text-left select-none">
                            <div className="flex items-center gap-2">
                              <span className="text-sm">📅</span>
                              <div>
                                <div className="text-[9px] font-bold text-white/90">
                                  Next: workout session
                                </div>
                                <div className="text-[8px] text-zinc-400 mt-0.5">
                                  {todayWorkout?.type || 'Rest Day'}
                                </div>
                              </div>
                            </div>
                            <span className="text-[8px] text-orange-400 font-bold">18:00</span>
                          </div>
                        )}

                        {enabledLockWidgets.streakMini && (
                          <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-md flex items-center justify-between text-left select-none">
                            <div className="flex items-center gap-2">
                              <span className="text-xs">🔥</span>
                              <div className="text-[9px] font-bold text-white/90">
                                Active Streaks
                              </div>
                            </div>
                            <span className="text-[9px] font-black text-orange-400">
                              {doneCount} habits checked today
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Unlock Slider Mock */}
                    <div
                      onClick={() => {
                        setScreenView('home')
                        nativeBridge.triggerHaptic('success')
                      }}
                      className="w-full py-2.5 rounded-2xl bg-white/10 border border-white/20 text-center text-[10px] font-black text-white/95 uppercase tracking-widest animate-pulse cursor-pointer hover:bg-white/15 active:scale-95 transition-all select-none"
                    >
                      🔓 Slide or Click to Unlock
                    </div>
                  </div>
                ) : (
                  /* 📱 Home Screen Mockup */
                  <div className="flex-1 flex flex-col space-y-4 pb-6">
                    {/* Welcome indicator */}
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest">
                        {dayName}
                      </span>
                      <span className="text-[9px] font-bold text-orange-400">⚡ FitOS Home</span>
                    </div>

                    {/* Widgets area */}
                    <div className="space-y-3">
                      {/* 1. Health Score Widget */}
                      {enabledHomeWidgets.health && (
                        <div
                          className="p-3 rounded-2xl backdrop-blur-md border text-left space-y-1.5"
                          style={{
                            backgroundColor: `rgba(24, 24, 27, ${glassOpacity / 100})`,
                            borderColor: 'rgba(255,255,255,0.06)',
                          }}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-[8px] text-zinc-500 font-bold uppercase tracking-widest">
                              Health Intelligence
                            </span>
                            <span className="text-[8px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400">
                              Score
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <div>
                              <strong className="text-lg font-black text-white">
                                {healthScore} / 100
                              </strong>
                              <p className="text-[8px] text-zinc-500 mt-0.5">
                                Calculated from water, steps, & habits
                              </p>
                            </div>
                            <span className="text-xl">🏆</span>
                          </div>
                        </div>
                      )}

                      {/* 2. Water Tracker Widget */}
                      {enabledHomeWidgets.water && (
                        <div
                          className="p-3 rounded-2xl backdrop-blur-md border text-left space-y-2"
                          style={{
                            backgroundColor: `rgba(24, 24, 27, ${glassOpacity / 100})`,
                            borderColor: 'rgba(255,255,255,0.06)',
                          }}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-[8px] text-zinc-500 font-bold uppercase tracking-widest">
                              Hydration Balance
                            </span>
                            <span className="text-[8px] text-sky-400 font-bold">{waterPct}%</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <div>
                              <strong className="text-base font-black text-white">
                                {todayWater} ml
                              </strong>
                              <span className="text-[8px] text-zinc-500 block">Goal: 3,500ml</span>
                            </div>
                            <div className="flex gap-1.5">
                              <button
                                onClick={() => handleQuickLogWater(250)}
                                className="px-2 py-1 rounded bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 text-[8px] font-black border border-sky-500/20 active:scale-95 transition-all"
                              >
                                +250
                              </button>
                              <button
                                onClick={() => handleQuickLogWater(500)}
                                className="px-2 py-1 rounded bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 text-[8px] font-black border border-sky-500/20 active:scale-95 transition-all"
                              >
                                +500
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 3. Daily Calories Widget */}
                      {enabledHomeWidgets.calories && (
                        <div
                          className="p-3 rounded-2xl backdrop-blur-md border text-left space-y-1.5"
                          style={{
                            backgroundColor: `rgba(24, 24, 27, ${glassOpacity / 100})`,
                            borderColor: 'rgba(255,255,255,0.06)',
                          }}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-[8px] text-zinc-500 font-bold uppercase tracking-widest">
                              Energy Intake
                            </span>
                            <span className="text-[8px] text-orange-400 font-bold">Remaining</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <div>
                              <strong className="text-base font-black text-white">
                                {calsLeft.toLocaleString()} kcal
                              </strong>
                              <p className="text-[8px] text-zinc-500 mt-0.5">
                                Consumed: {calsConsumed} / {calGoal}
                              </p>
                            </div>
                            <span className="text-lg">🍽️</span>
                          </div>
                        </div>
                      )}

                      {/* 4. Step Count Widget */}
                      {enabledHomeWidgets.steps && (
                        <div
                          className="p-3 rounded-2xl backdrop-blur-md border text-left space-y-2"
                          style={{
                            backgroundColor: `rgba(24, 24, 27, ${glassOpacity / 100})`,
                            borderColor: 'rgba(255,255,255,0.06)',
                          }}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-[8px] text-zinc-500 font-bold uppercase tracking-widest">
                              Step Counter
                            </span>
                            <span className="text-[8px] text-emerald-400 font-bold">
                              {stepsPct}%
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <div>
                              <strong className="text-base font-black text-white">
                                {todaySteps.toLocaleString()}
                              </strong>
                              <span className="text-[8px] text-zinc-500 block">
                                Goal: {profile?.stepGoal || 10000}
                              </span>
                            </div>
                            <button
                              onClick={() => handleQuickLogSteps(1000)}
                              className="px-2.5 py-1 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-[8px] font-black border border-emerald-500/20 active:scale-95 transition-all"
                            >
                              +1k steps
                            </button>
                          </div>
                        </div>
                      )}

                      {/* 5. Workout Shortcut Widget */}
                      {enabledHomeWidgets.workout && (
                        <div
                          className="p-3 rounded-2xl backdrop-blur-md border text-left space-y-2"
                          style={{
                            backgroundColor: `rgba(24, 24, 27, ${glassOpacity / 100})`,
                            borderColor: 'rgba(255,255,255,0.06)',
                          }}
                        >
                          <div className="text-[8px] text-zinc-500 font-bold uppercase tracking-widest block">
                            Active Routine
                          </div>
                          <div className="flex items-center justify-between">
                            <div>
                              <strong className="text-xs font-black text-white">
                                {todayWorkout?.type || 'Rest Day'}
                              </strong>
                              <p className="text-[8px] text-zinc-500 mt-0.5">
                                {todayWorkout?.subtitle || 'Recovery session'}
                              </p>
                            </div>
                            <button
                              onClick={() => {
                                nativeBridge.triggerHaptic('success')
                                toast.success('🚀 Workout session launched from widget shortcut!')
                              }}
                              className="px-2.5 py-1 rounded bg-orange-500 text-zinc-950 text-[8px] font-bold active:scale-95 transition-all"
                            >
                              Launch
                            </button>
                          </div>
                        </div>
                      )}

                      {/* 6. Habit Checklist Widget */}
                      {enabledHomeWidgets.habits && (
                        <div
                          className="p-3 rounded-2xl backdrop-blur-md border text-left space-y-2"
                          style={{
                            backgroundColor: `rgba(24, 24, 27, ${glassOpacity / 100})`,
                            borderColor: 'rgba(255,255,255,0.06)',
                          }}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-[8px] text-zinc-500 font-bold uppercase tracking-widest">
                              Daily Checklist
                            </span>
                            <span className="text-[8px] text-zinc-400 font-mono font-bold">
                              {doneCount}/{HABITS.length}
                            </span>
                          </div>

                          <div className="space-y-1">
                            {HABITS.slice(0, 3).map((h, i) => {
                              const done = habits[`${today}-h${i}`]
                              return (
                                <div
                                  key={i}
                                  className="flex items-center justify-between text-[10px]"
                                >
                                  <span
                                    className={
                                      done ? 'text-zinc-500 line-through' : 'text-zinc-300'
                                    }
                                  >
                                    {h.icon} {h.name}
                                  </span>
                                  <input
                                    type="checkbox"
                                    checked={!!done}
                                    onChange={() => toggleHabit(`${today}-h${i}`)}
                                    className="rounded border-zinc-800 text-orange-500 focus:ring-0 focus:ring-offset-0"
                                  />
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )}

                      {/* 7. Sleep Summary Widget */}
                      {enabledHomeWidgets.sleep && (
                        <div
                          className="p-3 rounded-2xl backdrop-blur-md border text-left space-y-1.5"
                          style={{
                            backgroundColor: `rgba(24, 24, 27, ${glassOpacity / 100})`,
                            borderColor: 'rgba(255,255,255,0.06)',
                          }}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-[8px] text-zinc-500 font-bold uppercase tracking-widest">
                              Sleep Analysis
                            </span>
                            <span className="text-[8px] text-pink-400 font-bold">Optimal</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <div>
                              <strong className="text-base font-black text-white">7.8 hrs</strong>
                              <p className="text-[8px] text-zinc-500 mt-0.5">
                                Quality: 88% (Deep REM)
                              </p>
                            </div>
                            <span className="text-xl">😴</span>
                          </div>
                        </div>
                      )}

                      {/* 8. Active Rest Timer Widget */}
                      {enabledHomeWidgets.timer && (
                        <div
                          className="p-3 rounded-2xl backdrop-blur-md border text-left space-y-2"
                          style={{
                            backgroundColor: `rgba(24, 24, 27, ${glassOpacity / 100})`,
                            borderColor: 'rgba(255,255,255,0.06)',
                          }}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-[8px] text-zinc-500 font-bold uppercase tracking-widest">
                              Active Rest Timer
                            </span>
                            <span className="text-[8px] text-orange-400 font-bold font-mono">
                              {restTimerLeft}s
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <div className="w-24 bg-zinc-900 h-1 rounded-full overflow-hidden">
                              <div
                                className="bg-orange-500 h-full rounded-full transition-all"
                                style={{ width: `${(restTimerLeft / 60) * 100}%` }}
                              />
                            </div>
                            <button
                              onClick={() => {
                                setRestTimerRunning(!restTimerRunning)
                                nativeBridge.triggerHaptic('light')
                              }}
                              className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-white text-[8px] font-bold transition-all border border-zinc-700"
                            >
                              {restTimerRunning ? '⏸ Pause' : '▶ Start'}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* 9. Heart Rate Tracker Widget */}
                      {enabledHomeWidgets.heartrate && (
                        <div
                          className="p-3 rounded-2xl backdrop-blur-md border text-left space-y-1.5"
                          style={{
                            backgroundColor: `rgba(24, 24, 27, ${glassOpacity / 100})`,
                            borderColor: 'rgba(255,255,255,0.06)',
                          }}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-[8px] text-zinc-500 font-bold uppercase tracking-widest">
                              Heart Rate Analytics
                            </span>
                            <span className="text-[8px] text-red-500 font-bold animate-pulse">
                              ● Live
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <div>
                              <strong className="text-base font-black text-white">
                                {simulatedHR}{' '}
                                <span className="text-[8px] text-zinc-500 font-normal">bpm</span>
                              </strong>
                              <p className="text-[8px] text-zinc-500 mt-0.5">
                                Zone 2 Aerobic Active
                              </p>
                            </div>
                            {/* Simple heartbeat wave representation */}
                            <div className="w-12 h-6 flex items-end justify-between px-1">
                              {[1, 3, 2, 4, 1, 2].map((h, i) => (
                                <motion.div
                                  key={i}
                                  className="w-1 bg-red-500 rounded-t"
                                  animate={{ height: [`${h * 4}px`, `${h * 8}px`, `${h * 4}px`] }}
                                  transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.1 }}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 10. Hydration Warning Widget */}
                      {enabledHomeWidgets.hydrationWarning && (
                        <div
                          className="p-3 rounded-2xl backdrop-blur-md border text-left space-y-1.5"
                          style={{
                            backgroundColor: `rgba(24, 24, 27, ${glassOpacity / 100})`,
                            borderColor: hydrationAlert
                              ? 'rgba(249,115,22,0.2)'
                              : 'rgba(255,255,255,0.06)',
                            background: hydrationAlert
                              ? 'linear-gradient(135deg, rgba(24,24,27,0.8), rgba(249,115,22,0.03))'
                              : undefined,
                          }}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-[8px] text-zinc-500 font-bold uppercase tracking-widest">
                              Hydration Balance Alert
                            </span>
                            {hydrationAlert ? (
                              <span className="text-[8px] text-orange-400 font-black tracking-widest uppercase animate-pulse">
                                Behind Target
                              </span>
                            ) : (
                              <span className="text-[8px] text-emerald-400 font-bold uppercase">
                                Optimal
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-between">
                            <div>
                              <strong className="text-xs font-black text-white">
                                {hydrationAlert ? '⚠️ Intake Lagging' : '✓ On Track'}
                              </strong>
                              <p className="text-[8px] text-zinc-500 mt-0.5">
                                {hydrationAlert
                                  ? 'Log 300ml now to restore deficit'
                                  : 'Intake matches target for this hour'}
                              </p>
                            </div>
                            <span className="text-base">{hydrationAlert ? '💧' : '✅'}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Wallpaper Background Overlay */}
              <div className="absolute inset-0 bg-gradient-to-tr from-zinc-950 via-zinc-900 to-zinc-950 pointer-events-none" />
              {screenView === 'home' ? (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(135deg, rgba(249,115,22,0.06), rgba(236,72,153,0.04))',
                    zIndex: 0,
                  }}
                />
              ) : (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: 'linear-gradient(135deg, rgba(139,92,246,0.08), rgba(9,9,11,0.9))',
                    zIndex: 0,
                  }}
                />
              )}

              {/* Bottom Home Indicator Bar */}
              <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-28 h-1 bg-zinc-700 rounded-full z-50 pointer-events-none" />
            </div>
          </div>

          {/* Web App Integrated Widget Dashboard Layout */}
          <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 space-y-5 text-left">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <span>🖥️</span> Desktop Web App Integration
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-orange-500/10 text-orange-400 border border-orange-500/20">
                Active Grid
              </span>
            </div>

            <p className="text-zinc-500 text-xs">
              These active widgets adapt dynamically to the web dashboard, providing modular tools
              across the desktop web environment.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Web Widget: Water */}
              {enabledHomeWidgets.water && (
                <div className="p-4 rounded-xl bg-zinc-900/40 border border-zinc-800/50 space-y-3 flex flex-col justify-between">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider">
                        Hydration Center
                      </span>
                      <h4 className="text-lg font-black text-white mt-1">{todayWater} ml</h4>
                    </div>
                    <span className="text-xl">💧</span>
                  </div>
                  <div className="w-full bg-zinc-950 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-sky-500 h-full rounded-full transition-all duration-300"
                      style={{ width: `${waterPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between items-center pt-1">
                    <span className="text-[10px] text-zinc-500">Goal: 3,500ml ({waterPct}%)</span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleQuickLogWater(250)}
                        className="px-2.5 py-1 rounded bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 text-xs font-bold border border-sky-500/20 active:scale-95 transition-all"
                      >
                        +250ml
                      </button>
                      <button
                        onClick={() => handleQuickLogWater(500)}
                        className="px-2.5 py-1 rounded bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 text-xs font-bold border border-sky-500/20 active:scale-95 transition-all"
                      >
                        +500ml
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Web Widget: Steps */}
              {enabledHomeWidgets.steps && (
                <div className="p-4 rounded-xl bg-zinc-900/40 border border-zinc-800/50 space-y-3 flex flex-col justify-between">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider">
                        Activity Center
                      </span>
                      <h4 className="text-lg font-black text-white mt-1">
                        {todaySteps.toLocaleString()} steps
                      </h4>
                    </div>
                    <span className="text-xl">🚶</span>
                  </div>
                  <div className="w-full bg-zinc-950 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                      style={{ width: `${stepsPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between items-center pt-1">
                    <span className="text-[10px] text-zinc-500">
                      Goal: {profile?.stepGoal || 10000} ({stepsPct}%)
                    </span>
                    <button
                      onClick={() => handleQuickLogSteps(1000)}
                      className="px-2.5 py-1 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/20 active:scale-95 transition-all"
                    >
                      +1,000 steps
                    </button>
                  </div>
                </div>
              )}

              {/* Web Widget: Energy */}
              {enabledHomeWidgets.calories && (
                <div className="p-4 rounded-xl bg-zinc-900/40 border border-zinc-800/50 space-y-2 flex flex-col justify-between">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider">
                        Energy Balance
                      </span>
                      <h4 className="text-lg font-black text-white mt-1">
                        {calsLeft.toLocaleString()} kcal
                      </h4>
                    </div>
                    <span className="text-xl">🍽️</span>
                  </div>
                  <p className="text-[10px] text-zinc-500 leading-relaxed">
                    Remaining out of a daily allowance of {calGoal.toLocaleString()} calories.
                    Today's diet plan contains {todayDiet?.breakfast?.calories || 400} calories for
                    breakfast.
                  </p>
                </div>
              )}

              {/* Web Widget: Habits */}
              {enabledHomeWidgets.habits && (
                <div className="p-4 rounded-xl bg-zinc-900/40 border border-zinc-800/50 space-y-2 flex flex-col justify-between">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider">
                        Habit Tracker
                      </span>
                      <h4 className="text-base font-black text-white mt-1">
                        {doneCount} / {HABITS.length} completed
                      </h4>
                    </div>
                    <span className="text-xl">✅</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {HABITS.slice(0, 4).map((h, i) => {
                      const done = habits[`${today}-h${i}`]
                      return (
                        <button
                          key={i}
                          onClick={() => toggleHabit(`${today}-h${i}`)}
                          className={`p-2 rounded-lg text-left text-xs font-semibold border transition-all ${
                            done
                              ? 'bg-orange-500/10 border-orange-500/20 text-orange-400'
                              : 'bg-zinc-950/40 border-zinc-800/60 text-zinc-400 hover:border-zinc-700'
                          }`}
                        >
                          {h.icon} {h.name}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
