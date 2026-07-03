import { useState, useMemo } from 'react'

import toast from 'react-hot-toast'

import { motion, AnimatePresence } from 'framer-motion'

import { HABITS, WORKOUTS } from '../data.js'

import {
  useHabits,
  useExercises,
  useSleep,
  useWater,
  useJournal,
  useToggleHabit,
  useAddWater,
} from '../hooks/useFitQuery.js'

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfMonth(year, month) {
  const day = new Date(year, month, 1).getDay()
  return day === 0 ? 6 : day - 1
}

function formatDateKey(year, month, day) {
  const mm = String(month + 1).padStart(2, '0')
  const dd = String(day).padStart(2, '0')
  return `${year}-${mm}-${dd}`
}

export default function Calendar() {
  const { data: habits = {} } = useHabits()
  const { data: exercises = {} } = useExercises()
  const { data: sleepLogs = [] } = useSleep()
  const { data: water = {} } = useWater()
  const { data: journal = [] } = useJournal()

  const { mutate: toggleHabit } = useToggleHabit()
  const { mutate: addWater } = useAddWater()

  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDateKey, setSelectedDateKey] = useState(null)

  // Advanced Filter state: 'all' | 'workouts' | 'streaks' | 'habits'
  const [activeFilter, setActiveFilter] = useState('all')

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const firstDayOfWeek = getFirstDayOfMonth(year, month)
  const totalDays = getDaysInMonth(year, month)

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1))
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1))

  // 1. Centralized Date details
  const dayDetails = useMemo(() => {
    const details = {}
    for (let day = 1; day <= totalDays; day++) {
      const dateKey = formatDateKey(year, month, day)

      let doneHabits = 0
      HABITS.forEach((_, idx) => {
        if (habits[`${dateKey}-h${idx}`]) doneHabits++
      })
      const habitPct = HABITS.length > 0 ? Math.round((doneHabits / HABITS.length) * 100) : 0

      let hasWorkout = false
      let workoutName = ''
      let exercisesLogged = 0
      const daysAbbr = [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
      ]
      const dayName =
        daysAbbr[
          new Date(year, month, day).getDay() === 0 ? 6 : new Date(year, month, day).getDay() - 1
        ]

      const matchedWorkout = WORKOUTS[dayName]
      if (matchedWorkout) {
        matchedWorkout.exercises.forEach((_, idx) => {
          if (exercises[`${dateKey}-${dayName}-${idx}`]) {
            hasWorkout = true
            exercisesLogged++
          }
        })
        if (hasWorkout) workoutName = `${matchedWorkout.emoji} ${matchedWorkout.type}`
      }

      const sleepEntry = sleepLogs.find((s) => s.date === dateKey)
      const waterMl = water[dateKey] || 0
      const journalEntry = journal.find((j) => j.date === dateKey)
      const isWeightDay = day === 1 || day === 8 || day === 15 || day === 22

      details[dateKey] = {
        dateKey,
        day,
        habitPct,
        doneHabits,
        hasWorkout,
        workoutName,
        exercisesLogged,
        sleepEntry,
        waterMl,
        journalEntry,
        isWeightDay,
      }
    }
    return details
  }, [habits, exercises, sleepLogs, water, journal, year, month, totalDays])

  // 2. Streaks calculation
  const streakDays = useMemo(() => {
    const streaks = {}
    let currentStreakCount = 0

    for (let i = 60; i >= 0; i--) {
      const d = new Date(year, month, 1)
      d.setDate(d.getDate() - i)
      const dateKey = d.toISOString().slice(0, 10)

      let done = 0
      HABITS.forEach((_, idx) => {
        if (habits[`${dateKey}-h${idx}`]) done++
      })
      const pct = HABITS.length > 0 ? done / HABITS.length : 0

      if (pct >= 0.8) {
        currentStreakCount++
        streaks[dateKey] = { inStreak: true, count: currentStreakCount }
      } else {
        currentStreakCount = 0
        streaks[dateKey] = { inStreak: false, count: 0 }
      }
    }
    return streaks
  }, [habits, year, month])

  // 3. Month aggregation stats (Industry Demand metrics)
  const monthlyStats = useMemo(() => {
    let totalHabitsDone = 0
    const totalHabitsPossible = totalDays * HABITS.length
    let workoutDays = 0
    let totalWater = 0
    let sleepDurationSum = 0
    let sleepCount = 0

    Object.keys(dayDetails).forEach((key) => {
      const day = dayDetails[key]
      totalHabitsDone += day.doneHabits
      if (day.hasWorkout) workoutDays++
      totalWater += day.waterMl
      if (day.sleepEntry) {
        sleepDurationSum += day.sleepEntry.duration
        sleepCount++
      }
    })

    return {
      avgHabitCompliance:
        totalHabitsPossible > 0 ? Math.round((totalHabitsDone / totalHabitsPossible) * 100) : 0,
      workoutDays,
      totalWaterLitres: (totalWater / 1000).toFixed(1),
      avgSleep: sleepCount > 0 ? (sleepDurationSum / sleepCount).toFixed(1) : '—',
    }
  }, [dayDetails, totalDays])

  // 4. Exporter to CSV (Enterprise Grade)
  const exportToCSV = () => {
    try {
      let csvContent =
        'data:text/csv;charset=utf-8,Date,Habits Completed,Workout Done,Water (ml),Sleep Duration (hrs),Sleep Quality\n'
      Object.keys(dayDetails).forEach((key) => {
        const day = dayDetails[key]
        const hDone = `${day.doneHabits}/${HABITS.length}`
        const wDone = day.hasWorkout ? day.workoutName.replace(/,/g, '') : 'None'
        const waterVal = day.waterMl
        const sleepDur = day.sleepEntry ? day.sleepEntry.duration : 'N/A'
        const sleepQual = day.sleepEntry ? day.sleepEntry.quality : 'N/A'
        csvContent += `${key},${hDone},${wDone},${waterVal},${sleepDur},${sleepQual}\n`
      })
      const encodedUri = encodeURI(csvContent)
      const link = document.createElement('a')
      link.setAttribute('href', encodedUri)
      link.setAttribute('download', `FitOS_Report_${MONTH_NAMES[month]}_${year}.csv`)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      toast.success('Data exported as CSV successfully!')
    } catch (e) {
      toast.error('Failed to export calendar data.')
    }
  }

  // Selected Day Details panel data
  const selectedDayInfo = selectedDateKey ? dayDetails[selectedDateKey] : null

  // GitHub contribution grid: past 53 weeks (371 days)
  const contributionGrid = useMemo(() => {
    const grid = []
    const today = new Date()
    const startDate = new Date(today)
    startDate.setDate(startDate.getDate() - 364)
    const startDayOfWeek = startDate.getDay()
    startDate.setDate(startDate.getDate() - (startDayOfWeek === 0 ? 6 : startDayOfWeek - 1))

    for (let w = 0; w < 53; w++) {
      const week = []
      for (let d = 0; d < 7; d++) {
        const currentDate = new Date(startDate)
        currentDate.setDate(startDate.getDate() + w * 7 + d)
        const dateKey = currentDate.toISOString().slice(0, 10)
        let done = 0
        HABITS.forEach((_, idx) => {
          if (habits[`${dateKey}-h${idx}`]) done++
        })
        const pct = HABITS.length > 0 ? Math.round((done / HABITS.length) * 100) : 0
        week.push({ dateKey, pct, dayLabel: currentDate.getDate() })
      }
      grid.push(week)
    }
    return grid
  }, [habits])

  return (
    <div className="space-y-6">
      {/* Calendar Header Switcher */}
      <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div>
          <h2
            className="text-xl font-black text-white"
            style={{ fontFamily: "'Space Grotesk',sans-serif" }}
          >
            📅 {MONTH_NAMES[month]} {year}
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Aggregate view of habits, workouts, sleep and journals
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportToCSV}
            className="px-3 py-1.5 rounded-xl border border-zinc-800 bg-zinc-900 text-xs font-bold text-zinc-300 hover:bg-zinc-800 transition-colors"
          >
            📥 Export CSV
          </button>
          <button
            onClick={prevMonth}
            className="px-3 py-1.5 rounded-xl border border-zinc-800 bg-zinc-900 text-xs font-bold text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
          >
            ◀ Prev
          </button>
          <button
            onClick={() => setCurrentDate(new Date())}
            className="px-3 py-1.5 rounded-xl border border-zinc-800 bg-zinc-900 text-xs font-bold text-zinc-200 hover:bg-zinc-800 transition-colors"
          >
            Today
          </button>
          <button
            onClick={nextMonth}
            className="px-3 py-1.5 rounded-xl border border-zinc-800 bg-zinc-900 text-xs font-bold text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
          >
            Next ▶
          </button>
        </div>
      </div>

      {/* Monthly Performance Aggregators */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: 'Avg Habit Score',
            value: `${monthlyStats.avgHabitCompliance}%`,
            color: '#f97316',
            desc: 'compliance target',
          },
          {
            label: 'Workout Days',
            value: monthlyStats.workoutDays,
            color: '#ec4899',
            desc: 'sessions finished',
          },
          {
            label: 'Water Consumed',
            value: `${monthlyStats.totalWaterLitres}L`,
            color: '#0ea5e9',
            desc: 'liters this month',
          },
          {
            label: 'Sleep Avg Duration',
            value: `${monthlyStats.avgSleep} hrs`,
            color: '#10b981',
            desc: 'nightly sleep average',
          },
        ].map((stat) => (
          <div key={stat.label} className="stat-card">
            <div
              className="text-[10px] font-bold uppercase tracking-wider mb-1"
              style={{ color: stat.color }}
            >
              {stat.label}
            </div>
            <div className="text-xl font-black text-white">{stat.value}</div>
            <div className="text-[10px] text-zinc-500 mt-0.5">{stat.desc}</div>
          </div>
        ))}
      </div>

      {/* Filters selector */}
      <div className="flex gap-2 p-1.5 rounded-xl bg-zinc-900/60 w-fit border border-zinc-800/40">
        {[
          { id: 'all', label: 'All Logs' },
          { id: 'workouts', label: 'Workouts' },
          { id: 'streaks', label: 'Active Streaks' },
          { id: 'habits', label: 'Perfect Habits (>80%)' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setActiveFilter(f.id)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
            style={
              activeFilter === f.id
                ? { background: '#f97316', color: '#fff' }
                : { color: '#71717a' }
            }
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left/Middle: Calendar Month Grid */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40">
            <div className="grid grid-cols-7 gap-2 mb-3 text-center">
              {WEEKDAYS.map((w, idx) => (
                <div
                  key={idx}
                  className="text-[11px] font-bold text-zinc-600 uppercase tracking-widest"
                >
                  {w}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
                <div
                  key={`empty-${idx}`}
                  className="aspect-square rounded-xl bg-zinc-900/10 border border-zinc-900/20 opacity-20"
                />
              ))}

              {Array.from({ length: totalDays }).map((_, idx) => {
                const day = idx + 1
                const dateKey = formatDateKey(year, month, day)
                const info = dayDetails[dateKey]
                const isSelected = selectedDateKey === dateKey
                const streak = streakDays[dateKey] || { inStreak: false }

                // Apply filter highlights
                let isFilteredOut = false
                if (activeFilter === 'workouts' && !info.hasWorkout) isFilteredOut = true
                if (activeFilter === 'streaks' && !streak.inStreak) isFilteredOut = true
                if (activeFilter === 'habits' && info.habitPct < 80) isFilteredOut = true

                let cellBg = 'rgba(24, 24, 27, 0.4)'
                let cellBorder = 'rgba(63, 63, 70, 0.3)'

                if (info.habitPct > 0) {
                  if (info.habitPct < 35) {
                    cellBg = 'rgba(249, 115, 22, 0.08)'
                    cellBorder = 'rgba(249, 115, 22, 0.2)'
                  } else if (info.habitPct < 75) {
                    cellBg = 'rgba(249, 115, 22, 0.18)'
                    cellBorder = 'rgba(249, 115, 22, 0.35)'
                  } else {
                    cellBg = 'rgba(249, 115, 22, 0.32)'
                    cellBorder = 'rgba(249, 115, 22, 0.6)'
                  }
                }

                if (streak.inStreak) {
                  cellBorder = 'rgba(249, 115, 22, 0.95)'
                }

                return (
                  <motion.div
                    key={dateKey}
                    onClick={() => setSelectedDateKey(dateKey)}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.97 }}
                    className="aspect-square rounded-xl cursor-pointer p-2 flex flex-col justify-between transition-all select-none relative"
                    style={{
                      background: isSelected ? 'rgba(249, 115, 22, 0.18)' : cellBg,
                      border: isSelected ? '2.5px solid #f97316' : `1.5px solid ${cellBorder}`,
                      opacity: isFilteredOut ? 0.18 : 1,
                    }}
                  >
                    <div className="flex justify-between items-start">
                      <span
                        className={`text-xs font-bold ${info.habitPct >= 75 ? 'text-orange-300' : 'text-zinc-400'}`}
                      >
                        {day}
                      </span>
                      {info.isWeightDay && (
                        <span className="w-1.5 h-1.5 rounded-full bg-pink-500 inline-block" />
                      )}
                    </div>

                    <div className="flex justify-between items-end gap-1">
                      {info.hasWorkout && <span className="text-[10px] sm:text-xs">💪</span>}
                      {info.sleepEntry && (
                        <span className="text-[8px] text-zinc-500 font-bold uppercase">
                          💤 {info.sleepEntry.duration}h
                        </span>
                      )}
                    </div>
                  </motion.div>
                )
              })}
            </div>

            {/* Grid legend indicators */}
            <div className="mt-6 flex flex-wrap gap-4 items-center justify-between text-[11px] text-zinc-500 border-t border-zinc-900/50 pt-4">
              <div className="flex items-center gap-3">
                <span className="font-bold">Habit Compliance:</span>
                <div className="flex gap-1 items-center">
                  <div className="w-3 h-3 rounded bg-zinc-900/40 border border-zinc-800" />
                  <span>0%</span>
                </div>
                <div className="flex gap-1 items-center">
                  <div className="w-3 h-3 rounded bg-orange-950/40 border border-orange-900/30" />
                  <span>1-35%</span>
                </div>
                <div className="flex gap-1 items-center">
                  <div className="w-3 h-3 rounded bg-orange-900/30 border border-orange-500/30" />
                  <span>35-75%</span>
                </div>
                <div className="flex gap-1 items-center">
                  <div className="w-3 h-3 rounded bg-orange-500/25 border border-orange-500/70" />
                  <span>75%+</span>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-500 inline-block" />
                  <span>Weight Entry</span>
                </div>
                <div className="flex items-center gap-1">
                  <span>💪</span>
                  <span>Workout Logged</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-4 h-4 rounded border border-orange-500" />
                  <span>Streak Highlight</span>
                </div>
              </div>
            </div>
          </div>

          {/* GitHub contribution grid */}
          <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40">
            <h3 className="font-bold text-white mb-1">🔥 Habit Contributions</h3>
            <p className="text-xs text-zinc-500 mb-4">
              Visualizing annual habit consistency (last 53 weeks)
            </p>

            <div className="overflow-x-auto pb-2 scrollbar-thin">
              <div className="flex gap-1.5 min-w-[700px] select-none">
                {contributionGrid.map((week, wIdx) => (
                  <div key={wIdx} className="flex flex-col gap-1.5">
                    {week.map((day, dIdx) => {
                      let color = 'rgba(39, 39, 42, 0.4)'
                      if (day.pct > 0) {
                        if (day.pct < 35) color = 'rgba(249, 115, 22, 0.15)'
                        else if (day.pct < 75) color = 'rgba(249, 115, 22, 0.45)'
                        else color = 'rgba(249, 115, 22, 0.85)'
                      }
                      return (
                        <div
                          key={dIdx}
                          className="w-3 h-3 rounded-sm transition-all hover:scale-125 cursor-help"
                          style={{ background: color }}
                          title={`${day.dateKey}: ${day.pct}% compliance`}
                        />
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-1.5 items-center mt-3 text-[10px] text-zinc-500 pr-1">
              <span>Less</span>
              <div className="w-2.5 h-2.5 rounded-sm bg-zinc-900/40" />
              <div className="w-2.5 h-2.5 rounded-sm bg-orange-950/40" />
              <div className="w-2.5 h-2.5 rounded-sm bg-orange-900/30" />
              <div className="w-2.5 h-2.5 rounded-sm bg-orange-500/80" />
              <span>More</span>
            </div>
          </div>
        </div>

        {/* Right: Selected Day Side Panel Summary + RETROSPECTIVE LOGGING */}
        <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40 h-fit">
          <h3 className="font-bold text-white mb-4">🔎 Day Inspector</h3>

          <AnimatePresence mode="wait">
            {selectedDayInfo ? (
              <motion.div
                key={selectedDayInfo.dateKey}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-5"
              >
                <div className="border-b border-zinc-900/50 pb-3 flex justify-between items-start">
                  <div>
                    <div className="text-base font-bold text-white">{selectedDayInfo.dateKey}</div>
                    <div className="text-[10px] text-zinc-500 mt-0.5">
                      Historical Summary & Retrospective Log
                    </div>
                  </div>
                </div>

                {/* Retrospective Log Section (Industry demand feature) */}
                <div className="p-3.5 rounded-xl border border-zinc-800/60 bg-zinc-900/30 space-y-3">
                  <div className="text-[10px] font-bold text-orange-400 uppercase tracking-widest">
                    📝 Log Retrospectively
                  </div>

                  {/* Habits toggler inside inspector */}
                  <div className="space-y-1">
                    <label className="text-[11px] text-zinc-400 block font-semibold">
                      Toggles Habits:
                    </label>
                    <div className="flex flex-wrap gap-1">
                      {HABITS.map((h, i) => {
                        const k = `${selectedDayInfo.dateKey}-h${i}`
                        const done = !!habits[k]
                        return (
                          <button
                            key={i}
                            onClick={() => toggleHabit(k)}
                            className="px-2 py-1 rounded-lg text-[9px] font-bold transition-all border"
                            style={{
                              background: done ? 'rgba(249,115,22,0.1)' : 'rgba(24,24,27,0.5)',
                              borderColor: done ? 'rgba(249,115,22,0.3)' : 'rgba(63,63,70,0.3)',
                              color: done ? '#f97316' : '#71717a',
                            }}
                          >
                            {h.icon}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Quick water add inside inspector */}
                  <div className="pt-1.5 border-t border-zinc-800/40 flex justify-between items-center gap-2">
                    <span className="text-[11px] text-zinc-400 font-semibold">Log Water:</span>
                    <div className="flex gap-1">
                      {[250, 500].map((ml) => (
                        <button
                          key={ml}
                          onClick={() => addWater({ date: selectedDayInfo.dateKey, ml })}
                          className="px-2 py-1 rounded bg-sky-950/40 hover:bg-sky-900/30 border border-sky-900/30 text-[10px] text-sky-400 font-bold"
                        >
                          +{ml}ml
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Habit Compliance progress bar */}
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-zinc-400">Habits Compliance</span>
                    <span className="text-orange-400">
                      {selectedDayInfo.doneHabits} / {HABITS.length} ({selectedDayInfo.habitPct}%)
                    </span>
                  </div>
                  <div className="progress-bar h-2">
                    <div
                      className="progress-fill h-2 bg-orange-500"
                      style={{ width: `${selectedDayInfo.habitPct}%` }}
                    />
                  </div>
                </div>

                {/* Workout Details */}
                <div className="p-3.5 rounded-xl bg-zinc-900/50 border border-zinc-800/40 space-y-2">
                  <div className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
                    💪 Workout
                  </div>
                  {selectedDayInfo.hasWorkout ? (
                    <div>
                      <div className="text-sm font-bold text-white">
                        {selectedDayInfo.workoutName}
                      </div>
                      <div className="text-xs text-emerald-400 font-semibold mt-0.5">
                        Exercises Completed: {selectedDayInfo.exercisesLogged}
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-zinc-500 italic">
                      No exercises logged on this day
                    </div>
                  )}
                </div>

                {/* Sleep logs */}
                <div className="p-3.5 rounded-xl bg-zinc-900/50 border border-zinc-800/40 space-y-2">
                  <div className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
                    💤 Sleep Log
                  </div>
                  {selectedDayInfo.sleepEntry ? (
                    <div className="flex justify-between items-center">
                      <div>
                        <div className="text-sm font-bold text-white">
                          {selectedDayInfo.sleepEntry.duration} Hours
                        </div>
                        <div className="text-xs text-zinc-500 mt-0.5">
                          Wake time: {selectedDayInfo.sleepEntry.wakeTime || '—'}
                        </div>
                      </div>
                      <div className="text-xl">
                        {'⭐'.repeat(selectedDayInfo.sleepEntry.quality || 0)}
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-zinc-500 italic">No sleep entry recorded</div>
                  )}
                </div>

                {/* Water log */}
                <div className="p-3.5 rounded-xl bg-zinc-900/50 border border-zinc-800/40 space-y-2">
                  <div className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
                    💧 Water intake
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-black text-white">
                      {selectedDayInfo.waterMl} ml
                    </span>
                    <span className="text-xs text-zinc-500 font-semibold">
                      {selectedDayInfo.waterMl >= 3500 ? 'Goal Met ✓' : 'Remaining'}
                    </span>
                  </div>
                </div>

                {/* Reflection Notes */}
                <div className="p-3.5 rounded-xl bg-zinc-900/50 border border-zinc-800/40 space-y-2">
                  <div className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
                    📓 Journal Notes
                  </div>
                  {selectedDayInfo.journalEntry ? (
                    <div className="space-y-1">
                      {selectedDayInfo.journalEntry.wins && (
                        <p className="text-xs text-emerald-400 font-semibold">
                          🏆 {selectedDayInfo.journalEntry.wins}
                        </p>
                      )}
                      <p className="text-xs text-zinc-300 leading-relaxed italic">
                        "{selectedDayInfo.journalEntry.notes || 'No reflections written'}"
                      </p>
                    </div>
                  ) : (
                    <div className="text-xs text-zinc-500 italic">No journal reflection saved</div>
                  )}
                </div>
              </motion.div>
            ) : (
              <div className="text-center text-zinc-500 text-sm py-12">
                👈 Select a calendar day cell to inspect historical tracking metrics
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
