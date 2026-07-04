/* eslint-disable import/order */
/* eslint-disable no-unused-vars */
import React, { useState } from 'react'

import { nativeBridge } from '../services/native.js'
import { notificationScheduler } from '../services/notificationScheduler.js'

import toast from 'react-hot-toast'

export default function SettingsNotifications({ hapticsEnabled, handleTestNotification }) {
  const [config, setConfig] = useState(() => notificationScheduler.getSettings())

  const updateSetting = (key, updates) => {
    setConfig((prev) => {
      const newConfig = {
        ...prev,
        [key]: {
          ...prev[key],
          ...updates,
        },
      }
      notificationScheduler.saveSettings(newConfig)
      return newConfig
    })
    if (hapticsEnabled) nativeBridge.triggerHaptic('light')
  }

  const toggleReminder = (key) => {
    updateSetting(key, { enabled: !config[key].enabled })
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
          {/* Hydration Prompts */}
          <div className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-900/60 transition-all hover:bg-zinc-900/20">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white">💧 Hydration Prompts</div>
                <div className="text-[10px] text-zinc-500 mt-0.5 leading-relaxed max-w-md">
                  Pings you throughout the day to log water consumption.
                </div>
              </div>
              <button
                onClick={() => toggleReminder('water')}
                className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer flex-shrink-0 ${config.water.enabled ? 'bg-[var(--accent)]' : 'bg-zinc-800'
                  }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${config.water.enabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                />
              </button>
            </div>
            {config.water.enabled && (
              <div className="mt-4 pl-2 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-zinc-900/40 pt-3">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-zinc-500 font-semibold uppercase">Frequency:</span>
                  <select
                    value={config.water.interval}
                    onChange={(e) => updateSetting('water', { interval: Number(e.target.value) })}
                    className="input-field bg-zinc-950 text-xs py-1.5 px-2.5 rounded-lg border border-zinc-800 text-zinc-300 outline-none"
                  >
                    <option value="1">Every 1 Hour</option>
                    <option value="2">Every 2 Hours</option>
                    <option value="3">Every 3 Hours</option>
                    <option value="4">Every 4 Hours</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-zinc-500 font-semibold uppercase">Start Time:</span>
                  <input
                    type="time"
                    value={config.water.startTime}
                    onChange={(e) => updateSetting('water', { startTime: e.target.value })}
                    className="input-field bg-zinc-950 text-xs py-1 px-2.5 rounded-lg border border-zinc-800 text-zinc-300 outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-zinc-500 font-semibold uppercase">End Time:</span>
                  <input
                    type="time"
                    value={config.water.endTime}
                    onChange={(e) => updateSetting('water', { endTime: e.target.value })}
                    className="input-field bg-zinc-950 text-xs py-1 px-2.5 rounded-lg border border-zinc-800 text-zinc-300 outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Protein Reminder */}
          <div className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-900/60 transition-all hover:bg-zinc-900/20">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white">🥩 Protein Checker</div>
                <div className="text-[10px] text-zinc-500 mt-0.5 leading-relaxed max-w-md">
                  Nudges you to log and complete your daily target protein intake.
                </div>
              </div>
              <button
                onClick={() => toggleReminder('protein')}
                className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer flex-shrink-0 ${config.protein.enabled ? 'bg-[var(--accent)]' : 'bg-zinc-800'
                  }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${config.protein.enabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                />
              </button>
            </div>
            {config.protein.enabled && (
              <div className="mt-3 pl-2 flex items-center gap-3 border-t border-zinc-900/40 pt-3">
                <span className="text-[10px] text-zinc-500 font-semibold uppercase">Daily Alarm:</span>
                <input
                  type="time"
                  value={config.protein.time}
                  onChange={(e) => updateSetting('protein', { time: e.target.value })}
                  className="input-field bg-zinc-950 text-xs py-1 px-2.5 rounded-lg border border-zinc-800 text-zinc-300 outline-none"
                />
              </div>
            )}
          </div>

          {/* Workout Coach */}
          <div className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-900/60 transition-all hover:bg-zinc-900/20">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white">🏋️ Workout Coach</div>
                <div className="text-[10px] text-zinc-500 mt-0.5 leading-relaxed max-w-md">
                  Friendly notification detailing your planned exercises of the day.
                </div>
              </div>
              <button
                onClick={() => toggleReminder('workout')}
                className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer flex-shrink-0 ${config.workout.enabled ? 'bg-[var(--accent)]' : 'bg-zinc-800'
                  }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${config.workout.enabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                />
              </button>
            </div>
            {config.workout.enabled && (
              <div className="mt-3 pl-2 flex items-center gap-3 border-t border-zinc-900/40 pt-3">
                <span className="text-[10px] text-zinc-500 font-semibold uppercase">Daily Alarm:</span>
                <input
                  type="time"
                  value={config.workout.time}
                  onChange={(e) => updateSetting('workout', { time: e.target.value })}
                  className="input-field bg-zinc-950 text-xs py-1 px-2.5 rounded-lg border border-zinc-800 text-zinc-300 outline-none"
                />
              </div>
            )}
          </div>

          {/* Wind-Down Assist */}
          <div className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-900/60 transition-all hover:bg-zinc-900/20">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white">😴 Wind-Down Assist</div>
                <div className="text-[10px] text-zinc-500 mt-0.5 leading-relaxed max-w-md">
                  Reminds you to begin winding down and log sleep timings.
                </div>
              </div>
              <button
                onClick={() => toggleReminder('sleep')}
                className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer flex-shrink-0 ${config.sleep.enabled ? 'bg-[var(--accent)]' : 'bg-zinc-800'
                  }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${config.sleep.enabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                />
              </button>
            </div>
            {config.sleep.enabled && (
              <div className="mt-3 pl-2 flex items-center gap-3 border-t border-zinc-900/40 pt-3">
                <span className="text-[10px] text-zinc-500 font-semibold uppercase">Daily Alarm:</span>
                <input
                  type="time"
                  value={config.sleep.time}
                  onChange={(e) => updateSetting('sleep', { time: e.target.value })}
                  className="input-field bg-zinc-950 text-xs py-1 px-2.5 rounded-lg border border-zinc-800 text-zinc-300 outline-none"
                />
              </div>
            )}
          </div>

          {/* Weight Tracker */}
          <div className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-900/60 transition-all hover:bg-zinc-900/20">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white">⚖️ Weight Tracker</div>
                <div className="text-[10px] text-zinc-500 mt-0.5 leading-relaxed max-w-md">
                  Prompts you to step on the scale and log your weight.
                </div>
              </div>
              <button
                onClick={() => toggleReminder('weight')}
                className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer flex-shrink-0 ${config.weight.enabled ? 'bg-[var(--accent)]' : 'bg-zinc-800'
                  }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${config.weight.enabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                />
              </button>
            </div>
            {config.weight.enabled && (
              <div className="mt-3 pl-2 flex items-center gap-3 border-t border-zinc-900/40 pt-3">
                <span className="text-[10px] text-zinc-500 font-semibold uppercase">Daily Alarm:</span>
                <input
                  type="time"
                  value={config.weight.time}
                  onChange={(e) => updateSetting('weight', { time: e.target.value })}
                  className="input-field bg-zinc-950 text-xs py-1 px-2.5 rounded-lg border border-zinc-800 text-zinc-300 outline-none"
                />
              </div>
            )}
          </div>

          {/* Meal Log Reminder */}
          <div className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-900/60 transition-all hover:bg-zinc-900/20">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white">🍽️ Meal Log Reminder</div>
                <div className="text-[10px] text-zinc-500 mt-0.5 leading-relaxed max-w-md">
                  Dont forget to track your meals! Log your food now to stay on course with your macro targets.
                </div>
              </div>
              <button
                onClick={() => toggleReminder('meal')}
                className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer flex-shrink-0 ${config.meal?.enabled ? 'bg-[var(--accent)]' : 'bg-zinc-800'
                  }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${config.meal?.enabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                />
              </button>
            </div>
            {config.meal?.enabled && (
              <div className="mt-3 pl-2 flex items-center gap-3 border-t border-zinc-900/40 pt-3">
                <span className="text-[10px] text-zinc-500 font-semibold uppercase">Daily Alarm:</span>
                <input
                  type="time"
                  value={config.meal?.time}
                  onChange={(e) => updateSetting('meal', { time: e.target.value })}
                  className="input-field bg-zinc-950 text-xs py-1 px-2.5 rounded-lg border border-zinc-800 text-zinc-300 outline-none"
                />
              </div>
            )}
          </div>

          {/* Daily Habits Check */}
          <div className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-900/60 transition-all hover:bg-zinc-900/20">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white">✅ Daily Habits Check</div>
                <div className="text-[10px] text-zinc-500 mt-0.5 leading-relaxed max-w-md">
                  Take a quick moment to log your habits for the day. Keep the streak active!
                </div>
              </div>
              <button
                onClick={() => toggleReminder('habits')}
                className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer flex-shrink-0 ${config.habits?.enabled ? 'bg-[var(--accent)]' : 'bg-zinc-800'
                  }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${config.habits?.enabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                />
              </button>
            </div>
            {config.habits?.enabled && (
              <div className="mt-3 pl-2 flex items-center gap-3 border-t border-zinc-900/40 pt-3">
                <span className="text-[10px] text-zinc-500 font-semibold uppercase">Daily Alarm:</span>
                <input
                  type="time"
                  value={config.habits?.time}
                  onChange={(e) => updateSetting('habits', { time: e.target.value })}
                  className="input-field bg-zinc-950 text-xs py-1 px-2.5 rounded-lg border border-zinc-800 text-zinc-300 outline-none"
                />
              </div>
            )}
          </div>

          {/* Step Progression */}
          <div className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-900/60 transition-all hover:bg-zinc-900/20">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white">🚶 Step Progression</div>
                <div className="text-[10px] text-zinc-500 mt-0.5 leading-relaxed max-w-md">
                  Close to your steps goal? Take a brisk 10-minute walk to finish strong today!
                </div>
              </div>
              <button
                onClick={() => toggleReminder('steps')}
                className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer flex-shrink-0 ${config.steps?.enabled ? 'bg-[var(--accent)]' : 'bg-zinc-800'
                  }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${config.steps?.enabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                />
              </button>
            </div>
            {config.steps?.enabled && (
              <div className="mt-3 pl-2 flex items-center gap-3 border-t border-zinc-900/40 pt-3">
                <span className="text-[10px] text-zinc-500 font-semibold uppercase">Daily Alarm:</span>
                <input
                  type="time"
                  value={config.steps?.time}
                  onChange={(e) => updateSetting('steps', { time: e.target.value })}
                  className="input-field bg-zinc-950 text-xs py-1 px-2.5 rounded-lg border border-zinc-800 text-zinc-300 outline-none"
                />
              </div>
            )}
          </div>

          {/* Mindfulness Break */}
          <div className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-900/60 transition-all hover:bg-zinc-900/20">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white">🧘 Mindfulness Break</div>
                <div className="text-[10px] text-zinc-500 mt-0.5 leading-relaxed max-w-md">
                  Time for a 5-minute mental reset. Focus on your breathing and relieve stress.
                </div>
              </div>
              <button
                onClick={() => toggleReminder('mindfulness')}
                className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer flex-shrink-0 ${config.mindfulness?.enabled ? 'bg-[var(--accent)]' : 'bg-zinc-800'
                  }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${config.mindfulness?.enabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                />
              </button>
            </div>
            {config.mindfulness?.enabled && (
              <div className="mt-3 pl-2 flex items-center gap-3 border-t border-zinc-900/40 pt-3">
                <span className="text-[10px] text-zinc-500 font-semibold uppercase">Daily Alarm:</span>
                <input
                  type="time"
                  value={config.mindfulness?.time}
                  onChange={(e) => updateSetting('mindfulness', { time: e.target.value })}
                  className="input-field bg-zinc-950 text-xs py-1 px-2.5 rounded-lg border border-zinc-800 text-zinc-300 outline-none"
                />
              </div>
            )}
          </div>

          {/* Stretch & Move */}
          <div className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-900/60 transition-all hover:bg-zinc-900/20">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white">🧍 Stretch & Move</div>
                <div className="text-[10px] text-zinc-500 mt-0.5 leading-relaxed max-w-md">
                  Time to stand up, roll your neck, and stretch. Avoid prolonged sitting!
                </div>
              </div>
              <button
                onClick={() => toggleReminder('stretch')}
                className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer flex-shrink-0 ${config.stretch?.enabled ? 'bg-[var(--accent)]' : 'bg-zinc-800'
                  }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${config.stretch?.enabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                />
              </button>
            </div>
            {config.stretch?.enabled && (
              <div className="mt-3 pl-2 flex items-center gap-3 border-t border-zinc-900/40 pt-3">
                <span className="text-[10px] text-zinc-500 font-semibold uppercase">Daily Alarm:</span>
                <input
                  type="time"
                  value={config.stretch?.time}
                  onChange={(e) => updateSetting('stretch', { time: e.target.value })}
                  className="input-field bg-zinc-950 text-xs py-1 px-2.5 rounded-lg border border-zinc-800 text-zinc-300 outline-none"
                />
              </div>
            )}
          </div>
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
            className="flex flex-col items-center justify-center p-4 rounded-xl bg-zinc-950/40 border border-zinc-900 hover:bg-zinc-900/40 transition-all text-center active:scale-95 cursor-pointer"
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
            className="flex flex-col items-center justify-center p-4 rounded-xl bg-zinc-950/40 border border-zinc-900 hover:bg-zinc-900/40 transition-all text-center active:scale-95 cursor-pointer"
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
