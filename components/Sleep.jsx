import { useState, useMemo } from 'react'

import {
  ComposedChart,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  ReferenceLine,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
} from 'recharts'

import { todayKey } from '../store/useFitStore.js'
import { useSleep, useLogSleep } from '../hooks/useFitQuery.js'
import ChartCard from './ChartCard.jsx'

const QUALITY = ['😴 Poor', '😐 Fair', '🙂 Good', '😊 Great', '🌟 Perfect']

export default function Sleep() {
  const { data: sleepLogs = [] } = useSleep()
  const { mutate: logSleepAction } = useLogSleep()

  const [bedTime, setBedTime] = useState('23:00')
  const [wakeTime, setWakeTime] = useState('06:00')
  const [quality, setQuality] = useState(3)
  const [notes, setNotes] = useState('')
  const [selectedLogIndex, setSelectedLogIndex] = useState(0)

  const calcDuration = (bed, wake) => {
    const [bh, bm] = bed.split(':').map(Number)
    const [wh, wm] = wake.split(':').map(Number)
    let mins = wh * 60 + wm - (bh * 60 + bm)
    if (mins < 0) mins += 24 * 60
    return (mins / 60).toFixed(1)
  }

  const logSleep = () => {
    const duration = calcDuration(bedTime, wakeTime)
    const entry = { date: todayKey(), bedTime, wakeTime, duration: +duration, quality, notes }
    logSleepAction(entry)
    setNotes('')
    setSelectedLogIndex(0) // Reset to focus on latest log
  }

  const duration = calcDuration(bedTime, wakeTime)
  const durationNum = +duration
  const durColor = durationNum >= 7.5 ? '#10b981' : durationNum >= 6 ? '#f59e0b' : '#ef4444'
  const durLabel =
    durationNum >= 7.5
      ? 'Excellent'
      : durationNum >= 6
        ? 'Adequate'
        : durationNum >= 5
          ? 'Short'
          : 'Insufficient'

  // Weekly avg
  const last7 = sleepLogs.slice(0, 7)
  const avgDuration = last7.length
    ? (last7.reduce((s, e) => s + e.duration, 0) / last7.length).toFixed(1)
    : '—'
  const avgQuality = last7.length
    ? (last7.reduce((s, e) => s + e.quality, 0) / last7.length).toFixed(1)
    : '—'

  // Recharts Composed Data: Duration (left axis) + Quality (right axis)
  const chartData = last7
    .map((log) => ({
      name: log.date.slice(5), // MM-DD
      Hours: log.duration,
      Quality: log.quality,
      qualityLabel: QUALITY[log.quality - 1],
    }))
    .reverse()

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 shadow-xl text-xs space-y-1">
          <p className="text-zinc-550 font-bold uppercase tracking-wider">{data.name}</p>
          <p className="font-black text-violet-455 animate-pulse">Duration: {data.Hours} hrs</p>
          <p className="font-black text-amber-455">Quality: {data.qualityLabel}</p>
        </div>
      )
    }
    return null
  }

  // Selected sleep log details for Pie chart breakdown
  const selectedLog = last7[selectedLogIndex] || last7[0]

  const stageData = useMemo(() => {
    if (!selectedLog) return []
    const d = selectedLog.duration
    const q = selectedLog.quality
    const deep = +(d * (0.12 + q * 0.02)).toFixed(1)
    const rem = +(d * (0.15 + q * 0.015)).toFixed(1)
    const awake = +(d * (0.10 - q * 0.015)).toFixed(1)
    const light = +(d - deep - rem - awake).toFixed(1)
    return [
      { name: 'Deep Sleep', value: deep, color: '#8b5cf6' },
      { name: 'REM Sleep', value: rem, color: '#ec4899' },
      { name: 'Light Sleep', value: light, color: '#0ea5e9' },
      { name: 'Awake', value: awake, color: '#f59e0b' },
    ]
  }, [selectedLog])

  // Bedtime consistency
  const bedtimeData = useMemo(() => {
    return last7
      .map((log) => {
        const [h, m] = log.bedTime.split(':').map(Number)
        let val = h + m / 60
        if (val < 12) val += 24 // If past midnight, treat as 24+
        return {
          date: log.date.slice(5),
          Time: val,
          label: log.bedTime,
        }
      })
      .reverse()
  }, [last7])

  // Sleep debt data
  const sleepDebtData = useMemo(() => {
    return last7
      .map((log) => {
        const debt = +(log.duration - 7.5).toFixed(1)
        return {
          date: log.date.slice(5),
          Debt: debt,
        }
      })
      .reverse()
  }, [last7])

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            icon: '😴',
            label: "Tonight's Sleep",
            value: `${duration}h`,
            color: durColor,
            sub: durLabel,
          },
          {
            icon: '📊',
            label: '7-Day Avg',
            value: `${avgDuration}h`,
            color: '#8b5cf6',
            sub: 'average duration',
          },
          {
            icon: '⭐',
            label: 'Avg Quality',
            value: `${avgQuality}/5`,
            color: '#f59e0b',
            sub: 'sleep quality score',
          },
          { icon: '🎯', label: 'Sleep Goal', value: '7.5h', color: '#10b981', sub: 'recommended' },
        ].map(({ icon, label, value, color, sub }) => (
          <div key={label} className="stat-card">
            <div className="text-2xl mb-2">{icon}</div>
            <div className="text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color }}>
              {label}
            </div>
            <div className="text-xl font-black text-white">{value}</div>
            <div className="text-[10px] text-zinc-500 mt-0.5">{sub}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Log sleep */}
        <div
          className="glass-panel rounded-2xl p-6"
          style={{ border: '1px solid rgba(139,92,246,0.15)' }}
        >
          <h3 className="font-bold text-white mb-5">🌙 Log Tonight's Sleep</h3>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-zinc-400 font-semibold mb-1.5 block">Bed Time</label>
                <input
                  type="time"
                  value={bedTime}
                  onChange={(e) => setBedTime(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="text-xs text-zinc-400 font-semibold mb-1.5 block">
                  Wake Time
                </label>
                <input
                  type="time"
                  value={wakeTime}
                  onChange={(e) => setWakeTime(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            {/* Duration preview */}
            <div
              className="rounded-xl p-3 text-center"
              style={{
                background: `rgba(${durColor === '#10b981' ? '16,185,129' : durColor === '#f59e0b' ? '245,158,11' : '239,68,68'}, 0.1)`,
                border: `1px solid ${durColor}30`,
              }}
            >
              <div className="text-2xl font-black" style={{ color: durColor }}>
                {duration}h
              </div>
              <div className="text-xs font-bold" style={{ color: durColor }}>
                {durLabel}
              </div>
            </div>

            <div>
              <label className="text-xs text-zinc-400 font-semibold mb-2 block">
                Sleep Quality
              </label>
              <div className="flex gap-2">
                {QUALITY.map((q, i) => (
                  <button
                    key={i}
                    onClick={() => setQuality(i + 1)}
                    className="flex-1 py-2 rounded-xl text-[10px] font-bold transition-all text-center"
                    style={
                      quality === i + 1
                        ? {
                            background: 'rgba(139,92,246,0.2)',
                            border: '1px solid rgba(139,92,246,0.4)',
                            color: '#a78bfa',
                          }
                        : {
                            background: 'rgba(24,24,27,0.6)',
                            border: '1px solid rgba(63,63,70,0.4)',
                            color: '#71717a',
                          }
                    }
                  >
                    {q.split(' ')[0]}
                  </button>
                ))}
              </div>
              <div className="text-center text-xs text-zinc-500 mt-1">{QUALITY[quality - 1]}</div>
            </div>

            <div>
              <label className="text-xs text-zinc-400 font-semibold mb-1.5 block">
                Notes (optional)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any sleep notes..."
                className="input-field resize-none h-16 text-sm"
                style={{ height: '64px' }}
              />
            </div>

            <button onClick={logSleep} className="btn-primary w-full">
              Log Sleep 🌙
            </button>
          </div>
        </div>

        {/* Sleep history */}
        <div
          className="glass-panel rounded-2xl p-6 flex flex-col justify-between"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <div>
            <h3 className="font-bold text-white mb-5">📅 Sleep History</h3>

            {last7.length > 0 ? (
              <div className="mb-5">
                <ChartCard
                  title="😴 7-Day Sleep & Quality"
                  subtitle="Purple bar: Duration | Orange line: Quality"
                  height={180}
                >
                  <ComposedChart
                    data={chartData}
                    margin={{ top: 15, right: -15, left: -25, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="rgba(63,63,70,0.15)"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      stroke="#52525b"
                      fontSize={9}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      yAxisId="left"
                      domain={[0, 12]}
                      stroke="#8b5cf6"
                      fontSize={9}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      domain={[0, 5]}
                      stroke="#f59e0b"
                      fontSize={9}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <ReferenceLine yAxisId="left" y={7.5} stroke="#10b981" strokeDasharray="3 3" />
                    <Bar
                      yAxisId="left"
                      dataKey="Hours"
                      fill="#8b5cf6"
                      radius={[4, 4, 0, 0]}
                      barSize={18}
                      opacity={0.7}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="Quality"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      dot={{ fill: '#f59e0b', r: 3 }}
                    />
                  </ComposedChart>
                </ChartCard>
              </div>
            ) : null}
          </div>

          {sleepLogs.length === 0 ? (
            <div className="text-center text-zinc-500 text-sm py-8">
              No sleep logs yet. Start tracking tonight!
            </div>
          ) : (
            <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
              {sleepLogs.slice(0, 14).map((log, i) => {
                const dc =
                  log.duration >= 7.5 ? '#10b981' : log.duration >= 6 ? '#f59e0b' : '#ef4444'
                const isSelected = selectedLogIndex === i
                return (
                  <div
                    key={i}
                    onClick={() => setSelectedLogIndex(i)}
                    className="flex items-center gap-4 p-3 rounded-xl cursor-pointer hover:bg-zinc-800/40 transition-all"
                    style={{
                      background: isSelected ? 'rgba(139,92,246,0.1)' : 'rgba(24,24,27,0.6)',
                      border: isSelected ? '1px solid rgba(139,92,246,0.4)' : '1px solid rgba(63,63,70,0.4)',
                    }}
                  >
                    <div className="flex-1">
                      <div className="text-xs font-bold text-zinc-300">{log.date}</div>
                      <div className="text-[10px] text-zinc-500">
                        {log.bedTime} → {log.wakeTime}
                      </div>
                    </div>
                    <div className="text-sm font-black" style={{ color: dc }}>
                      {log.duration}h
                    </div>
                    <div className="text-sm">{QUALITY[log.quality - 1]?.split(' ')[0]}</div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Sleep Analytics Section */}
      {last7.length > 0 && (
        <div className="space-y-6">
          <h3
            className="text-lg font-black text-white"
            style={{ fontFamily: "'Space Grotesk',sans-serif" }}
          >
            🔮 Sleep Intelligence Dashlets
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Pie Chart: Stage Breakdown */}
            <ChartCard
              title="📊 Sleep Stages Breakdown"
              subtitle={`Estimated cycles for ${selectedLog?.date || 'Selected Night'}`}
              height={220}
            >
              <PieChart>
                <Pie
                  data={stageData}
                  cx="50%"
                  cy="45%"
                  innerRadius={55}
                  outerRadius={75}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {stageData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `${value} hrs`} />
                <Legend iconSize={8} iconType="circle" wrapperStyle={{ fontSize: '10px', marginTop: '10px' }} />
              </PieChart>
            </ChartCard>

            {/* Line Chart: Bedtime consistency */}
            <ChartCard
              title="📈 Bedtime Consistency"
              subtitle="Sleep schedule window (ideal: 22:00 - 23:30)"
              height={220}
            >
              <LineChart data={bedtimeData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid stroke="rgba(63,63,70,0.15)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" stroke="#52525b" fontSize={9} tickLine={false} />
                <YAxis
                  stroke="#52525b"
                  fontSize={9}
                  tickLine={false}
                  domain={[20, 28]}
                  tickFormatter={(val) => {
                    const h = Math.floor(val) % 24
                    return `${h.toString().padStart(2, '0')}:00`
                  }}
                />
                <Tooltip
                  formatter={(value) => {
                    const h = Math.floor(value) % 24
                    const m = Math.round((value - Math.floor(value)) * 60)
                    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`
                  }}
                />
                <Line type="monotone" dataKey="Time" stroke="#a78bfa" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ChartCard>

            {/* Bar Chart: Sleep Debt */}
            <ChartCard
              title="📉 Sleep Debt Accumulation"
              subtitle="Difference vs target sleep duration (7.5h)"
              height={220}
            >
              <BarChart data={sleepDebtData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid stroke="rgba(63,63,70,0.15)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" stroke="#52525b" fontSize={9} tickLine={false} />
                <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                <Tooltip formatter={(value) => `${value > 0 ? '+' : ''}${value} hrs`} />
                <ReferenceLine y={0} stroke="#52525b" />
                <Bar dataKey="Debt" radius={[4, 4, 0, 0]}>
                  {sleepDebtData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.Debt >= 0 ? '#10b981' : '#ef4444'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ChartCard>
          </div>
        </div>
      )}
    </div>
  )
}
