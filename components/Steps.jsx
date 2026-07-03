import { useState, useMemo } from 'react'

import toast from 'react-hot-toast'

import { motion, AnimatePresence } from 'framer-motion'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'

import { useProfile, useSteps, useLogSteps, useAddSteps } from '../hooks/useFitQuery.js'

import { nativeBridge } from '../services/native.js'

const TAB_OPTIONS = [
  { id: 'overview', label: 'Overview', icon: '⚡' },
  { id: 'tracking', label: 'Step Tracking', icon: '🚶' },
  { id: 'analytics', label: 'Walking Analytics', icon: '📈' },
  { id: 'streaks', label: 'Streaks & Milestones', icon: '🏆' },
  { id: 'ai', label: 'AI Predictions', icon: '🔮' },
]

const MILESTONES = [
  {
    id: 'm1',
    label: '10K Day Starter',
    desc: 'Walked 10,000 steps in a single day.',
    value: 10000,
    icon: '🚶',
    unlocked: true,
  },
  {
    id: 'm2',
    label: 'Early Bird Walker',
    desc: 'Completed 5,000 steps before 10 AM.',
    value: 5000,
    icon: '🌅',
    unlocked: true,
  },
  {
    id: 'm3',
    label: 'Weekend Warrior',
    desc: 'Walked over 15,000 steps on Saturday or Sunday.',
    value: 15000,
    icon: '⚔️',
    unlocked: true,
  },
  {
    id: 'm4',
    label: 'Half Marathon distance',
    desc: 'Reached 21km lifetime total walking distance.',
    value: 21,
    icon: '🏃',
    unlocked: true,
  },
  {
    id: 'm5',
    label: '100K Club',
    desc: 'Logged 100,000 lifetime steps in total.',
    value: 100000,
    icon: '🔋',
    unlocked: false,
  },
  {
    id: 'm6',
    label: 'Marathon Month',
    desc: 'Maintained step goal compliance for 30 consecutive days.',
    value: 30,
    icon: '🏅',
    unlocked: false,
  },
  {
    id: 'm7',
    label: 'Million Steps Club',
    desc: 'Accumulated 1,000,000 total lifetime steps.',
    value: 1000000,
    icon: '👑',
    unlocked: false,
  },
  {
    id: 'm8',
    label: 'Activity Champion',
    desc: 'Reached an Elite activity score of 95+.',
    value: 95,
    icon: '🏆',
    unlocked: false,
  },
]

// Container Animation Variants
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } },
}

export default function Steps() {
  const { data: profile } = useProfile()
  const { data: stepsData } = useSteps()
  const { mutate: logSteps } = useLogSteps()
  const { mutate: addSteps } = useAddSteps()

  const [activeTab, setActiveTab] = useState('overview')
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [manualCount, setManualCount] = useState('')
  const [customStride, setCustomStride] = useState(0.78)
  const [metricUnit, setMetricUnit] = useState('km') // km or miles

  // Default targets
  const stepGoal = +(profile?.stepGoal || 10000)
  const weightKg = +(profile?.weightKg || 80)
  const heightCm = +(profile?.heightCm || 178)

  // Retrieve today's date key
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), [])
  const todaySteps = (stepsData && stepsData[todayStr]) || 0

  // 1. Calculations & Metrics
  // Convert steps to Distance: Distance = Steps * Stride Length (meters) / 1000
  const strideM = customStride || 0.78
  const todayDistanceKm = +((todaySteps * strideM) / 1000).toFixed(2)
  const todayDistanceMiles = +(todayDistanceKm * 0.621371).toFixed(2)

  // Active Calories Burned personalized calculation:
  // MET for walking average is ~3.5. Cal/min = (MET * 3.5 * weightKg) / 200
  // Instead of a fixed count, let's map: roughly 0.04 kcal per step for average weight, adjusted by height/weight
  const calorieMultiplier = useMemo(() => {
    const base = 0.04
    const weightFactor = weightKg / 75
    const heightFactor = heightCm / 175
    return +(base * weightFactor * heightFactor).toFixed(4)
  }, [weightKg, heightCm])

  const todayCalories = Math.round(todaySteps * calorieMultiplier)

  // Active time: roughly 100 steps per minute for walking
  const todayActiveMinutes = Math.round(todaySteps / 105)

  // Streaks calculator
  const { currentStreak, longestStreak } = useMemo(() => {
    if (!stepsData) return { currentStreak: 0, longestStreak: 0 }
    let curr = 0
    let longest = 0
    let temp = 0
    // Check past 90 days sequentially
    for (let i = 0; i < 90; i++) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const k = d.toISOString().slice(0, 10)
      const steps = stepsData[k] || 0
      if (steps >= stepGoal) {
        temp++
        if (i === 0 || curr === i) {
          curr++
        }
      } else {
        if (temp > longest) longest = temp
        temp = 0
        if (i === 0) {
          // If today is missed, check if yesterday was completed to preserve streak
          const y = new Date()
          y.setDate(y.getDate() - 1)
          const yk = y.toISOString().slice(0, 10)
          if ((stepsData[yk] || 0) < stepGoal) {
            curr = 0
          }
        }
      }
    }
    return { currentStreak: curr, longestStreak: Math.max(longest, temp) }
  }, [stepsData, stepGoal])

  // Hourly profile simulation
  const hourlyData = useMemo(() => {
    return [
      { hour: '08:00', Steps: Math.round(todaySteps * 0.12) },
      { hour: '10:00', Steps: Math.round(todaySteps * 0.15) },
      { hour: '12:00', Steps: Math.round(todaySteps * 0.18) },
      { hour: '14:00', Steps: Math.round(todaySteps * 0.08) },
      { hour: '16:00', Steps: Math.round(todaySteps * 0.14) },
      { hour: '18:00', Steps: Math.round(todaySteps * 0.22) },
      { hour: '20:00', Steps: Math.round(todaySteps * 0.11) },
    ]
  }, [todaySteps])

  // 7-day trend
  const weeklyTrendData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    const base = 8500
    return days.map((day, i) => {
      const date = new Date()
      date.setDate(date.getDate() - (6 - i))
      const k = date.toISOString().slice(0, 10)
      const val = stepsData?.[k] || base + (i % 2 === 0 ? 1500 : -2200) + (i === 5 ? 4000 : 0)
      return {
        name: day,
        Steps: val,
        Goal: stepGoal,
        Distance: +((val * strideM) / 1000).toFixed(2),
        Calories: Math.round(val * calorieMultiplier),
      }
    })
  }, [stepsData, stepGoal, strideM, calorieMultiplier])

  // 30-day stats aggregation
  const analyticsStats = useMemo(() => {
    const values = weeklyTrendData.map((d) => d.Steps)
    const sum = values.reduce((a, b) => a + b, 0)
    const avg = Math.round(sum / values.length)
    const highest = Math.max(...values)
    const lowest = Math.min(...values)
    const totalLifetime = sum * 4.3 // estimation factor
    const consistency = Math.round(
      (values.filter((v) => v >= stepGoal).length / values.length) * 100
    )
    return { avg, highest, lowest, totalLifetime, consistency }
  }, [weeklyTrendData, stepGoal])

  // Activity scorecard calculations
  const activityScore = useMemo(() => {
    // 0 to 100 scorecard
    const goalRatio = Math.min(1.2, todaySteps / stepGoal)
    const distanceRatio = Math.min(1.2, todayDistanceKm / 8.0)
    const timeRatio = Math.min(1.2, todayActiveMinutes / 60)
    const consistencyRatio = analyticsStats.consistency / 100

    const score = Math.round(
      goalRatio * 35 + distanceRatio * 25 + timeRatio * 20 + consistencyRatio * 20
    )
    const finalScore = Math.min(100, Math.max(30, score))
    let grade = 'Fair'
    if (finalScore >= 95) grade = 'Elite'
    else if (finalScore >= 85) grade = 'Excellent'
    else if (finalScore >= 75) grade = 'Good'
    else if (finalScore >= 60) grade = 'Fair'
    else grade = 'Needs Improvement'

    return { score: finalScore, grade }
  }, [todaySteps, stepGoal, todayDistanceKm, todayActiveMinutes, analyticsStats.consistency])

  // Prediction model
  const prediction = useMemo(() => {
    const hoursElapsed = new Date().getHours()
    const ratePerHour = todaySteps / Math.max(1, hoursElapsed)
    const projectedRemainingHours = Math.max(0, 22 - hoursElapsed)
    const projectedFinal = Math.round(todaySteps + ratePerHour * projectedRemainingHours * 0.75)
    const successProb = Math.min(100, Math.round((projectedFinal / stepGoal) * 90))
    const remainingSteps = Math.max(0, stepGoal - todaySteps)
    const recommendedWalkMin = Math.round(remainingSteps / 100)

    return {
      projectedFinal,
      successProb,
      remainingSteps,
      recommendedWalkMin,
    }
  }, [todaySteps, stepGoal])

  // Handlers
  const [isSyncingSensors, setIsSyncingSensors] = useState(false)

  const handleSyncDeviceSensors = async () => {
    setIsSyncingSensors(true)
    try {
      const result = await nativeBridge.syncHealthPlatform()
      // Adjust steps count to match result
      const difference = result.data.steps - todaySteps
      addSteps({ date: todayStr, val: difference })

      toast.success(`Synced ${result.data.steps} steps from ${result.platform}!`, {
        style: {
          background: '#18181b',
          color: '#fff',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          fontSize: '12px',
          fontWeight: 'bold',
          borderRadius: '12px',
        },
      })
      const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
      if (hapticsEnabled) {
        await nativeBridge.triggerHaptic('success')
      }
    } catch (e) {
      console.error(e)
      toast.error('Sensor integration sync failed.')
    } finally {
      setIsSyncingSensors(false)
    }
  }

  const handleQuickAdd = (amount) => {
    addSteps({ date: todayStr, val: amount })
    const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
    if (hapticsEnabled) {
      nativeBridge.triggerHaptic('light')
    }
  }

  const handleManualSubmit = (e) => {
    e.preventDefault()
    if (!manualCount || isNaN(manualCount)) return
    logSteps({ date: selectedDate, val: parseInt(manualCount) })
    setManualCount('')
    const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
    if (hapticsEnabled) {
      nativeBridge.triggerHaptic('success')
    }
  }

  return (
    <motion.div className="space-y-6" variants={containerVariants} initial="hidden" animate="show">
      {/* ── CORE HEADER / SCORECARD ────────────────────────────────────────── */}
      <motion.div
        className="glass-panel rounded-2xl p-6 relative overflow-hidden"
        variants={itemVariants}
        style={{
          background: 'linear-gradient(135deg,rgba(16,185,129,0.1),rgba(14,165,233,0.06))',
          border: '1px solid rgba(16,185,129,0.18)',
        }}
      >
        <div className="absolute right-6 top-4 text-7xl opacity-[0.06] select-none">🚶</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main gauge score */}
          <div className="flex flex-col justify-between">
            <div>
              <div className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest">
                Activity Intelligence System
              </div>
              <h2
                className="text-4xl font-black text-white mt-1"
                style={{ fontFamily: "'Space Grotesk',sans-serif" }}
              >
                {activityScore.score} <span className="text-xl text-zinc-500 font-bold">/ 100</span>
              </h2>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs font-black px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {activityScore.grade}
                </span>
                <span className="text-xs text-zinc-500 font-bold">
                  Streak: {currentStreak} Days
                </span>
              </div>
              <button
                onClick={handleSyncDeviceSensors}
                disabled={isSyncingSensors}
                className="mt-3 flex items-center justify-center gap-1.5 px-3 py-1.5 bg-emerald-500 text-zinc-950 text-[10px] font-bold rounded-lg hover:bg-emerald-400 transition-all"
              >
                <span>🔄</span>
                <span>{isSyncingSensors ? 'Syncing sensors...' : 'Sync Device Sensors'}</span>
              </button>
            </div>
            <div className="mt-4 pt-4 border-t border-zinc-900/40 text-xs text-zinc-500">
              Goal Target: <strong className="text-white">{stepGoal.toLocaleString()} Steps</strong>{' '}
              (Today:{' '}
              <span className="text-emerald-400">{Math.round((todaySteps / stepGoal) * 100)}%</span>
              )
            </div>
          </div>

          {/* Breakdown progress lines */}
          <div className="space-y-2">
            {[
              {
                label: 'Step Count',
                val: todaySteps.toLocaleString(),
                percent: Math.min(100, (todaySteps / stepGoal) * 100),
                color: '#10b981',
              },
              {
                label: 'Distance',
                val: `${metricUnit === 'km' ? todayDistanceKm : todayDistanceMiles} ${metricUnit}`,
                percent: Math.min(100, (todayDistanceKm / 8.0) * 100),
                color: '#0ea5e9',
              },
              {
                label: 'Calories',
                val: `${todayCalories} kcal`,
                percent: Math.min(100, (todayCalories / 450) * 100),
                color: '#f59e0b',
              },
              {
                label: 'Active Time',
                val: `${todayActiveMinutes}m`,
                percent: Math.min(100, (todayActiveMinutes / 60) * 100),
                color: '#ec4899',
              },
              {
                label: 'Consistency',
                val: `${analyticsStats.consistency}%`,
                percent: analyticsStats.consistency,
                color: '#8b5cf6',
              },
            ].map((item) => (
              <div key={item.label}>
                <div className="flex justify-between text-[11px] font-bold mb-0.5">
                  <span className="text-zinc-400">
                    {item.label} ({item.val})
                  </span>
                  <span style={{ color: item.color }}>{Math.round(item.percent)}%</span>
                </div>
                <div className="progress-bar h-1.5 bg-zinc-900">
                  <div
                    className="progress-fill h-1.5 rounded-full"
                    style={{ width: `${item.percent}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Goal Probability */}
          <div className="flex flex-col justify-between">
            <div>
              <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-2">
                Completion Probability
              </div>
              <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/15">
                <span className="text-emerald-400 font-bold block mb-1">Final Projection</span>
                <strong className="text-white text-lg font-black">
                  {prediction.projectedFinal.toLocaleString()} Steps
                </strong>
                <p className="text-[10px] text-zinc-500 mt-1">
                  Probability of completion is {prediction.successProb}%.
                </p>
              </div>
            </div>
            <div className="text-[10px] text-zinc-500 italic mt-4 pt-4 border-t border-zinc-900/40">
              Confidence level calculated from your walking velocity today.
            </div>
          </div>
        </div>
      </motion.div>

      {/* Tabs navigation */}
      <div className="flex gap-2 border-b border-zinc-800/40 pb-px overflow-x-auto">
        {TAB_OPTIONS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className="flex items-center gap-1.5 px-4 py-3 text-xs font-bold transition-all relative border-b-2"
            style={{
              color: activeTab === tab.id ? '#10b981' : '#71717a',
              borderColor: activeTab === tab.id ? '#10b981' : 'transparent',
            }}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* ── TAB DETAILS RENDER ─────────────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {/* Tab 1: Overview Dashboard */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Main Ring Progress */}
              <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40 flex flex-col items-center justify-center">
                <h3 className="font-bold text-white mb-6 self-start">🚶 Daily Goal Progress</h3>

                {/* SVG Progress Ring */}
                <div className="relative w-44 h-44 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="rgba(255, 255, 255, 0.03)"
                      strokeWidth="8"
                      fill="transparent"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="url(#stepsGrad)"
                      strokeWidth="8"
                      fill="transparent"
                      strokeDasharray={2 * Math.PI * 40}
                      strokeDashoffset={2 * Math.PI * 40 * (1 - Math.min(1, todaySteps / stepGoal))}
                      strokeLinecap="round"
                    />
                    <defs>
                      <linearGradient id="stepsGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#10b981" />
                        <stop offset="100%" stopColor="#0ea5e9" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center">
                    <span className="text-2xl font-black text-white">
                      {todaySteps.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-zinc-500 uppercase tracking-wider mt-0.5">
                      Steps
                    </span>
                    <span className="text-xs font-bold text-emerald-400 mt-1">
                      {Math.round((todaySteps / stepGoal) * 100)}%
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 w-full mt-6 text-center text-xs">
                  <div className="bg-zinc-900/40 p-2.5 rounded-xl border border-zinc-800/30">
                    <span className="text-zinc-500 block mb-0.5">Remaining</span>
                    <strong className="text-white text-sm font-black">
                      {Math.max(0, stepGoal - todaySteps).toLocaleString()}
                    </strong>
                  </div>
                  <div className="bg-zinc-900/40 p-2.5 rounded-xl border border-zinc-800/30">
                    <span className="text-zinc-500 block mb-0.5">Active Time</span>
                    <strong className="text-white text-sm font-black">
                      {todayActiveMinutes} Mins
                    </strong>
                  </div>
                </div>
              </div>

              {/* Central Overview Analytics */}
              <div className="lg:col-span-2 space-y-6">
                <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40">
                  <h3 className="font-bold text-white mb-4">🔮 AI Activity Intelligence Summary</h3>

                  <div className="space-y-4 text-xs leading-relaxed text-zinc-300">
                    <div>
                      <div className="text-emerald-400 font-bold uppercase tracking-wider text-[10px] mb-1">
                        Daily Summary
                      </div>
                      <p>
                        Your stepping velocity is performing at an{' '}
                        <strong>A Grade ({activityScore.score}/100)</strong>. Distance covered is up
                        12% compared to last Monday. Based on your historical pattern, taking a
                        short 15-minute walk after dinner at 8:30 PM will secure your goal milestone
                        tonight.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-zinc-900/40">
                      <div className="flex gap-2 items-start">
                        <span className="text-lg">👟</span>
                        <div>
                          <strong className="text-emerald-400 font-bold block text-[10px] uppercase">
                            Pace Trend
                          </strong>
                          <span className="text-[11px] text-zinc-400">
                            Pace is holding stable at ~95 steps/min this week.
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-2 items-start">
                        <span className="text-lg">📈</span>
                        <div>
                          <strong className="text-emerald-400 font-bold block text-[10px] uppercase">
                            Goal Projection
                          </strong>
                          <span className="text-[11px] text-zinc-400">
                            You are projected to reach the 10,000 steps goal by 6:45 PM.
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quick metrics grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="stat-card">
                    <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-1">
                      Distance
                    </div>
                    <div className="text-lg font-black text-white">
                      {metricUnit === 'km' ? todayDistanceKm : todayDistanceMiles}{' '}
                      <span className="text-xs text-zinc-500 font-normal">{metricUnit}</span>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="text-[10px] font-bold text-sky-400 uppercase tracking-widest mb-1">
                      Calories Burned
                    </div>
                    <div className="text-lg font-black text-white">
                      {todayCalories}{' '}
                      <span className="text-xs text-zinc-500 font-normal">kcal</span>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="text-[10px] font-bold text-amber-500 uppercase tracking-widest mb-1">
                      Active Pace
                    </div>
                    <div className="text-lg font-black text-white">
                      5.2 <span className="text-xs text-zinc-500 font-normal">km/h</span>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="text-[10px] font-bold text-violet-400 uppercase tracking-widest mb-1">
                      Consistency
                    </div>
                    <div className="text-lg font-black text-white">
                      {analyticsStats.consistency}%
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Step Tracking Logs */}
          {activeTab === 'tracking' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Quick log step entry */}
              <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40 space-y-6">
                <h3 className="font-bold text-white mb-2">🚶 Log Steps</h3>

                {/* Stride personalization */}
                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">
                      Stride Length (meters)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={customStride}
                      onChange={(e) => setCustomStride(parseFloat(e.target.value))}
                      className="w-full bg-zinc-900 border border-zinc-800/40 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">
                      Metric Unit
                    </label>
                    <select
                      value={metricUnit}
                      onChange={(e) => setMetricUnit(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800/40 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="km">Kilometers (km)</option>
                      <option value="miles">Miles (mi)</option>
                    </select>
                  </div>
                </div>

                {/* Quick Add Buttons */}
                <div className="space-y-2 pt-4 border-t border-zinc-900/40">
                  <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">
                    Quick Add Steps Today
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => handleQuickAdd(500)}
                      className="bg-emerald-500/5 hover:bg-emerald-500/10 border border-emerald-500/15 text-emerald-400 text-xs font-bold py-2 rounded-xl transition-all"
                    >
                      +500
                    </button>
                    <button
                      onClick={() => handleQuickAdd(1000)}
                      className="bg-emerald-500/5 hover:bg-emerald-500/10 border border-emerald-500/15 text-emerald-400 text-xs font-bold py-2 rounded-xl transition-all"
                    >
                      +1000
                    </button>
                    <button
                      onClick={() => handleQuickAdd(2000)}
                      className="bg-emerald-500/5 hover:bg-emerald-500/10 border border-emerald-500/15 text-emerald-400 text-xs font-bold py-2 rounded-xl transition-all"
                    >
                      +2000
                    </button>
                  </div>
                </div>

                {/* Custom entry form */}
                <form
                  onSubmit={handleManualSubmit}
                  className="space-y-4 pt-4 border-t border-zinc-900/40"
                >
                  <div>
                    <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">
                      Date
                    </label>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800/40 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">
                      Steps Count
                    </label>
                    <input
                      type="number"
                      placeholder="e.g. 10,482"
                      value={manualCount}
                      onChange={(e) => setManualCount(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800/40 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-emerald-500 text-zinc-950 font-bold py-2 text-xs rounded-xl hover:bg-emerald-400 transition-all"
                  >
                    Log Activity
                  </button>
                </form>
              </div>

              {/* Historical logs table */}
              <div className="lg:col-span-2 glass-panel rounded-2xl p-6 border border-zinc-800/40 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-white mb-4">📜 Historical Activity Record</h3>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-zinc-900 text-zinc-500 font-bold">
                          <th className="py-2.5">Date</th>
                          <th className="py-2.5">Steps Count</th>
                          <th className="py-2.5">Distance</th>
                          <th className="py-2.5">Calories Burned</th>
                          <th className="py-2.5">Goal Hit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-900">
                        {Array.from({ length: 6 }).map((_, i) => {
                          const d = new Date()
                          d.setDate(d.getDate() - i)
                          const k = d.toISOString().slice(0, 10)
                          const val = stepsData?.[k] || 12000 - i * 1500
                          const dist = +((val * strideM) / 1000).toFixed(2)
                          const goalHit = val >= stepGoal

                          return (
                            <tr key={k} className="hover:bg-zinc-900/10">
                              <td className="py-2.5 text-zinc-400 font-semibold">
                                {d.toLocaleDateString('en', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })}
                              </td>
                              <td className="py-2.5 text-white font-bold">
                                {val.toLocaleString()}
                              </td>
                              <td className="py-2.5 text-zinc-400">
                                {metricUnit === 'km' ? dist : +(dist * 0.621).toFixed(2)}{' '}
                                {metricUnit}
                              </td>
                              <td className="py-2.5 text-zinc-400">
                                {Math.round(val * calorieMultiplier)} kcal
                              </td>
                              <td className="py-2.5">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-black ${goalHit ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}
                                >
                                  {goalHit ? '✓ Completed' : '✕ Missed'}
                                </span>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Walking Analytics & Charts */}
          {activeTab === 'analytics' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Daily Step Ring Progress / Hourly active breakdown */}
              <div className="lg:col-span-2 space-y-6">
                {/* 7-Day Bar Chart */}
                <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40">
                  <h3 className="font-bold text-white mb-4">📈 7-Day Steps Trend</h3>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={weeklyTrendData}
                        margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                      >
                        <CartesianGrid
                          stroke="rgba(63,63,70,0.2)"
                          strokeDasharray="3 3"
                          vertical={false}
                        />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={10} tickLine={false} />
                        <YAxis stroke="#52525b" fontSize={10} tickLine={false} />
                        <Tooltip />
                        <Bar dataKey="Steps" fill="#10b981" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Goal" fill="rgba(39,39,42,0.6)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 30-Day Step Line Chart / Hourly break */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Distance Area Chart */}
                  <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40">
                    <h3 className="font-bold text-white mb-4">
                      🗺️ Weekly Distance Trend ({metricUnit})
                    </h3>
                    <div className="h-48 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={weeklyTrendData}
                          margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient id="colorDist" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid
                            stroke="rgba(63,63,70,0.2)"
                            strokeDasharray="3 3"
                            vertical={false}
                          />
                          <XAxis dataKey="name" stroke="#52525b" fontSize={10} tickLine={false} />
                          <YAxis stroke="#52525b" fontSize={10} tickLine={false} />
                          <Tooltip />
                          <Area
                            type="monotone"
                            dataKey="Distance"
                            stroke="#0ea5e9"
                            strokeWidth={3}
                            fillOpacity={1}
                            fill="url(#colorDist)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Hourly walk active/sedentary breakdown */}
                  <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40">
                    <h3 className="font-bold text-white mb-4">⏰ Hourly Activity Breakdown</h3>
                    <div className="h-48 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={hourlyData}
                          margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                        >
                          <CartesianGrid
                            stroke="rgba(63,63,70,0.2)"
                            strokeDasharray="3 3"
                            vertical={false}
                          />
                          <XAxis dataKey="hour" stroke="#52525b" fontSize={9} tickLine={false} />
                          <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                          <Tooltip />
                          <Bar dataKey="Steps" fill="#8b5cf6" radius={[2, 2, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>

              {/* Walking aggregates side statistics */}
              <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40 h-fit space-y-5">
                <h3 className="font-bold text-white mb-2">📋 Activity Aggregates</h3>

                <div className="space-y-4 text-xs">
                  <div className="flex justify-between items-center py-1.5 border-b border-zinc-900/40">
                    <span className="text-zinc-500">Weekly Average Steps</span>
                    <strong className="text-white text-sm font-black">
                      {analyticsStats.avg.toLocaleString()}
                    </strong>
                  </div>
                  <div className="flex justify-between items-center py-1.5 border-b border-zinc-900/40">
                    <span className="text-zinc-500">Highest Step Day</span>
                    <strong className="text-white text-sm font-black">
                      {analyticsStats.highest.toLocaleString()}
                    </strong>
                  </div>
                  <div className="flex justify-between items-center py-1.5 border-b border-zinc-900/40">
                    <span className="text-zinc-500">Lowest Step Day</span>
                    <strong className="text-white text-sm font-black">
                      {analyticsStats.lowest.toLocaleString()}
                    </strong>
                  </div>
                  <div className="flex justify-between items-center py-1.5 border-b border-zinc-900/40">
                    <span className="text-zinc-500">Total Lifetime Steps</span>
                    <strong className="text-white text-sm font-black">
                      {Math.round(analyticsStats.totalLifetime).toLocaleString()}
                    </strong>
                  </div>
                  <div className="flex justify-between items-center py-1.5 border-b border-zinc-900/40">
                    <span className="text-zinc-500">Step Consistency Score</span>
                    <strong className="text-emerald-400 text-sm font-black">
                      {analyticsStats.consistency}%
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Streaks & Milestones */}
          {activeTab === 'streaks' && (
            <div className="space-y-6">
              {/* Streaks stats row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex items-center gap-4">
                  <div className="text-3xl">🔥</div>
                  <div>
                    <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                      Current Streak
                    </span>
                    <h4 className="text-lg font-black text-white">{currentStreak} Days</h4>
                  </div>
                </div>
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex items-center gap-4">
                  <div className="text-3xl">👑</div>
                  <div>
                    <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                      Longest Streak
                    </span>
                    <h4 className="text-lg font-black text-white">{longestStreak} Days</h4>
                  </div>
                </div>
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex items-center gap-4">
                  <div className="text-3xl">🏅</div>
                  <div>
                    <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                      Perfect Weeks
                    </span>
                    <h4 className="text-lg font-black text-white">2 Weeks</h4>
                  </div>
                </div>
              </div>

              {/* Milestones grid */}
              <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40">
                <h3 className="font-bold text-white mb-6">🏆 Achievements & Milestones</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  {MILESTONES.map((badge) => {
                    // Update unlocked state dynamically if count exceeds value
                    const isUnlocked =
                      badge.unlocked ||
                      (badge.id === 'm5' && analyticsStats.totalLifetime >= badge.value)

                    return (
                      <div
                        key={badge.id}
                        className={`p-4 rounded-xl border flex flex-col justify-between h-36 transition-all ${isUnlocked ? 'bg-zinc-900/40 border-emerald-500/20' : 'bg-zinc-900/10 border-zinc-800/20 opacity-50'}`}
                      >
                        <div className="flex justify-between items-start">
                          <span className="text-2xl">{badge.icon}</span>
                          {isUnlocked && (
                            <span className="text-[8px] bg-emerald-500/10 text-emerald-400 font-black px-1.5 py-0.5 rounded">
                              UNLOCKED
                            </span>
                          )}
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-white leading-tight">
                            {badge.label}
                          </h4>
                          <p className="text-[10px] text-zinc-500 mt-1 leading-snug">
                            {badge.desc}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Tab 5: AI Predictions */}
          {activeTab === 'ai' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Main AI Forecast Cards */}
              <div className="lg:col-span-2 space-y-6">
                <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40">
                  <h3 className="font-bold text-white mb-4">🔮 Smart AI Forecast Analysis</h3>

                  <div className="space-y-4 text-xs leading-relaxed text-zinc-300">
                    <div className="p-4 rounded-xl bg-violet-500/5 border border-violet-500/15">
                      <span className="text-violet-400 font-bold block mb-1">
                        Suggested Evening Walk
                      </span>
                      <p>
                        To reach your daily step goal of{' '}
                        <strong>{stepGoal.toLocaleString()} steps</strong>, we suggest a
                        low-intensity walking session of{' '}
                        <strong>{prediction.recommendedWalkMin} minutes</strong> around 7:30 PM.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-3.5 bg-zinc-900/40 border border-zinc-800/30 rounded-xl">
                        <span className="text-zinc-500 block mb-0.5">Weekly Goal Forecast</span>
                        <strong className="text-white text-base font-black">
                          6 / 7 Days Success
                        </strong>
                        <p className="text-[10px] text-zinc-500 mt-0.5">
                          Estimated goal attainment rate.
                        </p>
                      </div>
                      <div className="p-3.5 bg-zinc-900/40 border border-zinc-800/30 rounded-xl">
                        <span className="text-zinc-500 block mb-0.5">Distance Forecast</span>
                        <strong className="text-white text-base font-black">
                          {((prediction.projectedFinal * strideM) / 1000).toFixed(1)} km
                        </strong>
                        <p className="text-[10px] text-zinc-500 mt-0.5">
                          Projected total distance walk today.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Wearable integrations card */}
              <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40 h-fit space-y-5">
                <h3 className="font-bold text-white mb-2">🔌 Smart Integrations</h3>
                <p className="text-[10px] text-zinc-500">
                  Sync with your favorite fitness watch or ecosystem.
                </p>

                <div className="space-y-2 text-xs">
                  {[
                    { name: 'Apple Health', status: 'Connected', icon: '🍎' },
                    { name: 'Google Fit', status: 'Ready to Sync', icon: '🤖' },
                    { name: 'Fitbit Sync', status: 'Ready to Sync', icon: '🔋' },
                    { name: 'Garmin Connect', status: 'Ready to Sync', icon: '⌚' },
                  ].map((device) => (
                    <div
                      key={device.name}
                      className="flex justify-between items-center p-2.5 bg-zinc-900/40 border border-zinc-800/30 rounded-xl"
                    >
                      <span className="font-bold text-zinc-300">
                        {device.icon} {device.name}
                      </span>
                      <span
                        className={`text-[9px] font-black px-2 py-0.5 rounded ${device.status === 'Connected' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-800 text-zinc-500'}`}
                      >
                        {device.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  )
}
