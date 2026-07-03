import { useRef } from 'react'

import toast from 'react-hot-toast'

import { todayKey } from '../store/useFitStore.js'

import { useWater, useAddWater, useResetWater } from '../hooks/useFitQuery.js'

import { nativeBridge } from '../services/native.js'

const GOAL = 3500
const QUICK_ADD = [150, 250, 350, 500, 750, 1000]

function WaterBottleVis({ pct }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: '60px', height: '120px' }}>
        {/* Bottle neck */}
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-7 h-4 rounded-t-lg"
          style={{
            background: 'rgba(14,165,233,0.15)',
            border: '2px solid rgba(14,165,233,0.3)',
            borderBottom: 'none',
          }}
        />
        {/* Bottle body */}
        <div
          className="absolute bottom-0 left-0 right-0 rounded-b-2xl overflow-hidden"
          style={{
            top: '14px',
            background: 'rgba(14,165,233,0.05)',
            border: '2px solid rgba(14,165,233,0.3)',
            borderTop: 'none',
          }}
        >
          <div
            className="absolute bottom-0 left-0 right-0 transition-all duration-700"
            style={{
              height: `${pct}%`,
              background: 'linear-gradient(180deg,rgba(56,189,248,0.5),rgba(14,165,233,0.8))',
            }}
          />
        </div>
      </div>
      <div className="text-[10px] font-bold text-sky-400 uppercase tracking-widest">{pct}%</div>
    </div>
  )
}

export default function Water() {
  const { data: water = {} } = useWater()
  const { mutate: addWater } = useAddWater()
  const { mutate: resetWater } = useResetWater()
  const lastTouchRef = useRef(0)

  const today = water[todayKey()] || 0
  const pct = Math.min(100, Math.round((today / GOAL) * 100))

  const add = (ml) => {
    addWater({ date: todayKey(), ml })
    const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
    if (hapticsEnabled) {
      nativeBridge.triggerHaptic('light')
    }
  }

  const handleDoubleTap = (e) => {
    const now = Date.now()
    if (now - lastTouchRef.current < 300) {
      e.preventDefault()
      add(250)
      toast.success('💧 Quick added 250ml water!', {
        style: { background: '#0e7490', color: '#fff', borderRadius: '12px', fontSize: '12px' },
      })
    }
    lastTouchRef.current = now
  }

  const handleDoubleClick = () => {
    add(250)
    toast.success('💧 Quick added 250ml water!', {
      style: { background: '#0e7490', color: '#fff', borderRadius: '12px', fontSize: '12px' },
    })
  }

  const reset = () => {
    resetWater(todayKey())
    const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
    if (hapticsEnabled) {
      nativeBridge.triggerHaptic('warning')
    }
  }

  // Weekly history
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - 6 + i)
    return {
      key: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('en', { weekday: 'short' }),
    }
  })

  return (
    <div className="space-y-6">
      {/* Main tracker */}
      <div
        className="glass-panel rounded-2xl p-6 cursor-pointer select-none transition-all hover:border-sky-500/30"
        style={{ border: '1px solid rgba(14,165,233,0.15)' }}
        onTouchStart={handleDoubleTap}
        onDoubleClick={handleDoubleClick}
        title="Double tap to quick add 250ml water"
      >
        <div className="flex flex-col md:flex-row items-center gap-8">
          <WaterBottleVis pct={pct} />
          <div className="flex-1 text-center md:text-left">
            <div className="text-[11px] font-bold text-sky-400 uppercase tracking-widest mb-1">
              Today's Hydration (Double click/tap to quick add 250ml)
            </div>
            <div className="text-5xl font-black text-white mb-1">
              {today}
              <span className="text-2xl text-zinc-400 font-bold">ml</span>
            </div>
            <div className="text-sm text-zinc-500 mb-4">of {GOAL}ml daily goal</div>
            <div className="progress-bar h-3 max-w-xs mx-auto md:mx-0">
              <div
                className="progress-fill h-3"
                style={{ width: `${pct}%`, background: 'linear-gradient(90deg,#0ea5e9,#38bdf8)' }}
              />
            </div>
            <div className="flex gap-2 mt-2 text-[10px] text-zinc-500 max-w-xs mx-auto md:mx-0 justify-between">
              <span>0ml</span>
              <span>{GOAL / 2}ml</span>
              <span>{GOAL}ml ✓</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick add */}
      <div
        className="glass-panel rounded-2xl p-5"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-white">Quick Add</h3>
          <button
            onClick={reset}
            className="text-xs font-semibold text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            Reset Day
          </button>
        </div>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {QUICK_ADD.map((ml) => (
            <button
              key={ml}
              onClick={() => add(ml)}
              className="py-3 rounded-2xl text-sm font-bold transition-all hover:scale-105 active:scale-95 flex flex-col items-center gap-1"
              style={{
                background: 'rgba(14,165,233,0.1)',
                border: '1px solid rgba(14,165,233,0.2)',
                color: '#0ea5e9',
              }}
            >
              <span className="text-base">💧</span>
              <span>+{ml}ml</span>
            </button>
          ))}
        </div>
      </div>

      {/* 7-day history */}
      <div
        className="glass-panel rounded-2xl p-5"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <h3 className="font-bold text-white mb-4">📅 7-Day History</h3>
        <div className="grid grid-cols-7 gap-2">
          {weekDays.map(({ key, label }) => {
            const ml = water[key] || 0
            const dayPct = Math.min(100, Math.round((ml / GOAL) * 100))
            const isToday = key === todayKey()
            return (
              <div key={key} className="flex flex-col items-center gap-2">
                <div className="text-[10px] font-bold text-zinc-500">{label}</div>
                <div
                  className="w-full rounded-xl overflow-hidden"
                  style={{
                    height: '80px',
                    background: 'rgba(24,24,27,0.8)',
                    border: `1px solid ${isToday ? 'rgba(14,165,233,0.4)' : 'rgba(63,63,70,0.4)'}`,
                    position: 'relative',
                  }}
                >
                  <div
                    className="absolute bottom-0 left-0 right-0 transition-all duration-500"
                    style={{
                      height: `${dayPct}%`,
                      background: isToday ? 'rgba(14,165,233,0.6)' : 'rgba(14,165,233,0.25)',
                    }}
                  />
                </div>
                <div
                  className="text-[9px] font-bold"
                  style={{
                    color: dayPct >= 100 ? '#10b981' : dayPct >= 70 ? '#0ea5e9' : '#71717a',
                  }}
                >
                  {ml}ml
                </div>
              </div>
            )
          })}
        </div>
        <div className="flex justify-center gap-4 mt-3">
          {[
            ['#10b981', 'Goal reached'],
            ['#0ea5e9', 'In progress'],
            ['#71717a', 'Incomplete'],
          ].map(([c, l]) => (
            <div key={l} className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-sm" style={{ background: c }} />
              <span className="text-[10px] text-zinc-500">{l}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Tips */}
      <div
        className="glass-panel rounded-2xl p-5"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <h3 className="font-bold text-white mb-3">💡 Hydration Tips</h3>
        <div className="space-y-2">
          {[
            '🌅 Drink 500ml immediately after waking up — kickstarts metabolism',
            '🍽️ Drink 300ml 20 min before meals to reduce overeating',
            '💪 Sip 150ml every 15 min during your workout',
            '🌙 Stop drinking 1 hour before bed to avoid disrupted sleep',
          ].map((tip, i) => (
            <div
              key={i}
              className="flex items-start gap-3 p-3 rounded-xl"
              style={{ background: 'rgba(24,24,27,0.5)' }}
            >
              <span className="text-xs text-zinc-300 leading-relaxed">{tip}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
