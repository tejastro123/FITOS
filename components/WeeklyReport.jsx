import { useState, useMemo } from 'react'

import toast from 'react-hot-toast'

import { motion } from 'framer-motion'
import { jsPDF } from 'jspdf'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts'

import { todayKey } from '../store/useFitStore.js'

import { HABITS } from '../data.js'

import {
  useProfile,
  useHabits,
  useWater,
  useSteps,
  useSleep,
  useWeights,
} from '../hooks/useFitQuery.js'

import { nativeBridge } from '../services/native.js'

export default function WeeklyReport() {
  const { data: profile } = useProfile()
  const { data: habits = {} } = useHabits()
  const { data: water = {} } = useWater()
  const { data: stepsData = {} } = useSteps()
  const { data: sleepLogs = [] } = useSleep()
  const { data: weights = {} } = useWeights()

  const today = todayKey()

  // Generate date keys for the past 7 days
  const past7Days = useMemo(() => {
    const arr = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = d.toISOString().slice(0, 10)
      const label = d.toLocaleDateString(undefined, { weekday: 'short' })
      arr.push({ key, label, rawDate: d })
    }
    return arr
  }, [])

  // Calculate stats for the last 7 days
  const stats = useMemo(() => {
    let totalSteps = 0
    let totalWater = 0
    let totalSleep = 0
    let sleepCount = 0
    let totalHabitsDone = 0
    const totalHabitsPossible = 7 * HABITS.length

    const chartData = past7Days.map((d) => {
      const steps = stepsData[d.key] || 0
      const ml = water[d.key] || 0
      totalSteps += steps
      totalWater += ml

      // Sleep lookup for the day
      const sleepLog = sleepLogs.find((s) => s.date === d.key)
      const sleepHours = sleepLog ? sleepLog.duration : 7.2
      totalSleep += sleepHours
      sleepCount++

      // Habits done on this day
      let dayHabitsDone = 0
      HABITS.forEach((_, hi) => {
        if (habits[`${d.key}-h${hi}`]) {
          dayHabitsDone++
          totalHabitsDone++
        }
      })

      return {
        day: d.label,
        Steps: steps,
        Water: ml,
        Sleep: sleepHours,
        Habits: Math.round((dayHabitsDone / HABITS.length) * 100),
      }
    })

    const avgSteps = Math.round(totalSteps / 7)
    const avgWater = Math.round(totalWater / 7)
    const avgSleep = +(totalSleep / (sleepCount || 7)).toFixed(1)
    const habitScore = Math.round((totalHabitsDone / totalHabitsPossible) * 100)

    // Overall Weekly Health Score (0-100)
    const stepsScore = Math.min(100, (avgSteps / 10000) * 100)
    const waterScore = Math.min(100, (avgWater / 3500) * 100)
    const sleepScore = Math.min(100, (avgSleep / 8.0) * 100)
    const weeklyScore = Math.round(
      stepsScore * 0.3 + waterScore * 0.2 + sleepScore * 0.2 + habitScore * 0.3
    )

    return {
      chartData,
      avgSteps,
      avgWater,
      avgSleep,
      habitScore,
      weeklyScore,
      totalSteps,
      totalWater,
    }
  }, [past7Days, stepsData, water, sleepLogs, habits])

  // Weight info
  const startWeight = +(profile?.startWeight || 100)
  const currentWeight = useMemo(() => {
    const vals = Object.values(weights).filter(Boolean)
    return vals.length ? +vals[vals.length - 1] : startWeight
  }, [weights, startWeight])
  const goalWeight = +(profile?.goalWeight || 80)
  const weightChange = +(startWeight - currentWeight).toFixed(1)

  // AI Coaching Insights
  const insights = useMemo(() => {
    const list = []
    if (stats.avgSteps < 8000) {
      list.push({
        type: 'warning',
        text: 'Daily average steps are below 8,000. Try adding a short morning or post-dinner walk.',
      })
    } else {
      list.push({
        type: 'success',
        text: 'Excellent step discipline! You are maintaining solid aerobic activity thresholds.',
      })
    }

    if (stats.avgWater < 2500) {
      list.push({
        type: 'warning',
        text: 'Hydration is trailing the target. Deficit of ~1,000ml can impact metabolic rates.',
      })
    } else {
      list.push({
        type: 'success',
        text: 'Hydration levels are superb. This optimizes cognitive performance and muscle recovery.',
      })
    }

    if (stats.avgSleep < 7.0) {
      list.push({
        type: 'warning',
        text: 'Average sleep duration is lower than 7 hrs. Focus on wind-down routines.',
      })
    } else {
      list.push({
        type: 'success',
        text: 'Great sleep duration. Ensure sleep hygiene remains consistent.',
      })
    }

    if (stats.habitScore < 70) {
      list.push({
        type: 'warning',
        text: 'Habit compliance is below 70%. Focus on checking off high-impact routines first.',
      })
    }

    return list
  }, [stats])

  // Export PDF functionality using jsPDF
  const handleExportPDF = () => {
    try {
      const doc = new jsPDF()

      // Header Banner
      doc.setFillColor(24, 24, 27)
      doc.rect(0, 0, 210, 45, 'F')

      doc.setTextColor(249, 115, 22)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(24)
      doc.text('FitOS Weekly Health Report', 15, 20)

      doc.setTextColor(161, 161, 170)
      doc.setFontSize(10)
      doc.text(
        `Generated on: ${new Date().toLocaleDateString()}  |  User: ${profile?.name || 'Tejas'}`,
        15,
        30
      )

      // Section: Executive Summary
      doc.setTextColor(24, 24, 27)
      doc.setFontSize(16)
      doc.text('1. Executive Overview', 15, 55)

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(11)
      doc.text(`Weekly Wellness Score: ${stats.weeklyScore}/100`, 15, 65)
      doc.text(`Current Body Weight: ${currentWeight} kg (Total Loss: ${weightChange} kg)`, 15, 72)
      doc.text(`Overall Habit Compliance: ${stats.habitScore}%`, 15, 79)

      // Section: Core Metrics
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(16)
      doc.text('2. Core Metric Performance', 15, 95)

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(11)
      doc.text(
        `* Steps: Avg ${stats.avgSteps.toLocaleString()} steps/day  (Total: ${stats.totalSteps.toLocaleString()})`,
        15,
        105
      )
      doc.text(
        `* Water: Avg ${stats.avgWater.toLocaleString()} ml/day  (Total: ${(stats.totalWater / 1000).toFixed(1)} L)`,
        15,
        112
      )
      doc.text(`* Sleep: Avg ${stats.avgSleep} hours/night`, 15, 119)

      // Section: AI Coaching Insights
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(16)
      doc.text('3. AI Insights & Action Items', 15, 135)

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(11)
      let y = 145
      insights.forEach((insight, idx) => {
        const prefix = insight.type === 'success' ? '[Optimal] ' : '[Focus] '
        const lines = doc.splitTextToSize(`${prefix}${insight.text}`, 180)
        doc.text(lines, 15, y)
        y += lines.length * 7
      })

      // Footer
      doc.setFontSize(8)
      doc.setTextColor(113, 113, 122)
      doc.text(
        'FitOS X • Personal Weight Loss Operating System • Confidential Health Record',
        15,
        280
      )

      doc.save(`fitos_weekly_report_${today}.pdf`)
      nativeBridge.triggerHaptic('success')
      toast.success('💾 PDF Report exported successfully!')
    } catch (e) {
      console.error('[PDF Export] Error:', e)
      toast.error('Failed to generate PDF Report.')
    }
  }

  // Share summary trigger
  const handleShareReport = async () => {
    const text = `📊 FitOS Weekly Report: Score ${stats.weeklyScore}/100. Avg Steps: ${stats.avgSteps.toLocaleString()}, Avg Hydration: ${stats.avgWater}ml. Feel the discipline!`
    const success = await nativeBridge.shareText({
      title: 'My FitOS Health Report',
      text,
      url: window.location.origin,
    })
    if (success) {
      nativeBridge.triggerHaptic('success')
      toast.success('📤 Shared report successfully!')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div
        className="glass-panel rounded-2xl p-6 relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg,rgba(249,115,22,0.08),rgba(236,72,153,0.06))',
          border: '1px solid rgba(249,115,22,0.18)',
        }}
      >
        <div className="absolute right-6 top-4 text-7xl opacity-[0.06] select-none">📅</div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2
              className="text-3xl font-black text-white"
              style={{ fontFamily: "'Space Grotesk',sans-serif" }}
            >
              Weekly Health Report
            </h2>
            <p className="text-zinc-400 text-sm mt-1">
              Performance analysis, AI-coached insights, and metric trends for the past 7 days.
            </p>
          </div>

          <div className="flex gap-2.5">
            <button
              onClick={handleExportPDF}
              className="px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-bold transition-all hover:bg-zinc-850 active:scale-95 flex items-center gap-1.5"
            >
              📥 Export PDF
            </button>
            <button
              onClick={handleShareReport}
              className="px-4 py-2 rounded-xl bg-orange-500 text-zinc-950 text-xs font-black transition-all hover:bg-orange-650 active:scale-95 flex items-center gap-1.5"
            >
              📤 Share Report
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Executive Summary Cards */}
        <div className="lg:col-span-4 space-y-6">
          {/* Wellness Gauge Card */}
          <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40 text-center flex flex-col items-center justify-center space-y-3">
            <div className="text-[10px] text-orange-400 font-bold uppercase tracking-widest">
              Wellness Score
            </div>

            <div className="w-32 h-32 rounded-full border-4 border-zinc-800 flex flex-col items-center justify-center relative">
              {/* Score Value */}
              <span
                className="text-4xl font-black text-white"
                style={{ fontFamily: "'Space Grotesk',sans-serif" }}
              >
                {stats.weeklyScore}
              </span>
              <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">
                out of 100
              </span>
              {/* Dynamic Outer Ring Representation */}
              <div className="absolute inset-0 rounded-full border-4 border-orange-500 border-t-transparent animate-spin-slow pointer-events-none opacity-40" />
            </div>

            <div className="text-xs text-zinc-400">
              Your weekly health compliance grade is{' '}
              <strong className="text-white font-bold">
                {stats.weeklyScore >= 90
                  ? 'A (Elite)'
                  : stats.weeklyScore >= 80
                    ? 'B (Excellent)'
                    : stats.weeklyScore >= 70
                      ? 'C (Good)'
                      : 'D (Improving)'}
              </strong>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 space-y-4">
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
              7-Day Averages
            </h3>

            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  label: 'Avg Steps',
                  value: `${stats.avgSteps.toLocaleString()}`,
                  icon: '🚶',
                  color: '#10b981',
                },
                {
                  label: 'Avg Hydration',
                  value: `${stats.avgWater} ml`,
                  icon: '💧',
                  color: '#0ea5e9',
                },
                {
                  label: 'Avg Sleep',
                  value: `${stats.avgSleep} hrs`,
                  icon: '😴',
                  color: '#8b5cf6',
                },
                {
                  label: 'Habit compliance',
                  value: `${stats.habitScore}%`,
                  icon: '✅',
                  color: '#f97316',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-3 rounded-xl bg-zinc-950/40 border border-zinc-900/60"
                >
                  <div className="text-lg mb-1">{stat.icon}</div>
                  <div className="text-[8px] text-zinc-500 font-bold uppercase tracking-widest">
                    {stat.label}
                  </div>
                  <div
                    className="text-sm font-black text-white mt-0.5"
                    style={{ color: stat.color }}
                  >
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3.5 rounded-xl bg-orange-500/5 border border-orange-500/10 flex justify-between items-center text-xs">
              <span className="text-zinc-400">Weight Progression:</span>
              <span className="font-black text-white">
                {currentWeight} kg (
                {weightChange >= 0
                  ? `-${weightChange}kg lost`
                  : `+${Math.abs(weightChange)}kg change`}
                )
              </span>
            </div>
          </div>
        </div>

        {/* Weekly Charts & AI Coaching */}
        <div className="lg:col-span-8 space-y-6">
          {/* Weekly Steps & Water Bar Chart */}
          <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Weekly Activity Metrics
            </h3>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                  <XAxis dataKey="day" stroke="#71717a" fontSize={10} tickLine={false} />
                  <YAxis
                    yAxisId="left"
                    stroke="#10b981"
                    fontSize={10}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    stroke="#0ea5e9"
                    fontSize={10}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#121214',
                      border: '1px solid rgba(255,255,255,0.06)',
                      borderRadius: '12px',
                    }}
                    labelStyle={{ color: '#fff', fontWeight: 'bold' }}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="Steps"
                    fill="#10b981"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={30}
                  />
                  <Bar
                    yAxisId="right"
                    dataKey="Water"
                    fill="#0ea5e9"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={30}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="flex justify-center gap-6 text-[10px] text-zinc-500 font-bold uppercase tracking-wider pt-2">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded bg-emerald-500" /> Steps (Left Axis)
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded bg-sky-500" /> Water Intake (Right Axis)
              </div>
            </div>
          </div>

          {/* AI Coaching Insights */}
          <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 space-y-4 text-left">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <span>🧠</span> AI Health Intelligence Coaching
            </h3>

            <div className="space-y-3">
              {insights.map((insight, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border flex gap-3 items-start ${
                    insight.type === 'success'
                      ? 'bg-emerald-500/5 border-emerald-500/10 text-emerald-450'
                      : 'bg-orange-500/5 border-orange-500/10 text-orange-400'
                  }`}
                >
                  <span className="text-base">{insight.type === 'success' ? '✓' : '⚠️'}</span>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider">
                      {insight.type === 'success' ? 'Optimal Performance' : 'Focus Required'}
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">{insight.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
