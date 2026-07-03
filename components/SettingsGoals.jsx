/* eslint-disable jsx-a11y/label-has-associated-control */
/* eslint-disable no-unused-vars */
import React from 'react'

export default function SettingsGoals({ form, set, save, saved }) {
  // Ensure default fallback values for new goal fields
  const goalSteps = form.goalSteps || 10000
  const goalWater = form.goalWater || 2500
  const goalCalories = form.goalCalories || 500
  const goalSleep = form.goalSleep || 8
  const goalWorkouts = form.goalWorkouts || 4
  const macroProtein = form.macroProtein || 30
  const macroCarbs = form.macroCarbs || 45
  const macroFat = form.macroFat || 25

  const macroSum = Number(macroProtein) + Number(macroCarbs) + Number(macroFat)
  const isMacroValid = macroSum === 100

  // Calculate estimated basal/active metabolism summary
  const calculateBMR = () => {
    const age = Number(form.age) || 25
    const height = Number(form.heightCm) || 175
    const weight = Number(form.goalWeight) || 70
    const gender = form.gender || 'male'

    // Mifflin-St Jeor Equation
    let bmr = 10 * weight + 6.25 * height - 5 * age
    if (gender === 'male') {
      bmr += 5
    } else {
      bmr -= 161
    }
    return Math.round(bmr)
  }

  const calculateTDEE = () => {
    const bmr = calculateBMR()
    const multipliers = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      active: 1.725
    }
    const mult = multipliers[form.activityLevel] || 1.55
    return Math.round(bmr * mult)
  }

  const bmr = calculateBMR()
  const tdee = calculateTDEE()

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Target Metrics Config */}
      <div
        className="glass-panel rounded-2xl p-6 relative overflow-hidden"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-full blur-3xl pointer-events-none" />
        <h3 className="font-bold text-sm text-zinc-300 uppercase tracking-widest flex items-center gap-2 mb-6">
          <span>🎯</span> Daily Activity & Health Targets
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Steps Goal */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs text-zinc-400 font-semibold flex items-center gap-1.5">
                <span>🚶</span> Steps Target
              </label>
              <span className="text-xs font-mono font-bold text-[var(--accent)]">{Number(goalSteps).toLocaleString()} steps</span>
            </div>
            <input
              type="range"
              min="3000"
              max="25000"
              step="500"
              value={goalSteps}
              onChange={(e) => set('goalSteps', Number(e.target.value))}
              className="w-full accent-[var(--accent)] h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {/* Hydration Goal */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs text-zinc-400 font-semibold flex items-center gap-1.5">
                <span>💧</span> Hydration Goal
              </label>
              <span className="text-xs font-mono font-bold text-[var(--accent)]">{Number(goalWater).toLocaleString()} ml</span>
            </div>
            <input
              type="range"
              min="1000"
              max="6000"
              step="250"
              value={goalWater}
              onChange={(e) => set('goalWater', Number(e.target.value))}
              className="w-full accent-[var(--accent)] h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {/* Active Calories Goal */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs text-zinc-400 font-semibold flex items-center gap-1.5">
                <span>🔥</span> Active Energy Burn Goal
              </label>
              <span className="text-xs font-mono font-bold text-[var(--accent)]">{goalCalories} kcal</span>
            </div>
            <input
              type="range"
              min="100"
              max="2000"
              step="50"
              value={goalCalories}
              onChange={(e) => set('goalCalories', Number(e.target.value))}
              className="w-full accent-[var(--accent)] h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {/* Sleep Goal */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs text-zinc-400 font-semibold flex items-center gap-1.5">
                <span>😴</span> Sleep Duration Target
              </label>
              <span className="text-xs font-mono font-bold text-[var(--accent)]">{goalSleep} hours</span>
            </div>
            <input
              type="range"
              min="5"
              max="10"
              step="0.5"
              value={goalSleep}
              onChange={(e) => set('goalSleep', Number(e.target.value))}
              className="w-full accent-[var(--accent)] h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {/* Weekly Workouts */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs text-zinc-400 font-semibold flex items-center gap-1.5">
                <span>🏋️</span> Weekly Workouts
              </label>
              <span className="text-xs font-mono font-bold text-[var(--accent)]">{goalWorkouts} sessions / week</span>
            </div>
            <input
              type="range"
              min="1"
              max="7"
              step="1"
              value={goalWorkouts}
              onChange={(e) => set('goalWorkouts', Number(e.target.value))}
              className="w-full accent-[var(--accent)] h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {/* Primary Goal */}
          <div className="space-y-1.5">
            <label className="text-xs text-zinc-400 font-semibold block">Primary Focus</label>
            <div className="flex flex-wrap gap-2">
              {[
                ['weight_loss', '🔥 Weight Loss'],
                ['muscle_gain', '💪 Muscle Gain'],
                ['maintenance', '⚖️ Maintenance'],
              ].map(([v, l]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => set('goal', v)}
                  className="flex-1 py-2.5 rounded-xl text-xs font-semibold border transition-all active:scale-95 whitespace-nowrap"
                  style={
                    form.goal === v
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
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* LifeStyle Targets */}
        <div className="mt-8 pt-6 border-t border-zinc-800/40 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <label className="text-xs text-zinc-400 font-semibold block">Activity Factor</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                ['sedentary', '🪑 Sedentary'],
                ['light', '🚶 Light'],
                ['moderate', '🏃 Moderate'],
                ['active', '⚡ Active'],
              ].map(([v, l]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => set('activityLevel', v)}
                  className="py-2.5 rounded-xl text-xs font-semibold border transition-all active:scale-95"
                  style={
                    form.activityLevel === v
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
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 font-semibold block">Workout Location</label>
              <div className="flex gap-2">
                {[
                  ['home', '🏠 Home'],
                  ['gym', '🏋️ Gym'],
                ].map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => set('workoutLocation', v)}
                    className="flex-1 py-2.5 rounded-xl text-xs font-semibold border transition-all active:scale-95"
                    style={
                      form.workoutLocation === v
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
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 font-semibold block">Food Preference</label>
              <div className="flex gap-2">
                {[
                  ['veg', '🥦 Veg'],
                  ['non_veg', '🍗 Meat'],
                ].map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => set('foodPref', v)}
                    className="flex-1 py-2.5 rounded-xl text-xs font-semibold border transition-all active:scale-95"
                    style={
                      form.foodPref === v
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
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Macronutrient Split Panel */}
      <div
        className="glass-panel rounded-2xl p-6 border border-zinc-800/40 relative overflow-hidden"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <h3 className="font-bold text-sm text-zinc-300 uppercase tracking-widest flex items-center gap-2 mb-2">
          <span>🥑</span> Macronutrient splits
        </h3>
        <p className="text-xs text-zinc-500 mb-6 leading-relaxed">
          Distribute your daily calories across Protein, Carbohydrates, and Fats. The splits must sum up to exactly 100%.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-rose-450">🥩 Protein</span>
              <span className="font-mono font-bold text-white">{macroProtein}%</span>
            </div>
            <input
              type="range"
              min="10"
              max="70"
              step="5"
              value={macroProtein}
              onChange={(e) => set('macroProtein', Number(e.target.value))}
              className="w-full accent-rose-500 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-amber-500">🌾 Carbohydrates</span>
              <span className="font-mono font-bold text-white">{macroCarbs}%</span>
            </div>
            <input
              type="range"
              min="10"
              max="80"
              step="5"
              value={macroCarbs}
              onChange={(e) => set('macroCarbs', Number(e.target.value))}
              className="w-full accent-amber-500 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-sky-400">🥥 Fats</span>
              <span className="font-mono font-bold text-white">{macroFat}%</span>
            </div>
            <input
              type="range"
              min="10"
              max="60"
              step="5"
              value={macroFat}
              onChange={(e) => set('macroFat', Number(e.target.value))}
              className="w-full accent-sky-400 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
            />
          </div>
        </div>

        {/* Macro validation details banner */}
        <div
          className={`mt-6 p-4 rounded-xl border flex items-center justify-between transition-all ${isMacroValid
              ? 'border-emerald-500/20 bg-emerald-500/5 text-emerald-400'
              : 'border-red-500/20 bg-red-500/5 text-red-400'
            }`}
        >
          <div className="text-xs">
            <strong className="block font-bold">
              {isMacroValid ? '✓ Allocation Validated' : '⚠️ Allocation Mismatch'}
            </strong>
            <span className="text-[10px] text-zinc-500 block leading-tight mt-0.5">
              Current total splits: {macroSum}% (Must equal 100%)
            </span>
          </div>
          <span className="text-xs font-mono font-bold">{macroSum} / 100</span>
        </div>
      </div>

      {/* Metabolism Diagnostics */}
      <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 grid grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-900/50">
          <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider block">Estimated Basal Metabolic Rate</span>
          <strong className="text-xl text-white block mt-1">{bmr} <span className="text-[10px] text-zinc-500 font-normal">kcal/day</span></strong>
          <span className="text-[9px] text-zinc-550 block mt-1">Calorie expenditure at complete rest</span>
        </div>
        <div className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-900/50">
          <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider block">Total Daily Energy Expenditure</span>
          <strong className="text-xl text-white block mt-1">{tdee} <span className="text-[10px] text-zinc-500 font-normal">kcal/day</span></strong>
          <span className="text-[9px] text-zinc-550 block mt-1">Maintenance calories based on activity level</span>
        </div>
      </div>

      {/* Save Button */}
      <button
        onClick={save}
        className="w-full px-5 py-3.5 rounded-2xl text-sm font-bold transition-all text-zinc-950 hover:brightness-110 active:scale-98"
        style={{
          background: saved ? '#10b981' : 'var(--accent)',
          color: saved ? '#fff' : '#000',
          boxShadow: `0 4px 14px ${saved ? 'rgba(16,185,129,0.25)' : 'rgba(249,115,22,0.25)'}`,
        }}
      >
        {saved ? '✓ Goals Saved!' : '💾 Save Goals & Lifestyle'}
      </button>
    </div>
  )
}
