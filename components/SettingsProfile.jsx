/* eslint-disable no-unused-vars */
/* eslint-disable jsx-a11y/label-has-associated-control */
import React from 'react'

export default function SettingsProfile({
  form,
  set,
  save,
  saved,
  handleReset,
  handleChangeAvatar,
}) {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Profile Photo Panel */}
      <div
        className="glass-panel rounded-2xl p-6 relative overflow-hidden"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-zinc-800/40">
          <div className="relative group cursor-pointer" onClick={handleChangeAvatar}>
            <div className="w-24 h-24 rounded-full bg-zinc-900/80 border-2 border-emerald-500/30 overflow-hidden flex items-center justify-center transition-all duration-300 group-hover:border-emerald-500 group-hover:scale-105 shadow-lg shadow-black/40">
              {form.avatar ? (
                <img
                  src={form.avatar}
                  alt="Profile Avatar"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-4xl filter drop-shadow">👤</span>
              )}
            </div>
            <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <span className="text-xs text-white font-black tracking-wider">EDIT</span>
            </div>
          </div>
          <div className="text-center sm:text-left space-y-1">
            <h4 className="font-bold text-base text-white tracking-tight">Profile Picture</h4>
            <p className="text-xs text-zinc-400 max-w-sm leading-relaxed">
              Upload an image or take a photo using your devices camera. Photos are compressed and metadata is stripped locally.
            </p>
            <div className="flex justify-center sm:justify-start gap-2 pt-2">
              <button
                onClick={handleChangeAvatar}
                className="bg-zinc-850 hover:bg-zinc-800 text-[11px] font-bold text-zinc-200 border border-zinc-700/60 px-4 py-2 rounded-xl transition-all hover:border-zinc-500 active:scale-95"
              >
                📷 Change Photo
              </button>
              {form.avatar && (
                <button
                  onClick={() => set('avatar', '')}
                  className="bg-red-500/10 hover:bg-red-500/20 text-[11px] font-semibold text-red-400 border border-red-500/20 px-4 py-2 rounded-xl transition-all active:scale-95"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Form Fields */}
        <div className="pt-6 space-y-5">
          <h3 className="font-bold text-sm text-zinc-300 uppercase tracking-widest flex items-center gap-2">
            <span>👤</span> Personal Details
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 font-semibold block">
                First Name
              </label>
              <input
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                className="input-field w-full text-sm py-2.5 px-3.5 bg-zinc-950/50 border border-zinc-800 rounded-xl focus:border-emerald-500 focus:outline-none transition-colors"
                placeholder="Your Name"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 font-semibold block">Age</label>
              <input
                type="number"
                value={form.age}
                onChange={(e) => set('age', e.target.value)}
                className="input-field w-full text-sm py-2.5 px-3.5 bg-zinc-950/50 border border-zinc-800 rounded-xl focus:border-emerald-500 focus:outline-none transition-colors"
                placeholder="Age"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 font-semibold block">
                Height (cm)
              </label>
              <input
                type="number"
                value={form.heightCm}
                onChange={(e) => set('heightCm', e.target.value)}
                className="input-field w-full text-sm py-2.5 px-3.5 bg-zinc-950/50 border border-zinc-800 rounded-xl focus:border-emerald-500 focus:outline-none transition-colors"
                placeholder="cm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 font-semibold block">
                Start Weight (kg)
              </label>
              <input
                type="number"
                value={form.startWeight}
                onChange={(e) => set('startWeight', e.target.value)}
                className="input-field w-full text-sm py-2.5 px-3.5 bg-zinc-950/50 border border-zinc-800 rounded-xl focus:border-emerald-500 focus:outline-none transition-colors"
                placeholder="kg"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 font-semibold block">
                Goal Weight (kg)
              </label>
              <input
                type="number"
                value={form.goalWeight}
                onChange={(e) => set('goalWeight', e.target.value)}
                className="input-field w-full text-sm py-2.5 px-3.5 bg-zinc-950/50 border border-zinc-800 rounded-xl focus:border-emerald-500 focus:outline-none transition-colors"
                placeholder="kg"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs text-zinc-400 font-semibold block">Gender</label>
            <div className="flex gap-2">
              {[
                ['male', 'Male'],
                ['female', 'Female'],
                ['other', 'Other'],
              ].map(([v, l]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => set('gender', v)}
                  className="flex-1 py-2.5 rounded-xl text-xs font-semibold border transition-all active:scale-95"
                  style={
                    form.gender === v
                      ? {
                        background: 'rgba(16,185,129,0.12)',
                        border: '1.5px solid rgba(16,185,129,0.5)',
                        color: '#10b981',
                      }
                      : {
                        background: 'rgba(24,24,27,0.6)',
                        border: '1.5px solid rgba(63,63,70,0.5)',
                        color: '#71717a',
                      }
                  }
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Save / Reset Actions */}
      <div className="flex gap-3">
        <button
          onClick={handleReset}
          className="px-5 py-3.5 rounded-2xl text-sm font-bold border border-red-500/20 text-red-400 bg-red-500/5 hover:bg-red-500/10 transition-colors active:scale-95"
        >
          🚨 Reset All Data
        </button>
        <button
          onClick={save}
          className="flex-1 px-5 py-3.5 rounded-2xl text-sm font-bold transition-all text-zinc-950 hover:brightness-110 active:scale-98"
          style={{
            background: saved ? '#10b981' : 'var(--accent)',
            color: saved ? '#fff' : '#000',
            boxShadow: `0 4px 14px ${saved ? 'rgba(16,185,129,0.25)' : 'rgba(249,115,22,0.25)'}`,
          }}
        >
          {saved ? '✓ Settings Saved!' : '💾 Save Settings'}
        </button>
      </div>
    </div>
  )
}
