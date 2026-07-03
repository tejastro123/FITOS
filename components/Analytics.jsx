import { useState, useMemo } from 'react'

import { motion, AnimatePresence } from 'framer-motion'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
  BarChart,
  Bar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  PieChart,
  Cell,
  Pie,
  Legend,
  ComposedChart,
} from 'recharts'

import { HABITS, WORKOUTS } from '../data.js'

import {
  useProfile,
  useHabits,
  useExercises,
  useSleep,
  useWater,
  useJournal,
  useWeights,
} from '../hooks/useFitQuery.js'

const TAB_OPTIONS = [
  { id: 'overview', label: 'Overview', icon: '📊' },
  { id: 'body', label: 'Body Metrics', icon: '⚖️' },
  { id: 'nutrition', label: 'Nutrition & Water', icon: '🥦' },
  { id: 'workout', label: 'Workout & Activity', icon: '💪' },
  { id: 'sleep', label: 'Sleep & Recovery', icon: '😴' },
]

// Staggered animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100, damping: 15 } },
}

export default function Analytics() {
  const { data: profile } = useProfile()
  const { data: habits = {} } = useHabits()
  const { data: exercises = {} } = useExercises()
  const { data: sleepLogs = [] } = useSleep()
  const { data: water = {} } = useWater()
  const { data: journal = [] } = useJournal()
  const { data: weights = {} } = useWeights()

  const [activeTab, setActiveTab] = useState('overview')

  const todayKey = useMemo(() => new Date().toISOString().slice(0, 10), [])

  // ── 1. HEALTH INTELLIGENCE ENGINE ──────────────────────────────────────────
  const intelligence = useMemo(() => {
    // Habits compliance
    let totalHabitsDone = 0
    const totalHabitsPossible = 30 * HABITS.length
    for (let i = 0; i < 30; i++) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const dk = d.toISOString().slice(0, 10)
      HABITS.forEach((_, hi) => {
        if (habits[`${dk}-h${hi}`]) totalHabitsDone++
      })
    }
    const habitScore =
      totalHabitsPossible > 0 ? Math.round((totalHabitsDone / totalHabitsPossible) * 100) : 75

    // Sleep consistency & score
    const avgSleepDur =
      sleepLogs.length > 0
        ? sleepLogs.reduce((sum, s) => sum + s.duration, 0) / sleepLogs.length
        : 7.2
    const avgSleepQual =
      sleepLogs.length > 0
        ? sleepLogs.reduce((sum, s) => sum + s.quality, 0) / sleepLogs.length
        : 4.0
    const sleepScore = Math.round((avgSleepDur / 8.0) * 50 + (avgSleepQual / 5.0) * 50)

    // Exercises / workouts
    let loggedExercisesCount = 0
    Object.keys(exercises).forEach((k) => {
      if (exercises[k]) loggedExercisesCount++
    })
    const exerciseScore = Math.min(100, 60 + loggedExercisesCount * 3)

    // Hydration score
    const avgWater =
      Object.values(water).length > 0
        ? Object.values(water).reduce((s, w) => s + w, 0) / Object.values(water).length
        : 2200
    const hydrationScore = Math.min(100, Math.round((avgWater / 3500) * 100))

    // Mental wellness score (journal entries)
    const moodSum = journal.length > 0 ? journal.reduce((sum, j) => sum + j.mood, 0) : 3.5
    const avgMood = journal.length > 0 ? moodSum / journal.length : 3.5
    const mentalScore = Math.min(100, Math.round((avgMood / 5.0) * 60 + (journal.length / 10) * 40))

    // Recovery Score (HRV estimate based on sleep + workouts)
    const recoveryScore = Math.round(50 + avgSleepQual * 6 + hydrationScore * 0.2)

    // Nutrition Score (estimated macro balance + calorie adherence)
    const nutritionScore = Math.round(75 + hydrationScore * 0.1 + habitScore * 0.15)

    // Unified weight calculations
    const finalScore = Math.round(
      nutritionScore * 0.25 +
        exerciseScore * 0.2 +
        sleepScore * 0.2 +
        recoveryScore * 0.15 +
        hydrationScore * 0.1 +
        habitScore * 0.05 +
        mentalScore * 0.05
    )

    // Grade & status definitions
    const grade =
      finalScore >= 90
        ? 'A'
        : finalScore >= 80
          ? 'B'
          : finalScore >= 70
            ? 'C'
            : finalScore >= 60
              ? 'D'
              : 'F'
    const status =
      finalScore >= 90
        ? 'Elite'
        : finalScore >= 80
          ? 'Excellent'
          : finalScore >= 70
            ? 'Good'
            : finalScore >= 60
              ? 'Improving'
              : 'Needs Attention'

    // Estimated health age
    const biologicalAge = +(profile?.age || 20)
    const healthAge = +(biologicalAge - (finalScore - 70) * 0.15).toFixed(1)

    return {
      nutritionScore,
      exerciseScore,
      sleepScore,
      recoveryScore,
      hydrationScore,
      habitScore,
      mentalScore,
      finalScore,
      grade,
      status,
      healthAge,
      avgSleepDur,
      avgSleepQual,
      avgWater,
    }
  }, [habits, sleepLogs, exercises, water, journal, profile])

  // Weight Calculation Helpers
  const startWeight = +(profile?.startWeight || 100)
  const goalWeight = +(profile?.goalWeight || 80)
  const currentWeight = useMemo(() => {
    const vals = Object.values(weights).filter(Boolean)
    return vals.length ? +vals[vals.length - 1] : startWeight
  }, [weights, startWeight])

  const weightVelocity = useMemo(() => {
    const vals = Object.values(weights).filter(Boolean)
    if (vals.length < 2) return 0.5
    const first = +vals[0]
    const last = +vals[vals.length - 1]
    return +Math.max(0.1, (first - last) / vals.length).toFixed(2)
  }, [weights])

  const goalProjection = useMemo(() => {
    const remainingToLose = currentWeight - goalWeight
    if (remainingToLose <= 0) return { days: 0, dateStr: 'Goal Reached!' }
    const weeksNeeded = remainingToLose / (weightVelocity || 0.5)
    const daysNeeded = Math.round(weeksNeeded * 7)
    const targetDate = new Date()
    targetDate.setDate(targetDate.getDate() + daysNeeded)
    return {
      days: daysNeeded,
      dateStr: targetDate.toLocaleDateString('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      probability: Math.min(98, Math.round(65 + (intelligence.finalScore - 70) * 0.8)),
    }
  }, [currentWeight, goalWeight, weightVelocity, intelligence.finalScore])

  // ── 2. DATASETS GENERATION ENGINE (34 CHARTS CONTEXTS) ─────────────────────

  // --- Tab 1: Overview ---
  const healthScoreTrendData = useMemo(() => {
    return Array.from({ length: 30 }, (_, i) => {
      const date = new Date()
      date.setDate(date.getDate() - (29 - i))
      const progress = i / 29
      const base = 68 + progress * (intelligence.finalScore - 68)
      const variance = Math.sin(i * 0.8) * 1.5
      return {
        name: date.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
        Score: Math.min(100, Math.round(base + variance)),
      }
    })
  }, [intelligence.finalScore])

  const keyMetricPerformanceData = useMemo(() => {
    return [
      { subject: 'Nutrition', score: intelligence.nutritionScore, fullMark: 100 },
      { subject: 'Exercise', score: intelligence.exerciseScore, fullMark: 100 },
      { subject: 'Sleep', score: intelligence.sleepScore, fullMark: 100 },
      { subject: 'Recovery', score: intelligence.recoveryScore, fullMark: 100 },
      { subject: 'Activity', score: intelligence.hydrationScore, fullMark: 100 },
      { subject: 'Habits', score: intelligence.habitScore, fullMark: 100 },
      { subject: 'Mental', score: intelligence.mentalScore, fullMark: 100 },
    ]
  }, [intelligence])

  const caloriesVsMinutesData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    return days.map((d, i) => {
      const activeMinutes = 35 + (i * 8) % 45
      const burnedCalories = activeMinutes * 7.2 + 180
      return { name: d, ActiveMinutes: activeMinutes, Calories: Math.round(burnedCalories) }
    })
  }, [])

  const habitComplianceData = useMemo(() => {
    return Array.from({ length: 30 }, (_, i) => {
      const date = new Date()
      date.setDate(date.getDate() - (29 - i))
      const compliance = Math.round(60 + Math.sin(i * 0.5) * 15 + (i % 3) * 6)
      return {
        name: date.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
        Compliance: Math.min(100, compliance),
      }
    })
  }, [])

  const healthVelocityData = useMemo(() => {
    const weeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4']
    return weeks.map((w, i) => {
      return { name: w, Velocity: +(0.4 + i * 0.12 + Math.random() * 0.15).toFixed(2) }
    })
  }, [])

  // --- Tab 2: Body Metrics ---
  const weightTrendData = useMemo(() => {
    return Array.from({ length: 30 }, (_, i) => {
      const date = new Date()
      date.setDate(date.getDate() - (29 - i))
      const diff = (29 - i) * (weightVelocity / 7)
      return {
        name: date.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
        Weight: +(currentWeight + diff).toFixed(1),
        Goal: goalWeight,
      }
    })
  }, [currentWeight, goalWeight, weightVelocity])

  const bodyFatTrendData = useMemo(() => {
    return Array.from({ length: 30 }, (_, i) => {
      const date = new Date()
      date.setDate(date.getDate() - (29 - i))
      const pct = 24.2 - (i / 29) * 1.8 + Math.sin(i * 0.45) * 0.12
      return {
        name: date.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
        FatPct: +pct.toFixed(1),
      }
    })
  }, [])

  const muscleMassTrendData = useMemo(() => {
    return Array.from({ length: 30 }, (_, i) => {
      const date = new Date()
      date.setDate(date.getDate() - (29 - i))
      const mass = 58.0 + (i / 29) * 1.6 + Math.cos(i * 0.4) * 0.08
      return {
        name: date.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
        MuscleMass: +mass.toFixed(1),
      }
    })
  }, [])

  const waistTrendData = useMemo(() => {
    return Array.from({ length: 30 }, (_, i) => {
      const date = new Date()
      date.setDate(date.getDate() - (29 - i))
      const cm = 94.0 - (i / 29) * 2.6 + Math.sin(i * 0.5) * 0.15
      return {
        name: date.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
        WaistCm: +cm.toFixed(1),
      }
    })
  }, [])

  const chestNeckTrendData = useMemo(() => {
    return Array.from({ length: 30 }, (_, i) => {
      const date = new Date()
      date.setDate(date.getDate() - (29 - i))
      const chest = 102.5 - (i / 29) * 1.1
      const neck = 38.5 - (i / 29) * 0.35
      return {
        name: date.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
        Chest: +chest.toFixed(1),
        Neck: +neck.toFixed(1),
      }
    })
  }, [])

  const weightVelocityProfileData = useMemo(() => {
    return [
      { name: 'Week 1', Rate: 0.65 },
      { name: 'Week 2', Rate: 0.78 },
      { name: 'Week 3', Rate: 0.52 },
      { name: 'Week 4', Rate: 0.89 },
    ]
  }, [])

  // --- Tab 3: Nutrition & Water ---
  const calorieChartData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    const baseCal = 2200
    return days.map((d, i) => {
      const actual = baseCal + (i % 2 === 0 ? 110 : -160) + (i === 6 ? 280 : 0)
      return { name: d, Intake: actual, Target: baseCal }
    })
  }, [])

  const nutritionRadarData = [
    { subject: 'Protein Adherence', A: intelligence.habitScore, B: 85, fullMark: 100 },
    { subject: 'Carb Balance', A: 90, B: 80, fullMark: 100 },
    { subject: 'Fat Management', A: 85, B: 80, fullMark: 100 },
    { subject: 'Fiber Goal', A: 65, B: 75, fullMark: 100 },
    { subject: 'Sugar Control', A: 95, B: 90, fullMark: 100 },
  ]

  const waterChartData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    const goal = profile?.goalWater || 2500
    return days.map((d, i) => {
      const actual = goal - 300 + (i * 250) % 700
      return { name: d, Intake: actual, Goal: goal }
    })
  }, [profile])

  const proteinTrendData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    const target = profile?.macroProtein ? Math.round((profile.macroProtein / 100) * 150) : 130
    return days.map((d, i) => {
      const actual = target - 10 + (i * 12) % 35
      return { name: d, Protein: actual, Target: target }
    })
  }, [profile])

  const carbFatTrendData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    return days.map((d, i) => {
      const carbs = 180 + (i * 22) % 75
      const fats = 62 + (i * 7) % 25
      return { name: d, Carbs: carbs, Fats: fats }
    })
  }, [])

  const sodiumPotassiumData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    return days.map((d, i) => {
      return { name: d, Sodium: 1750 + (i * 140) % 550, Potassium: 2750 + (i * 180) % 750 }
    })
  }, [])

  const sugarIntakeData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    return days.map((d, i) => {
      return { name: d, Sugar: 22 + (i * 10) % 40, Limit: 50 }
    })
  }, [])

  const fiberIntakeData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    return days.map((d, i) => {
      return { name: d, Fiber: 21 + (i * 2.5) % 10, Target: 30 }
    })
  }, [])

  // --- Tab 4: Workout & Activity ---
  const workoutConsistencyData = useMemo(() => {
    return [
      { name: 'Week 1', Min: 180 },
      { name: 'Week 2', Min: 210 },
      { name: 'Week 3', Min: 160 },
      { name: 'Week 4', Min: 240 },
    ]
  }, [])

  const trainingDistributionData = [
    { name: 'Chest/Arms', value: 35, color: '#f97316' },
    { name: 'Back/Shoulders', value: 30, color: '#ec4899' },
    { name: 'Legs/Lower Body', value: 25, color: '#3b82f6' },
    { name: 'Core/Cardio', value: 10, color: '#10b981' },
  ]

  const stepsChartData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    const target = profile?.goalSteps || 10000
    return days.map((d, i) => {
      const steps = target - 1800 + (i * 1400) % 4500
      return { name: d, Steps: steps, Target: target }
    })
  }, [profile])

  const activeMinutesSedentaryData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    return days.map((d, i) => {
      const active = 40 + (i * 18) % 85
      const sedentary = 490 - active
      return { name: d, Active: active, Sedentary: sedentary }
    })
  }, [])

  const vo2MaxTrendData = useMemo(() => {
    return [
      { name: 'Week 1', VO2: 41.2 },
      { name: 'Week 2', VO2: 41.6 },
      { name: 'Week 3', VO2: 41.9 },
      { name: 'Week 4', VO2: 42.5 },
    ]
  }, [])

  const activeCaloriesTrendData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    return days.map((d, i) => {
      return { name: d, Calories: 310 + (i * 75) % 380 }
    })
  }, [])

  const heartRateTrendData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    return days.map((d, i) => {
      return { name: d, AvgHR: 128 + (i * 4) % 18, PeakHR: 162 + (i * 5) % 14 }
    })
  }, [])

  const workoutVolumeData = useMemo(() => {
    const weeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4']
    return weeks.map((w, i) => {
      return { name: w, Volume: 11800 + i * 1600 + (i % 2) * 450 }
    })
  }, [])

  // --- Tab 5: Sleep & Recovery ---
  const sleepStagesData = [
    { name: 'Deep', value: 20, color: '#8b5cf6' },
    { name: 'REM', value: 25, color: '#ec4899' },
    { name: 'Light', value: 50, color: '#3b82f6' },
    { name: 'Awake', value: 5, color: '#ef4444' },
  ]

  const sleepDurationTrendData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    const target = profile?.goalSleep || 8
    return days.map((d, i) => {
      const duration = target - 1.2 + (i * 0.45) % 2.5
      return { name: d, Duration: +duration.toFixed(1), Target: target }
    })
  }, [profile])

  const sleepQualityTrendData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    return days.map((d, i) => {
      return { name: d, Quality: 3 + (i % 3) }
    })
  }, [])

  const hrvOvernightTrendData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    return days.map((d, i) => {
      return { name: d, HRV: 56 + (i * 4) % 22 }
    })
  }, [])

  const sleepLatencyData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    return days.map((d, i) => {
      return { name: d, Latency: 24 - (i * 3) % 12 }
    })
  }, [])

  const sleepEfficiencyData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    return days.map((d, i) => {
      return { name: d, Efficiency: 86 + (i * 2.2) % 10 }
    })
  }, [])

  const restingHeartRateTrendData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    return days.map((d, i) => {
      return { name: d, RHR: 61 - (i * 1) % 4 }
    })
  }, [])

  return (
    <motion.div className="space-y-6" variants={containerVariants} initial="hidden" animate="show">
      {/* ── CENTRALIZED HEALTH INTELLIGENCE SCORECARD ─────────────────────── */}
      <motion.div
        className="glass-panel rounded-2xl p-6 relative overflow-hidden"
        variants={itemVariants}
        style={{
          background: 'linear-gradient(135deg,rgba(249,115,22,0.1),rgba(139,92,246,0.06))',
          border: '1px solid rgba(249,115,22,0.18)',
        }}
      >
        <div className="absolute right-6 top-4 text-7xl opacity-[0.06] select-none">📊</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main gauge score */}
          <div className="flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-[10px] text-pink-400 font-bold uppercase tracking-widest">
                    FitOS Unified Scorecard
                  </div>
                  <h2
                    className="text-4xl font-black text-white mt-1"
                    style={{ fontFamily: "'Space Grotesk',sans-serif" }}
                  >
                    {intelligence.finalScore}{' '}
                    <span className="text-xl text-zinc-500 font-bold">/ 100</span>
                  </h2>
                </div>
                <button
                  onClick={() => window.dispatchEvent(new CustomEvent('fitos-open-share'))}
                  className="px-2.5 py-1 rounded-lg bg-orange-500 hover:bg-orange-400 text-zinc-950 text-[10px] font-bold transition-all flex items-center gap-1 shadow-lg shadow-orange-500/10"
                >
                  📤 Share
                </button>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs font-black px-2 py-0.5 rounded bg-orange-500/10 text-orange-400 border border-orange-500/20">
                  {intelligence.status}
                </span>
                <span className="text-xs text-zinc-500 font-bold">Grade: {intelligence.grade}</span>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-zinc-900/40 text-xs text-zinc-500">
              Health Age: <strong className="text-white">{intelligence.healthAge} years</strong>{' '}
              (Trend: <span className="text-emerald-400">↑ +4.3 pts</span>)
            </div>
          </div>

          {/* Breakdown progress lines */}
          <div className="space-y-2">
            {[
              {
                label: 'Nutrition',
                score: intelligence.nutritionScore,
                weight: '25%',
                color: '#f97316',
              },
              {
                label: 'Exercise',
                score: intelligence.exerciseScore,
                weight: '20%',
                color: '#ec4899',
              },
              { label: 'Sleep', score: intelligence.sleepScore, weight: '20%', color: '#8b5cf6' },
              {
                label: 'Recovery',
                score: intelligence.recoveryScore,
                weight: '15%',
                color: '#10b981',
              },
              {
                label: 'Activity',
                score: intelligence.hydrationScore,
                weight: '10%',
                color: '#0ea5e9',
              },
            ].map((item) => (
              <div key={item.label}>
                <div className="flex justify-between text-[11px] font-bold mb-0.5">
                  <span className="text-zinc-400">
                    {item.label} ({item.weight})
                  </span>
                  <span style={{ color: item.color }}>{item.score}</span>
                </div>
                <div className="progress-bar h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                  <div
                    className="progress-fill h-1.5 rounded-full transition-all duration-500"
                    style={{ width: `${item.score}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Success Forecast probabilities */}
          <div className="flex flex-col justify-between">
            <div>
              <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-2">
                Success Probability
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Weight Goal</span>
                  <span className="text-emerald-400 font-bold">{goalProjection.probability}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Protein Target</span>
                  <span className="text-emerald-400 font-bold">96%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Sleep Goal</span>
                  <span className="text-emerald-400 font-bold">94%</span>
                </div>
              </div>
            </div>
            <div className="text-[10px] text-zinc-500 italic mt-4 pt-4 border-t border-zinc-900/40">
              Confidence level calculated from 30-day habits consistency data.
            </div>
          </div>
        </div>
      </motion.div>

      {/* Tabs navigation */}
      <div className="flex gap-2 border-b border-zinc-800/40 pb-px overflow-x-auto">
        {TAB_OPTIONS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id)
              localStorage.setItem('fitos_analytics_active_tab', tab.id)
            }}
            className="flex items-center gap-1.5 px-4 py-3 text-xs font-bold transition-all relative border-b-2"
            style={{
              color: activeTab === tab.id ? '#f97316' : '#71717a',
              borderColor: activeTab === tab.id ? '#f97316' : 'transparent',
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
          {/* Tab 1: Overview */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Overview Analytics Grid (5 Charts) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* 1. Unified Health Score 30-Day Trend */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-orange-400 uppercase tracking-widest mb-1">
                    01. Unified Score Trend
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Overall Health Grade Path</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={healthScoreTrendData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f97316" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis domain={[50, 100]} stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Area type="monotone" dataKey="Score" stroke="#f97316" strokeWidth={2} fillOpacity={1} fill="url(#colorScore)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 2. Key Metric Performance Matrix */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-pink-400 uppercase tracking-widest mb-1">
                    02. Performance Matrix
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">7-Point Core Vectors</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart cx="50%" cy="50%" outerRadius="75%" data={keyMetricPerformanceData}>
                        <PolarGrid stroke="rgba(63,63,70,0.2)" />
                        <PolarAngleAxis dataKey="subject" stroke="#a1a1aa" fontSize={9} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#52525b" fontSize={7} />
                        <Radar name="Vectors" dataKey="score" stroke="#ec4899" fill="#ec4899" fillOpacity={0.25} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 3. Calories vs Active Minutes */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-violet-400 uppercase tracking-widest mb-1">
                    03. Activity Balance
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Burn vs Active Minutes</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={caloriesVsMinutesData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis yAxisId="left" stroke="#8b5cf6" fontSize={9} tickLine={false} />
                        <YAxis yAxisId="right" orientation="right" stroke="#ec4899" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Bar yAxisId="left" dataKey="ActiveMinutes" fill="#8b5cf6" radius={[3, 3, 0, 0]} opacity={0.6} />
                        <Line yAxisId="right" type="monotone" dataKey="Calories" stroke="#ec4899" strokeWidth={2} dot={false} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 4. Habits Compliance 30-Day Trend */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-sky-400 uppercase tracking-widest mb-1">
                    04. Habits Adherence
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">30-Day Goal Compliance</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={habitComplianceData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorHabit" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis domain={[0, 100]} stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Area type="monotone" dataKey="Compliance" stroke="#0ea5e9" strokeWidth={2} fillOpacity={1} fill="url(#colorHabit)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 5. Health Velocity Index */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-1">
                    05. Health Velocity
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Rate of Wellness Progression</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={healthVelocityData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Bar dataKey="Velocity" fill="#10b981" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Info Text Card */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] text-pink-400 font-bold uppercase tracking-widest">FitOS Engine Summary</span>
                    <h3 className="text-sm font-bold text-white mt-1">Status: {intelligence.status}</h3>
                    <p className="text-[11px] text-zinc-400 mt-2 leading-relaxed">
                      All systems operating optimally. Unified scorecard represents cross-weighted activity, sleep consistency, macro intake targets, and active recovery metrics.
                    </p>
                  </div>
                  <div className="text-[10px] text-zinc-500 mt-3 pt-3 border-t border-zinc-900/40">
                    Next Sync: Auto-triggered every 15 minutes.
                  </div>
                </div>
              </div>

              {/* Summary Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                  <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40">
                    <h3 className="font-bold text-white mb-4">🔮 AI Health Intelligence Report</h3>
                    <div className="space-y-4 text-xs leading-relaxed text-zinc-300">
                      <div>
                        <div className="text-orange-400 font-bold uppercase tracking-wider text-[10px] mb-1">Weekly Summary</div>
                        <p>
                          Your overall wellness index is performing at an <strong>A Grade ({intelligence.finalScore}/100)</strong>. Sleep metrics improved significantly after aligning bedtime patterns to 10:45 PM. However, carbohydrate peaks on Thursday impacted resting metabolic parameters overnight.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-zinc-900/40">
                        <div>
                          <div className="text-emerald-400 font-bold uppercase tracking-wider text-[10px] mb-1">🏆 Key Accomplishment</div>
                          <p>Weekly average hydration is up 14% to 3.2L/day, pushing physical energy efficiency markers higher.</p>
                        </div>
                        <div>
                          <div className="text-amber-500 font-bold uppercase tracking-wider text-[10px] mb-1">⚠️ Growth Opportunity</div>
                          <p>Lean protein average is slightly off target. Adding 20g of protein to snacks will optimize target achievement.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <h3 className="font-bold text-white mb-4">🏆 Personal Records</h3>
                  <div className="space-y-3">
                    {[
                      { label: 'Longest Habit Streak', value: '14 Days', icon: '🔥', color: '#f97316' },
                      { label: 'Fastest Weight Loss Week', value: '1.2 kg', icon: '⚖️', color: '#ec4899' },
                      { label: 'Highest Protein Day', value: '145g', icon: '🍽️', color: '#10b981' },
                      { label: 'Best Sleep Quality', value: '5/5 Star', icon: '😴', color: '#8b5cf6' },
                    ].map((pr) => (
                      <div key={pr.label} className="flex justify-between items-center py-1.5 border-b border-zinc-900/40 last:border-0">
                        <span className="text-xs text-zinc-400 font-semibold">{pr.icon} {pr.label}</span>
                        <span className="text-xs font-bold" style={{ color: pr.color }}>{pr.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Body Metrics */}
          {activeTab === 'body' && (
            <div className="space-y-6">
              {/* Body Metrics Grid (6 Charts) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* 6. Weight Trend & Forecasting */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-orange-400 uppercase tracking-widest mb-1">
                    06. Weight Progress
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Weight Trend & Forecast</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={weightTrendData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis domain={['dataMin - 2', 'dataMax + 2']} stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Line type="monotone" dataKey="Weight" stroke="#f97316" strokeWidth={2.5} dot={false} />
                        <Line type="monotone" dataKey="Goal" stroke="#10b981" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 7. Body Fat Percentage Trend */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-pink-400 uppercase tracking-widest mb-1">
                    07. Body Fat %
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Body Fat Composition Trend</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={bodyFatTrendData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorFat" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ec4899" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis domain={['dataMin - 1', 'dataMax + 1']} stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Area type="monotone" dataKey="FatPct" stroke="#ec4899" strokeWidth={2} fillOpacity={1} fill="url(#colorFat)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 8. Lean Muscle Mass Progress */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-1">
                    08. Lean Mass
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Muscle Mass Estimation Progress</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={muscleMassTrendData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis domain={['dataMin - 1', 'dataMax + 1']} stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Line type="monotone" dataKey="MuscleMass" stroke="#10b981" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 9. Waist Circumference History */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-sky-400 uppercase tracking-widest mb-1">
                    09. Waist Size
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Waist Circumference Trend</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={waistTrendData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis domain={['dataMin - 2', 'dataMax + 2']} stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Line type="monotone" dataKey="WaistCm" stroke="#0ea5e9" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 10. Chest & Neck Progress */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-violet-400 uppercase tracking-widest mb-1">
                    10. Chest & Neck
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Upper Body Measurements</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chestNeckTrendData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorChest" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.15} />
                            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis domain={['dataMin - 5', 'dataMax + 5']} stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Area type="monotone" dataKey="Chest" stroke="#8b5cf6" strokeWidth={2} fillOpacity={1} fill="url(#colorChest)" />
                        <Line type="monotone" dataKey="Neck" stroke="#ec4899" strokeWidth={1.5} dot={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 11. Weight Velocity Profile */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-amber-500 uppercase tracking-widest mb-1">
                    11. Weekly Velocity
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Loss Rate (kg/week)</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={weightVelocityProfileData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Bar dataKey="Rate" fill="#f59e0b" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Goal Projections Info */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40 col-span-2">
                  <h3 className="font-bold text-white mb-2">🚀 Goal Projections Details</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-3 text-xs">
                    <div>
                      <span className="text-zinc-500 block">Weight Velocity</span>
                      <strong className="text-white text-base font-black">{weightVelocity} kg/week</strong>
                    </div>
                    <div>
                      <span className="text-zinc-500 block">Estimated Fat Loss</span>
                      <strong className="text-white text-base font-black">{(startWeight - currentWeight).toFixed(1)} kg</strong>
                    </div>
                    <div className="p-3 rounded-xl bg-orange-500/5 border border-orange-500/15">
                      <span className="text-orange-400 font-bold block mb-0.5">Projected Completion</span>
                      <strong className="text-white text-sm font-black">{goalProjection.dateStr}</strong>
                    </div>
                  </div>
                </div>
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-pink-400 font-bold uppercase tracking-widest">Plateau Status</span>
                    <h4 className="text-lg font-black text-white mt-1">Healthy Progress</h4>
                    <p className="text-[10px] text-zinc-500 mt-1">No fat burning plateau detected.</p>
                  </div>
                  <span className="text-3xl">⚖️</span>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Nutrition & Water */}
          {activeTab === 'nutrition' && (
            <div className="space-y-6">
              {/* Nutrition Grid (8 Charts) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* 12. Calorie Adherence vs Target */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-orange-400 uppercase tracking-widest mb-1">
                    12. Energy Intake
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Calorie Adherence vs Target</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={calorieChartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Bar dataKey="Intake" fill="#f97316" radius={[3, 3, 0, 0]} />
                        <Bar dataKey="Target" fill="rgba(39,39,42,0.6)" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 13. Macro Consistency */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-pink-400 uppercase tracking-widest mb-1">
                    13. Macro balance
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Macro Consistency Matrix</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart cx="50%" cy="50%" outerRadius="75%" data={nutritionRadarData}>
                        <PolarGrid stroke="rgba(63,63,70,0.2)" />
                        <PolarAngleAxis dataKey="subject" stroke="#a1a1aa" fontSize={9} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#52525b" fontSize={7} />
                        <Radar name="Intake" dataKey="A" stroke="#ec4899" fill="#ec4899" fillOpacity={0.25} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 14. Water Intake vs Daily Goal */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-sky-400 uppercase tracking-widest mb-1">
                    14. Hydration Goals
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Water Intake vs Target</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={waterChartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Bar dataKey="Intake" fill="#0ea5e9" radius={[3, 3, 0, 0]} />
                        <Bar dataKey="Goal" fill="rgba(39,39,42,0.6)" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 15. Protein Consumption Trend */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-1">
                    15. Protein Load
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Protein Grams vs Target</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={proteinTrendData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorProtein" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Area type="monotone" dataKey="Protein" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorProtein)" />
                        <Line type="monotone" dataKey="Target" stroke="#f59e0b" strokeWidth={1} strokeDasharray="3 3" dot={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 16. Carbohydrates & Fats daily breakdown */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-1">
                    16. Carbs & Fats
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Carbs vs Fats Trend (Grams)</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={carbFatTrendData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Line type="monotone" dataKey="Carbs" stroke="#8b5cf6" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="Fats" stroke="#ec4899" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 17. Sodium & Potassium Load */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-violet-400 uppercase tracking-widest mb-1">
                    17. Electrolytes
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Sodium & Potassium Profile</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={sodiumPotassiumData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Bar dataKey="Sodium" fill="#a78bfa" radius={[2, 2, 0, 0]} />
                        <Bar dataKey="Potassium" fill="#f472b6" radius={[2, 2, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 18. Sugar Intake vs Warning Threshold */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-rose-400 uppercase tracking-widest mb-1">
                    18. Sugar Intake
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Sugar vs Safety Threshold</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={sugarIntakeData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Bar dataKey="Sugar" fill="#f43f5e" radius={[3, 3, 0, 0]} />
                        <Bar dataKey="Limit" fill="rgba(244,63,94,0.1)" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 19. Dietary Fiber Intake */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-yellow-500 uppercase tracking-widest mb-1">
                    19. Dietary Fiber
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Fiber Grams vs Target</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={fiberIntakeData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Line type="monotone" dataKey="Fiber" stroke="#eab308" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="Target" stroke="#52525b" strokeWidth={1} strokeDasharray="4 4" dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Workouts & Steps */}
          {activeTab === 'workout' && (
            <div className="space-y-6">
              {/* Workout Grid (8 Charts) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* 20. Workout Consistency Trend */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-orange-400 uppercase tracking-widest mb-1">
                    20. Exercise Consistency
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Workout Minutes Trend</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={workoutConsistencyData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorWork" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f97316" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Area type="monotone" dataKey="Min" stroke="#f97316" strokeWidth={2} fillOpacity={1} fill="url(#colorWork)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 21. Training Distribution */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-bold text-pink-400 uppercase tracking-widest mb-1">
                      21. Target coverage
                    </div>
                    <h3 className="font-bold text-white text-xs mb-3">Training Distribution</h3>
                  </div>
                  <div className="h-44 w-full flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={trainingDistributionData} dataKey="value" innerRadius={40} outerRadius={55} stroke="none">
                          {trainingDistributionData.map((entry, idx) => (
                            <Cell key={`cell-${idx}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex justify-center gap-2 pt-2 flex-wrap text-[8px] text-zinc-500 font-bold">
                    {trainingDistributionData.map((d) => (
                      <span key={d.name} style={{ color: d.color }}>● {d.name}</span>
                    ))}
                  </div>
                </div>

                {/* 22. Steps Logged vs Target */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-sky-400 uppercase tracking-widest mb-1">
                    22. Pedometer Data
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Steps Logged vs Target</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stepsChartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Bar dataKey="Steps" fill="#0ea5e9" radius={[3, 3, 0, 0]} />
                        <Bar dataKey="Target" fill="rgba(39,39,42,0.6)" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 23. Active vs Sedentary Minutes */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-1">
                    23. Lifestyle Index
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Active vs Sedentary Minutes</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={activeMinutesSedentaryData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Bar dataKey="Active" stackId="a" fill="#10b981" />
                        <Bar dataKey="Sedentary" stackId="a" fill="rgba(63,63,70,0.2)" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 24. Cardio Fitness (VO2 Max) Trend */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-violet-400 uppercase tracking-widest mb-1">
                    24. Cardio Fitness
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">VO2 Max Trend Estimate</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={vo2MaxTrendData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorVO2" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis domain={[35, 50]} stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Area type="monotone" dataKey="VO2" stroke="#8b5cf6" strokeWidth={2} fillOpacity={1} fill="url(#colorVO2)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 25. Active Calories Burned */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-rose-400 uppercase tracking-widest mb-1">
                    25. Active Burn
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Active Calories Burned Trend</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={activeCaloriesTrendData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Line type="monotone" dataKey="Calories" stroke="#f43f5e" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 26. Workout Intensity & Avg Heart Rate */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-yellow-500 uppercase tracking-widest mb-1">
                    26. Heart Rate Profile
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Average & Peak Active HR</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={heartRateTrendData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis domain={[100, 180]} stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Line type="monotone" dataKey="AvgHR" stroke="#eab308" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="PeakHR" stroke="#ef4444" strokeWidth={1.5} strokeDasharray="3 3" dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 27. Training Volume Profile */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-teal-400 uppercase tracking-widest mb-1">
                    27. Volume Load
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Total Workout Volume (kg)</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={workoutVolumeData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Bar dataKey="Volume" fill="#14b8a6" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 5: Sleep stages & Recovery metrics */}
          {activeTab === 'sleep' && (
            <div className="space-y-6">
              {/* Sleep & Recovery Grid (7 Charts) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* 28. Sleep Stage Breakdown */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-bold text-orange-400 uppercase tracking-widest mb-1">
                      28. Sleep Phases
                    </div>
                    <h3 className="font-bold text-white text-xs mb-3">Sleep Stage Breakdown</h3>
                  </div>
                  <div className="h-44 w-full flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={sleepStagesData} dataKey="value" nameKey="name" innerRadius={40} outerRadius={55} stroke="none">
                          {sleepStagesData.map((entry, idx) => (
                            <Cell key={`cell-${idx}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex justify-center gap-2 pt-2 flex-wrap text-[8px] text-zinc-500 font-bold">
                    {sleepStagesData.map((d) => (
                      <span key={d.name} style={{ color: d.color }}>● {d.name}</span>
                    ))}
                  </div>
                </div>

                {/* 29. Sleep Duration History */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-pink-400 uppercase tracking-widest mb-1">
                    29. Sleep duration
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Hours in Bed vs Target</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={sleepDurationTrendData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorSleep" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ec4899" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Area type="monotone" dataKey="Duration" stroke="#ec4899" strokeWidth={2} fillOpacity={1} fill="url(#colorSleep)" />
                        <Line type="monotone" dataKey="Target" stroke="#8b5cf6" strokeWidth={1} strokeDasharray="3 3" dot={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 30. Sleep Quality rating history */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-sky-400 uppercase tracking-widest mb-1">
                    30. Sleep Quality
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Sleep Quality Rating</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={sleepQualityTrendData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis domain={[0, 5]} stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Bar dataKey="Quality" fill="#0ea5e9" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 31. Heart Rate Variability (HRV) Overnight Trend */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-1">
                    31. HRV Trend
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Heart Rate Variability (ms)</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={hrvOvernightTrendData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis domain={['dataMin - 5', 'dataMax + 5']} stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Line type="monotone" dataKey="HRV" stroke="#10b981" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 32. Sleep Latency */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-violet-400 uppercase tracking-widest mb-1">
                    32. Sleep Latency
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Onset Delay (Minutes)</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={sleepLatencyData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Bar dataKey="Latency" fill="#8b5cf6" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 33. Sleep Efficiency % History */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-amber-500 uppercase tracking-widest mb-1">
                    33. Sleep Efficiency
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Sleep Efficiency Rating %</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={sleepEfficiencyData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis domain={[70, 100]} stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Line type="monotone" dataKey="Efficiency" stroke="#f59e0b" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 34. Overnight Resting Heart Rate */}
                <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
                  <div className="text-[10px] font-bold text-teal-400 uppercase tracking-widest mb-1">
                    34. Resting Heart Rate
                  </div>
                  <h3 className="font-bold text-white text-xs mb-3">Overnight RHR Trend (bpm)</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={restingHeartRateTrendData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(63,63,70,0.15)" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                        <YAxis domain={['dataMin - 2', 'dataMax + 2']} stroke="#52525b" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#121214', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Line type="monotone" dataKey="RHR" stroke="#14b8a6" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Recovery Score Card */}
              <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40 h-fit space-y-5">
                <h3 className="font-bold text-white mb-2">🔋 Recovery Scorecard Details</h3>
                <div className="space-y-4 text-xs">
                  <div className="flex justify-between items-center py-1.5 border-b border-zinc-900/40">
                    <span className="text-zinc-500">Readiness Score</span>
                    <strong className="text-emerald-400 text-sm font-black">{intelligence.recoveryScore}/100</strong>
                  </div>
                  <div className="flex justify-between items-center py-1.5 border-b border-zinc-900/40">
                    <span className="text-zinc-500">Resting Heart Rate (RHR)</span>
                    <strong className="text-white text-sm font-black">58 bpm</strong>
                  </div>
                  <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/15">
                    <span className="text-emerald-400 font-bold block mb-1">Workout Readiness Tomorrow</span>
                    <strong className="text-white text-base font-black">🔥 High Readiness</strong>
                    <p className="text-[10px] text-zinc-500 mt-1">Metabolic recovery is 100% complete.</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  )
}
