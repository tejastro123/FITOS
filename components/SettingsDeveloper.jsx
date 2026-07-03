import React, { useState, useEffect } from 'react'
import { sensorManager } from '../services/sensors.js'
import { dbInstance } from '../services/db.js'
import { nativeBridge } from '../services/native.js'
import { useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

export default function SettingsDeveloper({ hapticsEnabled }) {
  const queryClient = useQueryClient()
  const [sensorsData, setSensorsData] = useState(() => sensorManager.state)
  const [isGeneratingMock, setIsGeneratingMock] = useState(false)
  const [logs, setLogs] = useState([
    { time: new Date().toLocaleTimeString(), type: 'info', msg: 'Developer Playground mounted.' },
  ])

  const addLog = (type, msg) => {
    setLogs((prev) => [
      { time: new Date().toLocaleTimeString(), type, msg },
      ...prev.slice(0, 20),
    ])
  }

  // Active sensor telemetry loop
  useEffect(() => {
    sensorManager.start((data) => {
      setSensorsData({ ...data })
    })
    addLog('info', 'Hardware telemetry stream opened')

    return () => {
      sensorManager.stop()
    }
  }, [])

  const triggerHapticTest = async (style) => {
    if (hapticsEnabled) {
      await nativeBridge.triggerHaptic(style)
      addLog('success', `Triggered haptic style: ${style}`)
    } else {
      toast.error('Haptics disabled in settings.')
    }
  }

  // Populate Mock Data
  const handleGenerateMockData = async () => {
    setIsGeneratingMock(true)
    const tid = toast.loading('Populating mock health records...')
    addLog('warning', 'Starting database mock injection')

    try {
      const today = new Date()
      // Generate 14 days of logs
      for (let i = 14; i >= 0; i--) {
        const d = new Date()
        d.setDate(today.getDate() - i)
        const dateStr = d.toISOString().slice(0, 10)

        // 1. Step Count (5,000 to 14,000 steps)
        const steps = Math.floor(Math.random() * 9000) + 5000
        await dbInstance.put('steps', dateStr, steps)

        // 2. Hydration (1,200 to 3,500 ml)
        const water = Math.floor(Math.random() * 2300) + 1200
        await dbInstance.put('water', dateStr, water)

        // 3. Sleep (5.5 to 9.2 hours)
        const sleepHours = parseFloat((Math.random() * 3.7 + 5.5).toFixed(1))
        const sleepQuality = Math.floor(Math.random() * 40) + 60 // 60% to 100%
        await dbInstance.put('sleep', dateStr, {
          date: dateStr,
          duration: sleepHours,
          quality: sleepQuality,
          notes: 'Simulated sleep log',
        })

        // 4. Weight (smooth trend from 85kg down to 82.5kg)
        const progressPct = (14 - i) / 14
        const weight = parseFloat((85 - progressPct * 2.5 + (Math.random() * 0.4 - 0.2)).toFixed(2))
        // We write to weights log table
        await dbInstance.put('weights', dateStr, weight)
      }

      // Populate current weight
      await dbInstance.put('weights', 'current', 82.5)

      // Invalidate queries so dashboard/analytics views reflect new data immediately
      queryClient.invalidateQueries()
      addLog('success', 'Mock data injection complete for steps, water, sleep, and weights.')
      toast.success('Mock data injected successfully!', { id: tid })
      if (hapticsEnabled) nativeBridge.triggerHaptic('success')
    } catch (e) {
      console.error(e)
      addLog('error', `Mock injection failed: ${e.message}`)
      toast.error('Mock injection failed.', { id: tid })
    } finally {
      setIsGeneratingMock(false)
    }
  }

  const handleClearAllTelemetryData = async () => {
    if (!confirm('Clear all steps, weights, sleep, and water records? This leaves profile configuration intact.')) return
    const tid = toast.loading('Purging logs...')
    try {
      const tables = ['steps', 'water', 'sleep', 'weights', 'journal', 'mealsLog']
      for (const t of tables) {
        await dbInstance.clear(t)
      }
      queryClient.invalidateQueries()
      addLog('warning', 'Logs purged.')
      toast.success('Activity logs cleared!', { id: tid })
      if (hapticsEnabled) nativeBridge.triggerHaptic('warning')
    } catch (e) {
      toast.error('Purge failed.', { id: tid })
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 1. Live Sensor Telemetry */}
      <div
        className="glass-panel rounded-2xl p-6"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-1 flex items-center gap-2">
          <span>📡</span> Hardware Sensor Telemetry
        </h3>
        <p className="text-[11px] text-zinc-500 mb-6">
          Real-time readings from device accelerometer, gyroscope, and orientation sensors.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-zinc-950/40 border border-zinc-900/60 rounded-xl space-y-2">
            <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest block">Accelerometer</span>
            <div className="grid grid-cols-3 gap-2 font-mono text-xs">
              <div>
                <span className="text-[9px] text-zinc-650 block">X-axis</span>
                <span className="text-white font-bold">{sensorsData.accelX?.toFixed(3) || '0.000'}</span>
              </div>
              <div>
                <span className="text-[9px] text-zinc-650 block">Y-axis</span>
                <span className="text-white font-bold">{sensorsData.accelY?.toFixed(3) || '0.000'}</span>
              </div>
              <div>
                <span className="text-[9px] text-zinc-650 block">Z-axis</span>
                <span className="text-white font-bold">{sensorsData.accelZ?.toFixed(3) || '0.000'}</span>
              </div>
            </div>
          </div>

          <div className="p-4 bg-zinc-950/40 border border-zinc-900/60 rounded-xl space-y-2">
            <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest block">Gyroscope (Rotational)</span>
            <div className="grid grid-cols-3 gap-2 font-mono text-xs">
              <div>
                <span className="text-[9px] text-zinc-650 block">Alpha</span>
                <span className="text-white font-bold">{sensorsData.gyroAlpha?.toFixed(2) || '0.00'}°</span>
              </div>
              <div>
                <span className="text-[9px] text-zinc-650 block">Beta</span>
                <span className="text-white font-bold">{sensorsData.gyroBeta?.toFixed(2) || '0.00'}°</span>
              </div>
              <div>
                <span className="text-[9px] text-zinc-650 block">Gamma</span>
                <span className="text-white font-bold">{sensorsData.gyroGamma?.toFixed(2) || '0.00'}°</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Mock Data Generator */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div
          className="glass-panel rounded-2xl p-6 flex flex-col justify-between"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-1 flex items-center gap-2">
              <span>💉</span> Mock Data Generator
            </h3>
            <p className="text-[11px] text-zinc-500 mb-6">
              Populate steps, weights, water, and sleep logs for the last 14 days to test charts immediately.
            </p>
          </div>

          <div className="space-y-2">
            <button
              onClick={handleGenerateMockData}
              disabled={isGeneratingMock}
              className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:opacity-40 text-zinc-950 text-xs font-black transition-all active:scale-95 shadow-md shadow-orange-500/10"
            >
              {isGeneratingMock ? '💉 Injecting records...' : 'Inject 14-Day Simulation Data'}
            </button>
            <button
              onClick={handleClearAllTelemetryData}
              className="w-full py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white text-xs font-bold transition-all active:scale-95"
            >
              Purge Activity Log Tables
            </button>
          </div>
        </div>

        {/* Haptic Tester Sandbox */}
        <div
          className="glass-panel rounded-2xl p-6 flex flex-col justify-between"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-1 flex items-center gap-2">
              <span>📳</span> Haptics Simulator
            </h3>
            <p className="text-[11px] text-zinc-550 mb-6">
              Send haptic impulse vibration commands directly to the Capacitor bridge.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {['light', 'medium', 'heavy', 'success', 'warning', 'error'].map((style) => (
              <button
                key={style}
                onClick={() => triggerHapticTest(style)}
                className="py-2.5 rounded-lg bg-zinc-950/40 border border-zinc-900 text-[10px] font-mono font-bold capitalize text-zinc-300 hover:text-white transition-all active:scale-95"
              >
                {style}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Dev Log Console */}
      <div
        className="glass-panel rounded-2xl p-6"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <h3 className="text-sm font-bold text-zinc-300 uppercase tracking-wider mb-4 flex items-center gap-2">
          <span>🖥️</span> Debug Log Console
        </h3>

        <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1 font-mono text-[9px]">
          {logs.map((l, i) => (
            <div key={i} className="flex gap-2.5 border-b border-zinc-900/30 pb-1">
              <span className="text-zinc-650">{l.time}</span>
              <span
                className={
                  l.type === 'error'
                    ? 'text-red-400 font-bold'
                    : l.type === 'warning'
                    ? 'text-orange-400 font-bold'
                    : l.type === 'success'
                    ? 'text-emerald-400 font-bold'
                    : 'text-sky-400'
                }
              >
                [{l.type.toUpperCase()}]
              </span>
              <span className="text-zinc-300">{l.msg}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
