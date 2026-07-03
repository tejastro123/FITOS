import React, { useState } from 'react'
import { nativeBridge } from '../services/native.js'

export default function SettingsNotifications({
  reminders,
  setReminders,
  hapticsEnabled,
  handleTestNotification,
}) {
  const [waterInterval, setWaterInterval] = useState('2')
  const [stepsReminderTime, setStepsReminderTime] = useState('18:00')
  const [sleepReminderTime, setSleepReminderTime] = useState('22:00')

  const toggleReminder = (id) => {
    setReminders((prev) => ({ ...prev, [id]: !prev[id] }))
    if (hapticsEnabled) nativeBridge.triggerHaptic('light')
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div
        className="glass-panel rounded-2xl p-6 relative overflow-hidden"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
        <h3 className="font-bold text-sm text-zinc-300 uppercase tracking-widest flex items-center gap-2 mb-6">
          <span>🔔</span> Local Reminder Channels
        </h3>

        <div className="space-y-4">
          {[
            {
              id: 'water',
              title: '💧 Hydration Prompts',
              desc: 'Pings you throughout the day to log water consumption.',
              child: (
                <div className="mt-2.5 pl-7 flex items-center gap-2">
                  <span className="text-[10px] text-zinc-500 font-semibold uppercase">Frequency:</span>
                  <select
                    value={waterInterval}
                    onChange={(e) => setWaterInterval(e.target.value)}
                    className="input-field bg-zinc-950 text-xs py-1 px-2.5 rounded-lg border border-zinc-800 text-zinc-300 outline-none"
                  >
                    <option value="1">Every 1 Hour</option>
                    <option value="2">Every 2 Hours</option>
                    <option value="3">Every 3 Hours</option>
                    <option value="4">Every 4 Hours</option>
                  </select>
                </div>
              ),
            },
            {
              id: 'steps',
              title: '🚶 Step Progression',
              desc: 'Nudges you if you are far from your steps goal late in the afternoon.',
              child: (
                <div className="mt-2.5 pl-7 flex items-center gap-2">
                  <span className="text-[10px] text-zinc-500 font-semibold uppercase">Daily Alert:</span>
                  <input
                    type="time"
                    value={stepsReminderTime}
                    onChange={(e) => setStepsReminderTime(e.target.value)}
                    className="input-field bg-zinc-950 text-xs py-1 px-2.5 rounded-lg border border-zinc-800 text-zinc-300 outline-none"
                  />
                </div>
              ),
            },
            {
              id: 'workout',
              title: '🏋️ Workout Coach',
              desc: 'Friendly morning alarm detailing your planned exercises of the day.',
            },
            {
              id: 'sleep',
              title: '😴 Wind-Down Assist',
              desc: 'Reminds you to begin winding down and log sleep timings.',
              child: (
                <div className="mt-2.5 pl-7 flex items-center gap-2">
                  <span className="text-[10px] text-zinc-500 font-semibold uppercase">Bedtime Nudge:</span>
                  <input
                    type="time"
                    value={sleepReminderTime}
                    onChange={(e) => setSleepReminderTime(e.target.value)}
                    className="input-field bg-zinc-950 text-xs py-1 px-2.5 rounded-lg border border-zinc-800 text-zinc-300 outline-none"
                  />
                </div>
              ),
            },
          ].map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-900/60 transition-all hover:bg-zinc-900/20"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-white">{item.title}</div>
                  <div className="text-[10px] text-zinc-500 mt-0.5 leading-relaxed max-w-md">
                    {item.desc}
                  </div>
                </div>
                <button
                  onClick={() => toggleReminder(item.id)}
                  className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer flex-shrink-0 ${
                    reminders[item.id] ? 'bg-[var(--accent)]' : 'bg-zinc-800'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white transition-transform ${
                      reminders[item.id] ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
              {reminders[item.id] && item.child}
            </div>
          ))}
        </div>
      </div>

      {/* Diagnostics / Tester Panel */}
      <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40 space-y-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <span>⚙️</span> Diagnostic & Sandbox
        </h3>
        <p className="text-xs text-zinc-500 leading-relaxed">
          Test local notification channels, push payloads, and trigger system haptic feedback.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            onClick={handleTestNotification}
            className="flex flex-col items-center justify-center p-4 rounded-xl bg-zinc-950/40 border border-zinc-900 hover:bg-zinc-900/40 transition-all text-center active:scale-95"
          >
            <span className="text-2xl mb-1">🔔</span>
            <div className="text-xs font-bold text-zinc-200">Trigger Test Alert</div>
            <div className="text-[8px] text-zinc-500 mt-0.5">Schedules notification in 5s</div>
          </button>

          <button
            onClick={async () => {
              if (hapticsEnabled) {
                await nativeBridge.triggerHaptic('success')
              }
            }}
            className="flex flex-col items-center justify-center p-4 rounded-xl bg-zinc-950/40 border border-zinc-900 hover:bg-zinc-900/40 transition-all text-center active:scale-95"
          >
            <span className="text-2xl mb-1">📳</span>
            <div className="text-xs font-bold text-zinc-200">Trigger Success Haptic</div>
            <div className="text-[8px] text-zinc-500 mt-0.5">Test Capacitor device haptic</div>
          </button>
        </div>
      </div>
    </div>
  )
}
