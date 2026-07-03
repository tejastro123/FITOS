import { create } from 'zustand'
import { persist, devtools } from 'zustand/middleware'

// ── KEY HELPERS ───────────────────────────────────────────────────────────────
export const todayKey = () => new Date().toISOString().slice(0, 10)

export const getDayIndex = () => {
  const d = new Date().getDay()
  return d === 0 ? 6 : d - 1 // 0=Mon … 6=Sun
}

// ── STORE ─────────────────────────────────────────────────────────────────────
export const useFitStore = create(
  devtools(
    persist(
      (set, get) => ({
        // ── Profile ────────────────────────────────────────────────────────────
        profile: null,
        setProfile: (p) => set({ profile: p }, false, 'setProfile'),
        updateProfile: (updates) =>
          set((s) => ({ profile: { ...s.profile, ...updates } }), false, 'updateProfile'),

        // ── Habits ─────────────────────────────────────────────────────────────
        habits: {},
        toggleHabit: (key) =>
          set((s) => ({ habits: { ...s.habits, [key]: !s.habits[key] } }), false, 'toggleHabit'),
        setHabit: (key, val) =>
          set((s) => ({ habits: { ...s.habits, [key]: val } }), false, 'setHabit'),

        // ── Water ──────────────────────────────────────────────────────────────
        water: {},
        addWater: (date, ml) =>
          set(
            (s) => ({
              water: { ...s.water, [date]: Math.max(0, (s.water[date] || 0) + ml) },
            }),
            false,
            'addWater'
          ),
        setWater: (date, ml) =>
          set((s) => ({ water: { ...s.water, [date]: Math.max(0, ml) } }), false, 'setWater'),
        resetWater: (date) =>
          set((s) => ({ water: { ...s.water, [date]: 0 } }), false, 'resetWater'),

        // ── Weights ────────────────────────────────────────────────────────────
        weights: {},
        logWeight: (weekIdx, val) =>
          set((s) => ({ weights: { ...s.weights, [weekIdx]: val } }), false, 'logWeight'),

        // ── Sleep ──────────────────────────────────────────────────────────────
        sleep: [],
        logSleep: (entry) =>
          set(
            (s) => ({
              sleep: [entry, ...s.sleep.filter((e) => e.date !== entry.date)].slice(0, 90),
            }),
            false,
            'logSleep'
          ),

        // ── Journal ────────────────────────────────────────────────────────────
        journal: [],
        logJournal: (entry) =>
          set(
            (s) => ({
              journal: [entry, ...s.journal.filter((e) => e.date !== entry.date)].slice(0, 90),
            }),
            false,
            'logJournal'
          ),

        // ── Meals ──────────────────────────────────────────────────────────────
        meals: {},
        toggleMeal: (key) =>
          set((s) => ({ meals: { ...s.meals, [key]: !s.meals[key] } }), false, 'toggleMeal'),

        // ── Exercises ──────────────────────────────────────────────────────────
        exercises: {},
        toggleExercise: (key) =>
          set(
            (s) => ({ exercises: { ...s.exercises, [key]: !s.exercises[key] } }),
            false,
            'toggleExercise'
          ),

        // ── Steps ──────────────────────────────────────────────────────────────
        steps: {},
        logSteps: (date, count) =>
          set((s) => ({ steps: { ...s.steps, [date]: count } }), false, 'logSteps'),

        // ── Groceries ──────────────────────────────────────────────────────────
        groceries: {},
        toggleGrocery: (item) =>
          set(
            (s) => ({ groceries: { ...s.groceries, [item]: !s.groceries[item] } }),
            false,
            'toggleGrocery'
          ),

        // ── Measurements ───────────────────────────────────────────────────────
        measurements: {},
        setMeasurement: (key, val) =>
          set(
            (s) => ({ measurements: { ...s.measurements, [key]: val } }),
            false,
            'setMeasurement'
          ),

        // ── Notes ──────────────────────────────────────────────────────────────
        notes: {},
        setNote: (weekIdx, text) =>
          set((s) => ({ notes: { ...s.notes, [weekIdx]: text } }), false, 'setNote'),

        // ── Derived selectors ──────────────────────────────────────────────────
        getTodayWater: () => get().water[todayKey()] || 0,
        getTodaySteps: () => get().steps[todayKey()] || 0,
        getLastWeight: () => {
          const weights = get().weights
          const profile = get().profile
          const vals = Object.values(weights).filter(Boolean)
          return vals.length ? +vals[vals.length - 1] : +(profile?.startWeight || 100)
        },
        getHabitDoneCount: (weekKey, dayIdx, totalHabits) => {
          const habits = get().habits
          let count = 0
          for (let hi = 0; hi < totalHabits; hi++) {
            if (habits[`${weekKey}-d${dayIdx}-h${hi}`]) count++
          }
          return count
        },
        computeStreak: (totalHabits) => {
          const habits = get().habits
          const today = new Date()
          let streak = 0
          for (let i = 0; i < 90; i++) {
            const d = new Date(today)
            d.setDate(d.getDate() - i)
            const dk = d.toISOString().slice(0, 10)
            let done = 0
            for (let hi = 0; hi < totalHabits; hi++) {
              const found = Object.entries(habits).some(
                ([k, v]) => v && k.includes(`-h${hi}`) && k.startsWith(`w`)
              )
              if (found) done++
            }
            // Use date-based key approach
            const dayHabitsDone = Object.keys(habits).filter(
              (k) => habits[k] && k.includes(`dt${dk}`)
            ).length
            if (dayHabitsDone >= Math.ceil(totalHabits * 0.8)) streak++
            else if (i > 0) break
          }
          return streak
        },

        // ── Reset ──────────────────────────────────────────────────────────────
        resetAll: () => {
          localStorage.clear()
          set(
            {
              profile: null,
              habits: {},
              water: {},
              weights: {},
              sleep: [],
              journal: [],
              meals: {},
              exercises: {},
              steps: {},
              groceries: {},
              measurements: {},
              notes: {},
            },
            false,
            'resetAll'
          )
        },
      }),
      {
        name: 'fitos-store-v2',
        // Only persist data — not derived actions
        partialize: (s) => ({
          profile: s.profile,
          habits: s.habits,
          water: s.water,
          weights: s.weights,
          sleep: s.sleep,
          journal: s.journal,
          meals: s.meals,
          exercises: s.exercises,
          steps: s.steps,
          groceries: s.groceries,
          measurements: s.measurements,
          notes: s.notes,
        }),
      }
    ),
    { name: 'FitOS Store' }
  )
)

// ── SHALLOW SELECTOR HELPERS (prevents unnecessary re-renders) ────────────────
export const selectProfile = (s) => s.profile
export const selectHabits = (s) => s.habits
export const selectWater = (s) => s.water
export const selectWeights = (s) => s.weights
export const selectSleep = (s) => s.sleep
export const selectJournal = (s) => s.journal
export const selectMeals = (s) => s.meals
export const selectExercises = (s) => s.exercises
export const selectSteps = (s) => s.steps
export const selectGroceries = (s) => s.groceries
export const selectMeasurements = (s) => s.measurements
export const selectNotes = (s) => s.notes
