/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react'

import toast from 'react-hot-toast'

import { nativeBridge } from '../services/native.js'
import { sensorManager } from '../services/sensors.js'


export default function SettingsSensors({ hapticsEnabled }) {
  const [sensorsData, setSensorsData] = useState(() => sensorManager.state)
  const [sensorPermissions, setSensorPermissions] = useState({ motion: false, gps: false })
  const [isSensorActive, setIsSensorActive] = useState(false)

  // Start telemetry loop on mount, stop on unmount
  useEffect(() => {
    sensorManager.start((data) => {
      setSensorsData({ ...data })
    })
    setIsSensorActive(true)
    return () => {
      sensorManager.stop()
      setIsSensorActive(false)
    }
  }, [])

  const handleRequestSensorPermissions = async () => {
    try {
      const status = await sensorManager.requestPermissions()
      setSensorPermissions(status)
      if (status.motion || status.gps) {
        toast.success('Telemetry sensor access authorized!')
        if (hapticsEnabled) await nativeBridge.triggerHaptic('success')
      } else {
        toast.error('Permissions denied or unsupported on this device.')
        if (hapticsEnabled) await nativeBridge.triggerHaptic('warning')
      }
    } catch (e) {
      console.warn('Failed requesting permissions:', e)
      toast.error('Permission request failed.')
    }
  }

  const handleResetSteps = () => {
    sensorManager.resetSteps()
    toast.success('Step counter reset to zero.', { icon: '🔄' })
    if (hapticsEnabled) nativeBridge.triggerHaptic('medium')
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Panel - Permissions & Overview */}
      <div
        className="glass-panel rounded-2xl p-6 border border-zinc-800/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative overflow-hidden"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="space-y-1 relative z-10">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
            </span>
            <h3 className="font-bold text-white text-base">📡 Live Device Telemetry Engine</h3>
          </div>
          <p className="text-xs text-zinc-550 max-w-xl leading-relaxed">
            FitOS X actively monitors your devices physical sensors in real-time to compute
            step dynamics, orientation shifts, location tracking, and environmental ambient
            conditions.
          </p>
        </div>

        <div className="flex gap-2 w-full md:w-auto relative z-10">
          <button
            onClick={handleRequestSensorPermissions}
            className="flex-1 md:flex-none px-4 py-2 bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 font-sans active:scale-95"
          >
            🔑 Authorize Sensors
          </button>
          <button
            onClick={handleResetSteps}
            className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl text-xs font-bold transition-all active:scale-95"
          >
            Reset Steps
          </button>
        </div>
      </div>

      {/* Sensor Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* 1. Step Counter */}
        <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex flex-col justify-between space-y-4">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2">
              <span className="text-xl">🚶</span>
              <div>
                <h4 className="font-bold text-xs text-white">Step Counter</h4>
                <span className="text-[9px] text-zinc-500 uppercase tracking-widest block mt-0.5">
                  Pedometrics
                </span>
              </div>
            </div>
            <span
              className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${sensorsData.stepCounter.status === 'Active' || sensorsData.stepCounter.status === 'Simulated'
                ? 'bg-emerald-500/10 text-emerald-400'
                : 'bg-orange-500/10 text-orange-400'
                }`}
            >
              {sensorsData.stepCounter.status}
            </span>
          </div>

          <div className="flex flex-col items-center justify-center py-2 relative">
            <div className="text-4xl font-black text-white font-mono tracking-tight">
              {sensorsData.stepCounter.steps}
            </div>
            <span className="text-[10px] text-zinc-500 font-bold uppercase mt-1">
              Steps Detected
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                sensorManager.triggerSimulatedWalk(1)
                if (hapticsEnabled) nativeBridge.triggerHaptic('light')
              }}
              className="py-1.5 bg-zinc-950 border border-zinc-900 hover:bg-zinc-900/60 text-[10px] font-bold text-zinc-300 rounded-lg transition-all active:scale-95"
            >
              +1 Step
            </button>
            <button
              onClick={() => {
                sensorManager.triggerSimulatedWalk(10)
                if (hapticsEnabled) nativeBridge.triggerHaptic('medium')
              }}
              className="py-1.5 bg-emerald-500 text-zinc-950 text-[10px] font-black rounded-lg hover:bg-emerald-400 transition-all active:scale-95"
            >
              +10 Steps
            </button>
          </div>
        </div>

        {/* 2. Device Motion */}
        <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex flex-col justify-between space-y-4">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2">
              <span className="text-xl">📈</span>
              <div>
                <h4 className="font-bold text-xs text-white">Device Motion</h4>
                <span className="text-[9px] text-zinc-500 uppercase tracking-widest block mt-0.5">
                  G-Force / Impact
                </span>
              </div>
            </div>
            <span
              className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${sensorsData.motion.status === 'Active' || sensorsData.motion.status === 'Simulated'
                ? 'bg-emerald-500/10 text-emerald-400'
                : 'bg-orange-500/10 text-orange-400'
                }`}
            >
              {sensorsData.motion.status}
            </span>
          </div>

          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-zinc-400">Current G-Force</span>
              <span className="text-sm font-black text-white font-mono">
                {sensorsData.motion.gForce.toFixed(2)} G
              </span>
            </div>
            {/* G-Force bar */}
            <div className="w-full bg-zinc-950 h-1.5 rounded-full overflow-hidden border border-zinc-900">
              <div
                className="h-full bg-orange-500 rounded-full transition-all duration-100"
                style={{ width: `${Math.min(100, (sensorsData.motion.gForce / 3) * 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-zinc-500">
              <span>Peak G-Force</span>
              <span className="font-mono text-zinc-300 font-bold">
                {sensorsData.motion.peakGForce.toFixed(2)} G
              </span>
            </div>
          </div>

          <div className="text-[9px] font-mono text-zinc-550 space-y-0.5 border-t border-zinc-900/50 pt-2 flex justify-between">
            <span>Acc X: {sensorsData.motion.acceleration.x.toFixed(2)}</span>
            <span>Y: {sensorsData.motion.acceleration.y.toFixed(2)}</span>
            <span>Z: {sensorsData.motion.acceleration.z.toFixed(2)}</span>
          </div>
        </div>

        {/* 3. GPS / Geolocation */}
        <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex flex-col justify-between space-y-4">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2">
              <span className="text-xl">📍</span>
              <div>
                <h4 className="font-bold text-xs text-white">GPS & Navigation</h4>
                <span className="text-[9px] text-zinc-500 uppercase tracking-widest block mt-0.5">
                  Geolocation
                </span>
              </div>
            </div>
            <span
              className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${sensorsData.gps.status === 'Active' || sensorsData.gps.status === 'Simulated'
                ? 'bg-emerald-500/10 text-emerald-400'
                : 'bg-orange-500/10 text-orange-400'
                }`}
            >
              {sensorsData.gps.status}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px] font-mono text-zinc-300 bg-zinc-950/40 p-2.5 rounded-xl border border-zinc-900">
            <div>
              <span className="text-[9px] text-zinc-550 block">LATITUDE</span>
              <span className="font-bold">{sensorsData.gps.lat.toFixed(5)}</span>
            </div>
            <div>
              <span className="text-[9px] text-zinc-550 block">LONGITUDE</span>
              <span className="font-bold">{sensorsData.gps.lng.toFixed(5)}</span>
            </div>
            <div className="mt-1">
              <span className="text-[9px] text-zinc-550 block">SPEED</span>
              <span className="font-bold">{sensorsData.gps.speed.toFixed(1)} km/h</span>
            </div>
            <div className="mt-1">
              <span className="text-[9px] text-zinc-550 block">ALTITUDE</span>
              <span className="font-bold">{sensorsData.gps.alt.toFixed(1)}m</span>
            </div>
          </div>

          <a
            href={`https://www.openstreetmap.org/?mlat=${sensorsData.gps.lat}&mlon=${sensorsData.gps.lng}#map=16/${sensorsData.gps.lat}/${sensorsData.gps.lng}`}
            target="_blank"
            rel="noreferrer"
            className="w-full bg-zinc-950 border border-zinc-900 hover:bg-zinc-900/60 hover:text-white text-[10px] font-bold text-zinc-300 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 active:scale-95"
          >
            🗺️ Render Location Map
          </a>
        </div>

        {/* 4. Compass */}
        <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex flex-col justify-between space-y-4">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2">
              <span className="text-xl">🧭</span>
              <div>
                <h4 className="font-bold text-xs text-white">Compass</h4>
                <span className="text-[9px] text-zinc-500 uppercase tracking-widest block mt-0.5">
                  Magnetometer
                </span>
              </div>
            </div>
            <span
              className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${sensorsData.compass.status === 'Active' || sensorsData.compass.status === 'Simulated'
                ? 'bg-emerald-500/10 text-emerald-400'
                : 'bg-orange-500/10 text-orange-400'
                }`}
            >
              {sensorsData.compass.status}
            </span>
          </div>

          <div className="flex items-center gap-4 py-1">
            {/* Visual SVG compass */}
            <div
              className="w-14 h-14 rounded-full border-2 border-zinc-800 bg-zinc-950 flex items-center justify-center relative overflow-hidden transition-transform duration-300"
              style={{ transform: `rotate(${-sensorsData.compass.heading}deg)` }}
            >
              <div className="w-0.5 h-6 bg-red-500 absolute top-1 rounded-full" />
              <div className="w-0.5 h-6 bg-zinc-700 absolute bottom-1 rounded-full" />
              <span className="text-[8px] font-black text-white absolute top-6">N</span>
            </div>
            <div>
              <div className="text-2xl font-black text-white font-mono">
                {sensorsData.compass.heading}°
              </div>
              <span className="text-[9px] text-zinc-500 font-bold uppercase block">
                Heading direction
              </span>
            </div>
          </div>

          <div className="text-[9px] text-zinc-550 font-mono flex justify-between border-t border-zinc-900/50 pt-2.5">
            <span>Accuracy: ±{sensorsData.compass.accuracy}°</span>
            <span className="capitalize text-zinc-300 font-bold">
              {sensorsData.compass.heading >= 315 || sensorsData.compass.heading < 45
                ? 'North'
                : sensorsData.compass.heading >= 45 && sensorsData.compass.heading < 135
                  ? 'East'
                  : sensorsData.compass.heading >= 135 && sensorsData.compass.heading < 225
                    ? 'South'
                    : 'West'}
            </span>
          </div>
        </div>

        {/* 5. Accelerometer */}
        <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex flex-col justify-between space-y-4">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2">
              <span className="text-xl">🚀</span>
              <div>
                <h4 className="font-bold text-xs text-white">Accelerometer</h4>
                <span className="text-[9px] text-zinc-500 uppercase tracking-widest block mt-0.5">
                  3-Axis Acceleration
                </span>
              </div>
            </div>
            <span
              className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${sensorsData.accelerometer.status === 'Active' || sensorsData.accelerometer.status === 'Simulated'
                ? 'bg-emerald-500/10 text-emerald-400'
                : 'bg-orange-500/10 text-orange-400'
                }`}
            >
              {sensorsData.accelerometer.status}
            </span>
          </div>

          <div className="space-y-2">
            {/* X */}
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-zinc-550 font-bold font-mono w-4">X</span>
              <div className="flex-1 bg-zinc-950 h-1.5 rounded overflow-hidden mx-3 border border-zinc-900">
                <div
                  className="h-full bg-emerald-500 rounded transition-all duration-100"
                  style={{
                    width: `${Math.min(100, (Math.abs(sensorsData.accelerometer.x) / 15) * 100)}%`,
                  }}
                />
              </div>
              <span className="text-white font-mono w-10 text-right">
                {sensorsData.accelerometer.x.toFixed(2)}
              </span>
            </div>

            {/* Y */}
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-zinc-550 font-bold font-mono w-4">Y</span>
              <div className="flex-1 bg-zinc-950 h-1.5 rounded overflow-hidden mx-3 border border-zinc-900">
                <div
                  className="h-full bg-blue-500 rounded transition-all duration-100"
                  style={{
                    width: `${Math.min(100, (Math.abs(sensorsData.accelerometer.y) / 15) * 100)}%`,
                  }}
                />
              </div>
              <span className="text-white font-mono w-10 text-right">
                {sensorsData.accelerometer.y.toFixed(2)}
              </span>
            </div>

            {/* Z */}
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-zinc-550 font-bold font-mono w-4">Z</span>
              <div className="flex-1 bg-zinc-950 h-1.5 rounded overflow-hidden mx-3 border border-zinc-900">
                <div
                  className="h-full bg-indigo-500 rounded transition-all duration-100"
                  style={{
                    width: `${Math.min(100, (Math.abs(sensorsData.accelerometer.z) / 15) * 100)}%`,
                  }}
                />
              </div>
              <span className="text-white font-mono w-10 text-right">
                {sensorsData.accelerometer.z.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="text-[8px] text-zinc-500 text-center font-bold uppercase pt-1 border-t border-zinc-900/40">
            Vector Sum: {sensorsData.accelerometer.magnitude} m/s²
          </div>
        </div>

        {/* 6. Gyroscope */}
        <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex flex-col justify-between space-y-4">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2">
              <span className="text-xl">🔄</span>
              <div>
                <h4 className="font-bold text-xs text-white">Gyroscope</h4>
                <span className="text-[9px] text-zinc-500 uppercase tracking-widest block mt-0.5">
                  Angular Velocity
                </span>
              </div>
            </div>
            <span
              className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${sensorsData.gyroscope.status === 'Active' || sensorsData.gyroscope.status === 'Simulated'
                ? 'bg-emerald-500/10 text-emerald-400'
                : 'bg-orange-500/10 text-orange-400'
                }`}
            >
              {sensorsData.gyroscope.status}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center font-mono py-1">
            <div className="bg-zinc-950/60 p-2 border border-zinc-900 rounded-xl">
              <span className="text-[8px] text-zinc-550 block font-sans font-bold">ALPHA</span>
              <span className="text-xs text-white font-black">
                {sensorsData.gyroscope.alpha.toFixed(1)}
              </span>
              <span className="text-[7px] text-zinc-500 block mt-0.5">rad/s</span>
            </div>
            <div className="bg-zinc-950/60 p-2 border border-zinc-900 rounded-xl">
              <span className="text-[8px] text-zinc-550 block font-sans font-bold">BETA</span>
              <span className="text-xs text-white font-black">
                {sensorsData.gyroscope.beta.toFixed(1)}
              </span>
              <span className="text-[7px] text-zinc-500 block mt-0.5">rad/s</span>
            </div>
            <div className="bg-zinc-950/60 p-2 border border-zinc-900 rounded-xl">
              <span className="text-[8px] text-zinc-550 block font-sans font-bold">GAMMA</span>
              <span className="text-xs text-white font-black">
                {sensorsData.gyroscope.gamma.toFixed(1)}
              </span>
              <span className="text-[7px] text-zinc-500 block mt-0.5">rad/s</span>
            </div>
          </div>

          <div className="text-[8px] text-zinc-500 text-center font-semibold">
            Measures device rotational orientation shifts
          </div>
        </div>

        {/* 7. Ambient Light */}
        <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex flex-col justify-between space-y-4">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2">
              <span className="text-xl">💡</span>
              <div>
                <h4 className="font-bold text-xs text-white">Ambient Light</h4>
                <span className="text-[9px] text-zinc-500 uppercase tracking-widest block mt-0.5">
                  Illuminance
                </span>
              </div>
            </div>
            <span
              className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${sensorsData.light.status === 'Active' || sensorsData.light.status === 'Simulated'
                ? 'bg-emerald-500/10 text-emerald-400'
                : 'bg-orange-500/10 text-orange-400'
                }`}
            >
              {sensorsData.light.status}
            </span>
          </div>

          <div className="flex items-center gap-4 py-1">
            <div
              className="text-2xl transition-all duration-350"
              style={{
                textShadow: `0 0 ${Math.min(40, sensorsData.light.lux / 10)}px rgba(234, 179, 8, 0.95)`,
                filter: `brightness(${0.5 + Math.min(1.5, sensorsData.light.lux / 500)})`,
              }}
            >
              💡
            </div>
            <div>
              <div className="text-2xl font-black text-white font-mono">
                {sensorsData.light.lux} lx
              </div>
              <span className="text-[9px] text-zinc-550 font-bold uppercase block">
                Luminous flux intensity
              </span>
            </div>
          </div>

          <div className="text-[9px] text-zinc-550 font-bold flex justify-between border-t border-zinc-900/50 pt-2.5">
            <span>Environment:</span>
            <span className="text-zinc-300 font-black font-sans uppercase">
              {sensorsData.light.lux < 50
                ? '🌑 Dark Room'
                : sensorsData.light.lux < 200
                  ? '🏠 Indoor dim'
                  : sensorsData.light.lux < 1000
                    ? '🏢 Bright office'
                    : '☀️ Direct sun'}
            </span>
          </div>
        </div>

        {/* 8. Barometer */}
        <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex flex-col justify-between space-y-4">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2">
              <span className="text-xl">🌤️</span>
              <div>
                <h4 className="font-bold text-xs text-white">Barometer</h4>
                <span className="text-[9px] text-zinc-500 uppercase tracking-widest block mt-0.5">
                  Pressure & Altitude
                </span>
              </div>
            </div>
            <span
              className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${sensorsData.barometer.status === 'Active' || sensorsData.barometer.status === 'Simulated'
                ? 'bg-emerald-500/10 text-emerald-400'
                : 'bg-orange-500/10 text-orange-400'
                }`}
            >
              {sensorsData.barometer.status}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono text-zinc-300">
            <div className="bg-zinc-950/60 p-2 border border-zinc-900 rounded-xl">
              <span className="text-[8px] text-zinc-550 block font-sans font-bold">
                ATM PRESSURE
              </span>
              <span className="text-xs text-white font-black">
                {sensorsData.barometer.pressure.toFixed(2)} hPa
              </span>
            </div>
            <div className="bg-zinc-950/60 p-2 border border-zinc-900 rounded-xl">
              <span className="text-[8px] text-zinc-550 block font-sans font-bold">
                EST. ALTITUDE
              </span>
              <span className="text-xs text-white font-black">
                {sensorsData.barometer.altitude.toFixed(1)}m
              </span>
            </div>
          </div>

          <div className="text-[9px] text-zinc-550 flex justify-between border-t border-zinc-900/50 pt-2.5 font-sans font-bold">
            <span>Forecast Index:</span>
            <span className="text-zinc-405">
              {sensorsData.barometer.pressure < 1009
                ? '🌧️ Low (Storm risk)'
                : sensorsData.barometer.pressure > 1018
                  ? '☀️ High (Dry/Stable)'
                  : '⛅ Moderate'}
            </span>
          </div>
        </div>

        {/* 9. Proximity */}
        <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex flex-col justify-between space-y-4">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2">
              <span className="text-xl">👁️‍🗨️</span>
              <div>
                <h4 className="font-bold text-xs text-white">Proximity Sensor</h4>
                <span className="text-[9px] text-zinc-500 uppercase tracking-widest block mt-0.5">
                  Near Detection
                </span>
              </div>
            </div>
            <span
              className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${sensorsData.proximity.status === 'Active' || sensorsData.proximity.status === 'Simulated'
                ? 'bg-emerald-500/10 text-emerald-400'
                : 'bg-orange-500/10 text-orange-400'
                }`}
            >
              {sensorsData.proximity.status}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-black text-white font-mono">
                {sensorsData.proximity.distance.toFixed(1)} cm
              </div>
              <span className="text-[9px] text-zinc-550 font-bold uppercase block">
                Object Distance
              </span>
            </div>

            {/* Sonar animation */}
            <div className="w-12 h-12 flex items-center justify-center relative">
              <span
                className={`absolute inline-flex h-10 w-10 rounded-full opacity-60 ${sensorsData.proximity.state === 'Near'
                  ? 'animate-ping bg-red-500'
                  : 'bg-zinc-700'
                  }`}
              />
              <div
                className={`w-8 h-8 rounded-full border-2 flex items-center justify-center font-black text-[9px] relative z-10 transition-colors ${sensorsData.proximity.state === 'Near'
                  ? 'bg-red-500/20 border-red-500 text-red-400'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                  }`}
              >
                {sensorsData.proximity.state}
              </div>
            </div>
          </div>

          <div className="text-[8px] text-zinc-550 font-bold uppercase text-center">
            Triggered when objects approach screen
          </div>
        </div>
      </div>
    </div>
  )
}
