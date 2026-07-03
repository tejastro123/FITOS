import { useState } from 'react'

import { setConfig, STORAGE_MODES } from '../services/storageConfig.js'

const steps = ['personal', 'goals', 'lifestyle', 'storage']

export default function Onboarding({ session, onComplete }) {
  const [step, setStep] = useState(0)
  const [storageMode, setStorageMode] = useState(STORAGE_MODES.LOCAL)
  const [form, setForm] = useState({
    name: session?.user?.name || '',
    age: '',
    heightCm: '',
    startWeight: '',
    goalWeight: '',
    gender: 'male',
    goal: 'weight_loss',
    activityLevel: 'moderate',
    wakeTime: '06:00',
    sleepTime: '23:00',
    workoutLocation: 'home',
    foodPref: 'non_veg',
  })
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }))
  const next = () => {
    if (step < steps.length - 1) {
      setStep((s) => s + 1)
    } else {
      setConfig({
        mode: storageMode,
        provider: storageMode === STORAGE_MODES.CLOUD ? 'firebase' : 'none',
      })
      onComplete({ ...form, avatar: session?.user?.avatar || '', createdAt: Date.now() })
    }
  }

  const Btn = ({ value, current, label, onClick }) => (
    <button
      onClick={onClick}
      className="px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all"
      style={
        current === value
          ? {
              background: 'rgba(249,115,22,0.12)',
              border: '1.5px solid rgba(249,115,22,0.5)',
              color: '#f97316',
            }
          : {
              background: 'rgba(24,24,27,0.6)',
              border: '1.5px solid rgba(63,63,70,0.5)',
              color: '#71717a',
            }
      }
    >
      {label}
    </button>
  )

  const bmr =
    form.startWeight && form.heightCm && form.age
      ? Math.round(
          (10 * +form.startWeight +
            6.25 * +form.heightCm -
            5 * +form.age +
            (form.gender === 'male' ? 5 : -161)) *
            1.375 *
            0.85
        )
      : null

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 bg-zinc-950"
      style={{ fontFamily: "'Inter',sans-serif" }}
    >
      <div
        className="fixed top-0 left-1/4 w-96 h-96 rounded-full pointer-events-none glow-breathe"
        style={{ background: 'rgba(249,115,22,0.08)', filter: 'blur(100px)' }}
      />
      <div className="w-full max-w-lg relative z-10 onboard-glass rounded-3xl p-8">
        {/* Logo */}
        <div className="text-center mb-8">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4"
            style={{ background: 'linear-gradient(135deg,#f97316,#ec4899)' }}
          >
            ⚡
          </div>
          <h1
            className="text-2xl font-bold text-white"
            style={{ fontFamily: "'Space Grotesk',sans-serif" }}
          >
            Welcome to FitOS
          </h1>
          <p className="text-zinc-500 text-sm mt-1">Your Personal Weight Loss Operating System</p>
        </div>

        {/* Step dots */}
        <div className="flex gap-2 justify-center mb-8">
          {steps.map((s, i) => (
            <div
              key={s}
              className="h-1.5 rounded-full transition-all duration-500"
              style={{
                width: i === step ? '32px' : '8px',
                background: i <= step ? '#f97316' : 'rgba(63,63,70,0.6)',
              }}
            />
          ))}
        </div>

        {/* Step 0 — Personal */}
        {step === 0 && (
          <div className="space-y-4 animate-fade-in">
            <h2 className="text-lg font-bold text-white mb-4">Personal Information</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-zinc-500 font-semibold mb-1 block">First Name</label>
                <input
                  className="input-field"
                  placeholder="Tejas"
                  value={form.name}
                  onChange={(e) => set('name', e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs text-zinc-500 font-semibold mb-1 block">Age</label>
                <input
                  className="input-field"
                  type="number"
                  placeholder="20"
                  value={form.age}
                  onChange={(e) => set('age', e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-zinc-500 font-semibold mb-1 block">
                  Height (cm)
                </label>
                <input
                  className="input-field"
                  type="number"
                  placeholder="180"
                  value={form.heightCm}
                  onChange={(e) => set('heightCm', e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs text-zinc-500 font-semibold mb-1 block">
                  Current Weight (kg)
                </label>
                <input
                  className="input-field"
                  type="number"
                  placeholder="100"
                  value={form.startWeight}
                  onChange={(e) => set('startWeight', e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="text-xs text-zinc-500 font-semibold mb-1 block">
                Goal Weight (kg)
              </label>
              <input
                className="input-field"
                type="number"
                placeholder="80"
                value={form.goalWeight}
                onChange={(e) => set('goalWeight', e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs text-zinc-500 font-semibold mb-2 block">Gender</label>
              <div className="flex gap-2">
                {[
                  ['male', 'Male'],
                  ['female', 'Female'],
                  ['other', 'Other'],
                ].map(([v, l]) => (
                  <Btn
                    key={v}
                    value={v}
                    current={form.gender}
                    label={l}
                    onClick={() => set('gender', v)}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 1 — Goals */}
        {step === 1 && (
          <div className="space-y-5 animate-fade-in">
            <h2 className="text-lg font-bold text-white mb-4">Goals & Lifestyle</h2>
            <div>
              <label className="text-xs text-zinc-500 font-semibold mb-2 block">Primary Goal</label>
              <div className="flex flex-wrap gap-2">
                {[
                  ['weight_loss', '🔥 Weight Loss'],
                  ['muscle_gain', '💪 Muscle Gain'],
                  ['maintenance', '⚖️ Maintenance'],
                ].map(([v, l]) => (
                  <Btn
                    key={v}
                    value={v}
                    current={form.goal}
                    label={l}
                    onClick={() => set('goal', v)}
                  />
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs text-zinc-500 font-semibold mb-2 block">
                Activity Level
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ['sedentary', '🪑 Sedentary'],
                  ['light', '🚶 Light'],
                  ['moderate', '🏃 Moderate'],
                  ['active', '⚡ Very Active'],
                ].map(([v, l]) => (
                  <Btn
                    key={v}
                    value={v}
                    current={form.activityLevel}
                    label={l}
                    onClick={() => set('activityLevel', v)}
                  />
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs text-zinc-500 font-semibold mb-2 block">
                Workout Location
              </label>
              <div className="flex gap-2">
                {[
                  ['home', '🏠 Home'],
                  ['gym', '🏋️ Gym'],
                  ['both', '🔄 Both'],
                ].map(([v, l]) => (
                  <Btn
                    key={v}
                    value={v}
                    current={form.workoutLocation}
                    label={l}
                    onClick={() => set('workoutLocation', v)}
                  />
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs text-zinc-500 font-semibold mb-2 block">
                Food Preference
              </label>
              <div className="flex gap-2">
                {[
                  ['veg', '🥦 Vegetarian'],
                  ['non_veg', '🍗 Non-Veg'],
                  ['vegan', '🌱 Vegan'],
                ].map(([v, l]) => (
                  <Btn
                    key={v}
                    value={v}
                    current={form.foodPref}
                    label={l}
                    onClick={() => set('foodPref', v)}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 2 — Schedule */}
        {step === 2 && (
          <div className="space-y-5 animate-fade-in">
            <h2 className="text-lg font-bold text-white mb-4">Daily Schedule</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-zinc-500 font-semibold mb-1 block">Wake Time</label>
                <input
                  type="time"
                  className="input-field"
                  value={form.wakeTime}
                  onChange={(e) => set('wakeTime', e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs text-zinc-500 font-semibold mb-1 block">Sleep Time</label>
                <input
                  type="time"
                  className="input-field"
                  value={form.sleepTime}
                  onChange={(e) => set('sleepTime', e.target.value)}
                />
              </div>
            </div>
            {bmr && (
              <div
                className="rounded-2xl p-4"
                style={{
                  background: 'rgba(249,115,22,0.08)',
                  border: '1px solid rgba(249,115,22,0.2)',
                }}
              >
                <div className="text-[10px] text-orange-400 font-bold uppercase tracking-widest mb-3">
                  ✨ Auto-Generated Plan
                </div>
                <div className="grid grid-cols-3 gap-3 text-center">
                  {[
                    ['Daily Calories', `${bmr} kcal`],
                    ['Protein Target', `${Math.round(+form.startWeight * 1.4)}g`],
                    ['Water Goal', '3.5L'],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <div className="text-xl font-black text-white">{value}</div>
                      <div className="text-[9px] text-zinc-500 mt-0.5">{label}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <p className="text-[11px] text-zinc-600 text-center">
              Your personalized 7-day meal + workout plan will be ready instantly.
            </p>
          </div>
        )}

        {/* Step 3 — Storage Mode */}
        {step === 3 && (
          <div className="space-y-4 animate-fade-in">
            <div className="text-center mb-2">
              <h2 className="text-lg font-bold text-white">Choose Storage Mode</h2>
              <p className="text-zinc-500 text-xs mt-1">Can be changed anytime in Settings.</p>
            </div>

            {/* Local Option */}
            <button
              onClick={() => setStorageMode(STORAGE_MODES.LOCAL)}
              className="w-full text-left p-4 rounded-2xl border-2 transition-all"
              style={
                storageMode === STORAGE_MODES.LOCAL
                  ? { background: 'rgba(249,115,22,0.08)', borderColor: 'rgba(249,115,22,0.5)' }
                  : { background: 'rgba(24,24,27,0.6)', borderColor: 'rgba(63,63,70,0.4)' }
              }
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-4 h-4 rounded-full border-2 mt-1 flex-shrink-0 flex items-center justify-center ${storageMode === STORAGE_MODES.LOCAL ? 'border-orange-500' : 'border-zinc-600'}`}
                >
                  {storageMode === STORAGE_MODES.LOCAL && (
                    <div className="w-2 h-2 rounded-full bg-orange-500" />
                  )}
                </div>
                <div>
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    💾 Local Device
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-orange-500/10 text-orange-400 border border-orange-500/20">
                      Recommended
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-1">
                    {[
                      '✓ Fastest',
                      '✓ Works Offline',
                      '✓ No Account',
                      '✓ Fully Private',
                      '✓ IndexedDB',
                      '✓ JSON Export',
                    ].map((f) => (
                      <span key={f} className="text-[10px] text-zinc-400">
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </button>

            {/* Cloud Option */}
            <button
              onClick={() => setStorageMode(STORAGE_MODES.CLOUD)}
              className="w-full text-left p-4 rounded-2xl border-2 transition-all"
              style={
                storageMode === STORAGE_MODES.CLOUD
                  ? { background: 'rgba(14,165,233,0.08)', borderColor: 'rgba(14,165,233,0.4)' }
                  : { background: 'rgba(24,24,27,0.6)', borderColor: 'rgba(63,63,70,0.4)' }
              }
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-4 h-4 rounded-full border-2 mt-1 flex-shrink-0 flex items-center justify-center ${storageMode === STORAGE_MODES.CLOUD ? 'border-sky-500' : 'border-zinc-600'}`}
                >
                  {storageMode === STORAGE_MODES.CLOUD && (
                    <div className="w-2 h-2 rounded-full bg-sky-500" />
                  )}
                </div>
                <div>
                  <div className="text-sm font-bold text-white">☁️ Cloud Sync</div>
                  <div className="mt-2 grid grid-cols-2 gap-1">
                    {['✓ Auto Backup', '✓ Multi-Device', '✓ Still Offline', '✓ Email Login'].map(
                      (f) => (
                        <span key={f} className="text-[10px] text-zinc-400">
                          {f}
                        </span>
                      )
                    )}
                  </div>
                  {storageMode === STORAGE_MODES.CLOUD && (
                    <p className="text-[10px] text-sky-400 mt-2">
                      Set up cloud credentials in Settings after launch.
                    </p>
                  )}
                </div>
              </div>
            </button>
          </div>
        )}

        {/* Nav buttons */}
        <div className="flex gap-3 mt-8">
          {step > 0 && (
            <button className="btn-secondary flex-1" onClick={() => setStep((s) => s - 1)}>
              ← Back
            </button>
          )}
          <button className="btn-primary flex-1" onClick={next}>
            {step === steps.length - 1 ? '🚀 Launch FitOS' : 'Continue →'}
          </button>
        </div>
      </div>
    </div>
  )
}
