import { useMemo, useState, useEffect, useCallback } from 'react'

import toast from 'react-hot-toast'

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid,
  LineChart,
  Line,
  Legend,
} from 'recharts'

import {
  useProfile,
  useWeights,
  useMeasurements,
  useLogWeight,
  useSetMeasurement,
} from '../hooks/useFitQuery.js'
import { useLongPress } from '../hooks/useLongPress.js'
import { usePinchZoom } from '../hooks/usePinchZoom.js'

import { dbInstance } from '../services/db.js'
import { nativeBridge } from '../services/native.js'

import { useContextMenu, weightMenuItems } from './ContextMenu.jsx'

const WEEKS = ['Week 1', 'Week 2', 'Week 3', 'Week 4']

// ── PhotoTimelineCard (extract to avoid hooks-in-map) ──────────────────────
function PhotoTimelineCard({
  photo,
  beforePhotoId,
  afterPhotoId,
  onSetBefore,
  onSetAfter,
  onDelete,
  onPreview,
  onShowMenu,
}) {
  const longPress = useLongPress(() => {
    nativeBridge.triggerHaptic('warning')
    onShowMenu(window.innerWidth / 2, window.innerHeight / 2, photo)
  })

  return (
    <div
      onContextMenu={(e) => {
        e.preventDefault()
        onShowMenu(e.clientX, e.clientY, photo)
      }}
      {...longPress}
      className="group relative rounded-xl border border-zinc-850 bg-zinc-900/60 overflow-hidden flex flex-col transition-all hover:border-zinc-700"
    >
      <div
        className="relative aspect-square overflow-hidden bg-zinc-950 cursor-pointer"
        onClick={() => onPreview(photo)}
      >
        <img
          src={photo.image}
          alt="Progress"
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <span className="text-white text-xs font-black px-2.5 py-1.5 rounded-lg bg-zinc-900/80 border border-zinc-800">
            VIEW
          </span>
        </div>
      </div>

      <div className="p-3 space-y-1 bg-zinc-900/40">
        <p className="text-[9px] text-zinc-500 font-bold">
          {new Date(photo.timestamp).toLocaleDateString()}
        </p>
        <p className="text-xs font-extrabold text-white truncate">
          {photo.weight ? `${photo.weight} kg` : 'Weight: —'}
        </p>
        {photo.notes && <p className="text-[10px] text-zinc-400 truncate mt-0.5">{photo.notes}</p>}

        <div className="grid grid-cols-2 gap-1.5 pt-2">
          <button
            onClick={() => onSetBefore(photo.id)}
            className={`py-1 rounded text-[8px] font-black border transition-all ${
              beforePhotoId === photo.id
                ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
                : 'bg-zinc-855 border-zinc-750 text-zinc-400 hover:bg-zinc-800'
            }`}
          >
            Before
          </button>
          <button
            onClick={() => onSetAfter(photo.id)}
            className={`py-1 rounded text-[8px] font-black border transition-all ${
              afterPhotoId === photo.id
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-zinc-855 border-zinc-750 text-zinc-400 hover:bg-zinc-800'
            }`}
          >
            After
          </button>
        </div>
        <button
          onClick={() => onDelete(photo.id)}
          className="w-full py-1 mt-1 rounded text-[8px] font-bold bg-zinc-950 hover:bg-red-500/10 text-zinc-500 hover:text-red-400 transition-all border border-zinc-900"
        >
          Delete Photo
        </button>
      </div>
    </div>
  )
}

export default function Progress() {
  const { data: profile } = useProfile()
  const { data: weights = {} } = useWeights()
  const { data: measurements = {} } = useMeasurements()
  const { show: showMenu } = useContextMenu()
  const weightZoom = usePinchZoom()
  const measurementZoom = usePinchZoom()

  const { mutate: logWeight } = useLogWeight()
  const { mutate: setMeasurement } = useSetMeasurement()

  const [timelinePhotos, setTimelinePhotos] = useState([])
  const [beforePhotoId, setBeforePhotoId] = useState(
    () => localStorage.getItem('fitos_before_photo_id') || ''
  )
  const [afterPhotoId, setAfterPhotoId] = useState(
    () => localStorage.getItem('fitos_after_photo_id') || ''
  )
  const [capturedImage, setCapturedImage] = useState(null)
  const [photoFormWeight, setPhotoFormWeight] = useState('')
  const [photoFormNotes, setPhotoFormNotes] = useState('')
  const [previewPhoto, setPreviewPhoto] = useState(null)

  const loadPhotos = async () => {
    try {
      const allPhotos = await dbInstance.getAll('photos')
      const filtered = allPhotos
        .filter((p) => p && p.id && p.id.startsWith('photo-'))
        .sort((a, b) => b.timestamp - a.timestamp)
      setTimelinePhotos(filtered)
    } catch (e) {
      console.warn('Failed to load progress photos:', e)
    }
  }

  useEffect(() => {
    loadPhotos()
  }, [])

  const handleStartCapture = async () => {
    try {
      const img = await nativeBridge.takePhoto({
        cropSquare: false,
        quality: 0.8,
        width: 800,
        height: 800,
      })
      if (img) {
        setCapturedImage(img)
        setPhotoFormWeight(current || '')
        setPhotoFormNotes('')
      }
    } catch (e) {
      console.error(e)
      toast.error('Failed to capture photo')
    }
  }

  const handleSaveCaptured = async () => {
    const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
    try {
      const newPhoto = {
        id: `photo-${Date.now()}`,
        timestamp: Date.now(),
        image: capturedImage,
        weight: photoFormWeight ? parseFloat(photoFormWeight) : '',
        notes: photoFormNotes || '',
        updatedAt: Date.now(),
      }

      await dbInstance.put('photos', newPhoto.id, newPhoto)

      const { syncEngine } = await import('../services/sync.js')
      syncEngine.queueLocalUpdate('photos', newPhoto.id)

      await loadPhotos()

      if (!beforePhotoId) {
        setBeforePhotoId(newPhoto.id)
        localStorage.setItem('fitos_before_photo_id', newPhoto.id)
      } else if (!afterPhotoId && beforePhotoId !== newPhoto.id) {
        setAfterPhotoId(newPhoto.id)
        localStorage.setItem('fitos_after_photo_id', newPhoto.id)
      }

      setCapturedImage(null)
      toast.success('Progress photo logged successfully!', {
        style: {
          background: '#18181b',
          color: '#fff',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          fontSize: '12px',
          fontWeight: 'bold',
          borderRadius: '12px',
        },
      })
      if (hapticsEnabled) nativeBridge.triggerHaptic('success')
    } catch (e) {
      console.error(e)
      toast.error('Error saving progress photo')
    }
  }

  const beforePhoto = timelinePhotos.find((p) => p.id === beforePhotoId)
  const afterPhoto = timelinePhotos.find((p) => p.id === afterPhotoId)

  const handleSetBefore = (id) => {
    const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
    setBeforePhotoId(id)
    localStorage.setItem('fitos_before_photo_id', id)
    toast.success('Set as Baseline Photo')
    if (hapticsEnabled) nativeBridge.triggerHaptic('selection')
  }

  const handleSetAfter = (id) => {
    const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
    setAfterPhotoId(id)
    localStorage.setItem('fitos_after_photo_id', id)
    toast.success('Set as Progress Photo')
    if (hapticsEnabled) nativeBridge.triggerHaptic('selection')
  }

  const handleDeletePhoto = async (id) => {
    const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
    if (confirm('Are you sure you want to delete this progress photo from your timeline?')) {
      try {
        await dbInstance.delete('photos', id)
        const { syncEngine } = await import('../services/sync.js')
        syncEngine.queueLocalUpdate('photos', id)

        if (beforePhotoId === id) {
          setBeforePhotoId('')
          localStorage.removeItem('fitos_before_photo_id')
        }
        if (afterPhotoId === id) {
          setAfterPhotoId('')
          localStorage.removeItem('fitos_after_photo_id')
        }

        await loadPhotos()
        toast.success('Photo removed from timeline.')
        if (hapticsEnabled) nativeBridge.triggerHaptic('warning')
      } catch (e) {
        console.error(e)
        toast.error('Failed to delete photo')
      }
    }
  }

  const start = +(profile?.startWeight || 100)
  const goal = +(profile?.goalWeight || 80)
  const current = +(Object.values(weights).filter(Boolean).slice(-1)[0] || start)
  const lost = Math.max(0, start - current).toFixed(1)
  const remaining = Math.max(0, current - goal).toFixed(1)
  const totalToLose = start - goal
  const progressPct =
    totalToLose > 0 ? Math.min(100, Math.round(((start - current) / totalToLose) * 100)) : 0

  // Recharts Data Prep - Weight
  const chartData = useMemo(() => {
    return [
      { name: 'Start', Weight: start, Goal: goal },
      ...WEEKS.map((w, i) => ({
        name: w,
        Weight: weights[i] ? +weights[i] : undefined,
        Goal: goal,
      })),
    ]
  }, [weights, start, goal])

  // Recharts Data Prep - Measurements
  const measurementChartData = useMemo(() => {
    return WEEKS.map((w, i) => ({
      name: w,
      Waist: measurements[`waist-${i}`] ? parseFloat(measurements[`waist-${i}`]) : undefined,
      Chest: measurements[`chest-${i}`] ? parseFloat(measurements[`chest-${i}`]) : undefined,
      Hips: measurements[`hips-${i}`] ? parseFloat(measurements[`hips-${i}`]) : undefined,
    }))
  }, [measurements])

  // Custom tooltips
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 shadow-xl">
          <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-1">
            {payload[0].payload.name}
          </p>
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-black text-orange-400">Weight: {payload[0].value}kg</span>
            <span className="text-[11px] text-emerald-400">Goal: {payload[0].payload.Goal}kg</span>
          </div>
        </div>
      )
    }
    return null
  }

  const MeasurementTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 shadow-xl text-xs space-y-1">
          <p className="text-zinc-500 font-bold uppercase tracking-wider">
            {payload[0].payload.name}
          </p>
          {payload.map((p) => (
            <div key={p.name} className="font-bold" style={{ color: p.color }}>
              {p.name}: {p.value} cm
            </div>
          ))}
        </div>
      )
    }
    return null
  }

  const METRICS = [
    { key: 'waist', label: 'Waist (cm)', target: 'Reduce' },
    { key: 'chest', label: 'Chest (cm)', target: 'Maintain' },
    { key: 'hips', label: 'Hips (cm)', target: 'Reduce' },
    { key: 'pushups', label: 'Push-ups (max)', target: 'Increase' },
    { key: 'plank', label: 'Plank Hold (sec)', target: 'Increase' },
  ]

  const bmi = profile?.heightCm ? +(current / Math.pow(profile.heightCm / 100, 2)).toFixed(1) : null
  const bmiCat = !bmi
    ? '—'
    : bmi < 18.5
      ? 'Underweight'
      : bmi < 25
        ? 'Normal'
        : bmi < 30
          ? 'Overweight'
          : 'Obese'
  const bmiColor = !bmi ? '#71717a' : bmi < 25 ? '#10b981' : bmi < 30 ? '#f59e0b' : '#ef4444'

  return (
    <div className="space-y-6">
      {/* Key stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: 'Current Weight',
            value: `${current}kg`,
            sub: `Started at ${start}kg`,
            color: '#f97316',
          },
          {
            label: 'Weight Lost',
            value: `${lost}kg`,
            sub: `${progressPct}% to goal`,
            color: '#10b981',
          },
          { label: 'Remaining', value: `${remaining}kg`, sub: `Goal: ${goal}kg`, color: '#0ea5e9' },
          { label: 'BMI', value: bmi || '—', sub: bmiCat, color: bmiColor },
        ].map(({ label, value, sub, color }) => (
          <div key={label} className="stat-card">
            <div className="text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color }}>
              {label}
            </div>
            <div className="text-2xl font-black text-white">{value}</div>
            <div className="text-[11px] text-zinc-500 mt-0.5">{sub}</div>
          </div>
        ))}
      </div>

      {/* Goal progress */}
      <div
        className="glass-panel rounded-2xl p-5"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-bold text-white">🎯 Goal Progress</h3>
          <span className="text-sm font-black" style={{ color: '#10b981' }}>
            {progressPct}%
          </span>
        </div>
        <div className="progress-bar h-3">
          <div
            className="progress-fill h-3"
            style={{
              width: `${progressPct}%`,
              background: 'linear-gradient(90deg,#f97316,#10b981)',
            }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-zinc-500 mt-2">
          <span>Start: {start}kg</span>
          <span>Goal: {goal}kg</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weight Trend Area Chart */}
        <div
          className="glass-panel rounded-2xl p-6"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <div className="mb-4">
            <h3 className="font-bold text-white">📉 Weight Trend</h3>
            <p className="text-xs text-zinc-500 mt-0.5">Log your weekly weight to track progress</p>
          </div>

          <div
            className="h-56 w-full rounded-xl p-2 mb-4 relative overflow-hidden"
            style={{
              background: 'rgba(9,9,11,0.6)',
              border: '1px solid rgba(255,255,255,0.04)',
              touchAction: 'none',
            }}
            {...weightZoom.bind}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                transform: `scale(${weightZoom.scale})`,
                transformOrigin: 'center center',
                transition: weightZoom.scale === 1 ? 'transform 0.15s ease-out' : 'none',
              }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 15, right: 15, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f97316" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    stroke="rgba(63,63,70,0.2)"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    stroke="#52525b"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    domain={['dataMin - 5', 'dataMax + 5']}
                    stroke="#52525b"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <ReferenceLine
                    y={goal}
                    stroke="#10b981"
                    strokeDasharray="3 3"
                    label={{ value: 'Goal', fill: '#10b981', fontSize: 10, position: 'right' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="Weight"
                    stroke="#f97316"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorWeight)"
                    connectNulls
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            {weightZoom.scale > 1 && (
              <button
                onClick={weightZoom.resetZoom}
                className="absolute bottom-2 right-2 px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-[10px] font-black text-white shadow-lg border border-orange-400/40"
              >
                🔍 Reset Zoom ({weightZoom.scale.toFixed(1)}x)
              </button>
            )}
          </div>

          {/* Weight inputs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {WEEKS.map((w, i) => (
              <div key={w}>
                <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">
                  {w} Weight
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={weights[i] || ''}
                  onChange={(e) => logWeight({ weekIdx: i, val: e.target.value })}
                  placeholder="kg"
                  className="input-field text-sm py-2"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Measurement Trend Line Chart */}
        <div
          className="glass-panel rounded-2xl p-6"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <div className="mb-4">
            <h3 className="font-bold text-white">📐 Measurement Trends</h3>
            <p className="text-xs text-zinc-500 mt-0.5">Visualize physical dimensions over time</p>
          </div>

          <div
            className="h-56 w-full rounded-xl p-2 mb-4 relative overflow-hidden"
            style={{
              background: 'rgba(9,9,11,0.6)',
              border: '1px solid rgba(255,255,255,0.04)',
              touchAction: 'none',
            }}
            {...measurementZoom.bind}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                transform: `scale(${measurementZoom.scale})`,
                transformOrigin: 'center center',
                transition: measurementZoom.scale === 1 ? 'transform 0.15s ease-out' : 'none',
              }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={measurementChartData}
                  margin={{ top: 15, right: 15, left: -25, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="rgba(63,63,70,0.2)"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    stroke="#52525b"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    domain={['dataMin - 10', 'dataMax + 10']}
                    stroke="#52525b"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip content={<MeasurementTooltip />} />
                  <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '10px' }} />
                  <Line
                    type="monotone"
                    dataKey="Waist"
                    stroke="#f97316"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="Chest"
                    stroke="#0ea5e9"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="Hips"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            {measurementZoom.scale > 1 && (
              <button
                onClick={measurementZoom.resetZoom}
                className="absolute bottom-2 right-2 px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-[10px] font-black text-white shadow-lg border border-orange-400/40"
              >
                🔍 Reset Zoom ({measurementZoom.scale.toFixed(1)}x)
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Body measurements */}
      <div
        className="glass-panel rounded-2xl p-6"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <h3 className="font-bold text-white mb-2">📐 Body Measurements</h3>
        <p className="text-xs text-zinc-500 mb-5">
          Track dimensions weekly for a complete body composition picture
        </p>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-zinc-800/60">
                <th className="py-3 pr-4 text-xs font-bold text-zinc-500 uppercase tracking-wider text-left min-w-[140px]">
                  Metric
                </th>
                {WEEKS.map((w) => (
                  <th
                    key={w}
                    className="py-3 text-xs font-bold text-zinc-500 uppercase text-center w-28"
                  >
                    {w}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900/40">
              {METRICS.map(({ key, label, target }) => (
                <tr key={key} className="hover:bg-zinc-900/15">
                  <td className="py-3 pr-4">
                    <div className="text-xs font-bold text-zinc-200">{label}</div>
                    <div className="text-[10px] text-zinc-500">Target: {target}</div>
                  </td>
                  {WEEKS.map((_, i) => (
                    <td key={i} className="py-3 text-center">
                      <input
                        type="text"
                        value={measurements[`${key}-${i}`] || ''}
                        onChange={(e) =>
                          setMeasurement({ key: `${key}-${i}`, val: e.target.value })
                        }
                        placeholder="—"
                        className="w-16 bg-zinc-900 rounded-lg py-1.5 px-2 text-xs font-bold text-white text-center focus:outline-none transition-all"
                        style={{ border: '1px solid rgba(63,63,70,0.6)' }}
                        onFocus={(e) => {
                          e.target.style.borderColor = 'rgba(249,115,22,0.5)'
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = 'rgba(63,63,70,0.6)'
                        }}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 📸 Visual Progress Timeline */}
      <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-white text-base">📸 Body Transformation Timeline</h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Securely store progress photos offline. Images are compressed and EXIF metadata is
              stripped automatically.
            </p>
          </div>
          <button
            onClick={handleStartCapture}
            className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 transition-all shadow-lg hover:shadow-orange-500/10 active:scale-95"
          >
            <span>📷</span> Log Progress Photo
          </button>
        </div>

        {/* Before / After Comparison */}
        <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl p-4 space-y-3">
          <div className="flex justify-between items-center">
            <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
              Before & After Comparison
            </h4>
            {(beforePhoto || afterPhoto) && (
              <button
                onClick={() => window.dispatchEvent(new CustomEvent('fitos-open-share'))}
                className="px-2.5 py-1 rounded-lg bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 border border-orange-500/20 text-[10px] font-bold transition-all flex items-center gap-1"
              >
                📤 Share Comparison
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Before Photo Card */}
            <div className="relative h-64 rounded-xl overflow-hidden border border-zinc-800 bg-zinc-950 flex flex-col justify-center items-center text-center p-4">
              {beforePhoto ? (
                <>
                  <img
                    src={beforePhoto.image}
                    alt="Before"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-zinc-950/80 backdrop-blur-sm border border-zinc-800 text-[9px] font-black text-orange-400 uppercase tracking-widest">
                    Baseline
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 text-left">
                    <p className="text-[10px] text-zinc-400 font-bold">
                      {new Date(beforePhoto.timestamp).toLocaleDateString()}
                    </p>
                    <h5 className="font-black text-sm text-white">
                      {beforePhoto.weight ? `${beforePhoto.weight} kg` : 'Weight: —'}
                    </h5>
                  </div>
                </>
              ) : (
                <div className="space-y-2">
                  <span className="text-2xl">🎬</span>
                  <p className="text-xs font-bold text-zinc-400">No Baseline Set</p>
                  <p className="text-[10px] text-zinc-600 max-w-[200px]">
                    Select "Set as Before" on any logged progress photo below.
                  </p>
                </div>
              )}
            </div>

            {/* After Photo Card */}
            <div className="relative h-64 rounded-xl overflow-hidden border border-zinc-800 bg-zinc-950 flex flex-col justify-center items-center text-center p-4">
              {afterPhoto ? (
                <>
                  <img
                    src={afterPhoto.image}
                    alt="After"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-zinc-950/80 backdrop-blur-sm border border-zinc-800 text-[9px] font-black text-emerald-400 uppercase tracking-widest">
                    Current
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 text-left">
                    <p className="text-[10px] text-zinc-400 font-bold">
                      {new Date(afterPhoto.timestamp).toLocaleDateString()}
                    </p>
                    <h5 className="font-black text-sm text-white">
                      {afterPhoto.weight ? `${afterPhoto.weight} kg` : 'Weight: —'}
                    </h5>
                  </div>
                </>
              ) : (
                <div className="space-y-2">
                  <span className="text-2xl">⚡</span>
                  <p className="text-xs font-bold text-zinc-400">No Current Progress Set</p>
                  <p className="text-[10px] text-zinc-600 max-w-[200px]">
                    Select "Set as After" on any logged progress photo below.
                  </p>
                </div>
              )}
            </div>
          </div>

          {beforePhoto && afterPhoto && (
            <div className="pt-2 text-center text-xs text-zinc-400 font-medium">
              Comparison Period:{' '}
              <span className="text-white font-bold">
                {Math.round(
                  Math.abs(afterPhoto.timestamp - beforePhoto.timestamp) / (1000 * 60 * 60 * 24)
                )}{' '}
                days
              </span>
              {beforePhoto.weight && afterPhoto.weight && (
                <>
                  {' · '} Weight Change:{' '}
                  <span
                    className={`font-bold ${beforePhoto.weight - afterPhoto.weight >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}
                  >
                    {beforePhoto.weight - afterPhoto.weight >= 0 ? '-' : '+'}
                    {Math.abs(beforePhoto.weight - afterPhoto.weight).toFixed(1)} kg
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Gallery / Timeline Grid */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
            All Logged Photos ({timelinePhotos.length})
          </h4>

          {timelinePhotos.length === 0 ? (
            <div className="text-center py-10 rounded-2xl bg-zinc-900/10 border border-dashed border-zinc-850/80">
              <span className="text-4xl">📸</span>
              <p className="text-xs text-zinc-400 font-bold mt-2">No progress photos logged yet</p>
              <p className="text-[10px] text-zinc-500 mt-1">
                Add your first photo to begin your body transformation timeline.
              </p>
              <button
                onClick={handleStartCapture}
                className="mt-4 px-4 py-2 bg-zinc-900 border border-zinc-800 text-[11px] font-bold text-zinc-200 rounded-xl hover:bg-zinc-800 transition-all"
              >
                Start Timeline
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {timelinePhotos.map((photo) => (
                <PhotoTimelineCard
                  key={photo.id}
                  photo={photo}
                  beforePhotoId={beforePhotoId}
                  afterPhotoId={afterPhotoId}
                  onSetBefore={handleSetBefore}
                  onSetAfter={handleSetAfter}
                  onDelete={handleDeletePhoto}
                  onPreview={setPreviewPhoto}
                  onShowMenu={(x, y, photoObj) =>
                    showMenu(
                      x,
                      y,
                      weightMenuItems({
                        onEdit: () => {
                          setPreviewPhoto(photoObj)
                          toast('✏️ Editing options details in viewer', {
                            style: {
                              background: '#18181b',
                              color: '#fff',
                              borderRadius: '12px',
                              fontSize: '12px',
                            },
                          })
                        },
                        onDelete: () => handleDeletePhoto(photoObj.id),
                        onCompare: () => {
                          if (beforePhotoId && beforePhotoId !== photoObj.id) {
                            handleSetAfter(photoObj.id)
                          } else {
                            handleSetBefore(photoObj.id)
                          }
                        },
                        onViewTrend: () => {
                          const trendHeader = document.querySelector('h3')
                          if (trendHeader) trendHeader.scrollIntoView({ behavior: 'smooth' })
                          toast('📊 Scrolled to Trend Analysis', {
                            style: {
                              background: '#18181b',
                              color: '#fff',
                              borderRadius: '12px',
                              fontSize: '12px',
                            },
                          })
                        },
                      })
                    )
                  }
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Captured Image Options Modal */}
      {capturedImage && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-zinc-900 border border-zinc-800/80 p-5 space-y-4 shadow-2xl">
            <h3 className="font-bold text-zinc-100 text-sm text-center">📸 Log Progress Photo</h3>

            <div className="aspect-square rounded-xl overflow-hidden bg-zinc-950 border border-zinc-850">
              <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">
                  Current Weight (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={photoFormWeight}
                  onChange={(e) => setPhotoFormWeight(e.target.value)}
                  className="input-field py-2 text-sm"
                  placeholder="e.g. 78.5"
                />
              </div>

              <div>
                <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">
                  Notes / Description
                </label>
                <textarea
                  value={photoFormNotes}
                  onChange={(e) => setPhotoFormNotes(e.target.value)}
                  className="input-field py-2 text-xs h-16 resize-none"
                  placeholder="How do you feel? Notes on physique, energy, pump..."
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => setCapturedImage(null)}
                className="w-full py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-900 text-zinc-400 font-semibold text-xs border border-zinc-800/80 transition-all"
              >
                Discard
              </button>
              <button
                onClick={handleSaveCaptured}
                className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs transition-all"
              >
                Save Photo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Photo Lightbox Modal */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-zinc-950/95 backdrop-blur-sm"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="relative w-full max-w-lg rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setPreviewPhoto(null)}
              className="absolute top-3 right-3 w-7 h-7 flex items-center justify-center rounded-full bg-zinc-950/80 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white transition-all text-xs font-bold"
            >
              ✕
            </button>

            <div className="rounded-xl overflow-hidden bg-zinc-950 border border-zinc-850">
              <img
                src={previewPhoto.image}
                alt="High Res"
                className="w-full max-h-[450px] object-contain"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                  {new Date(previewPhoto.timestamp).toLocaleDateString()}
                </span>
                <span className="text-xs font-black text-orange-400">
                  {previewPhoto.weight ? `${previewPhoto.weight} kg` : 'Weight: —'}
                </span>
              </div>
              {previewPhoto.notes ? (
                <p className="text-xs text-zinc-300 bg-zinc-950/40 p-3 rounded-lg border border-zinc-850/50 leading-relaxed">
                  {previewPhoto.notes}
                </p>
              ) : (
                <p className="text-xs text-zinc-500 italic">No notes recorded.</p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-zinc-850">
              <button
                onClick={() => {
                  handleSetBefore(previewPhoto.id)
                  setPreviewPhoto(null)
                }}
                className="px-3 py-1.5 rounded-lg bg-zinc-855 text-xs font-bold text-zinc-200 border border-zinc-700/60 hover:bg-zinc-800 transition-all"
              >
                Set Before
              </button>
              <button
                onClick={() => {
                  handleSetAfter(previewPhoto.id)
                  setPreviewPhoto(null)
                }}
                className="px-3 py-1.5 rounded-lg bg-zinc-855 text-xs font-bold text-zinc-200 border border-zinc-700/60 hover:bg-zinc-800 transition-all"
              >
                Set After
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
