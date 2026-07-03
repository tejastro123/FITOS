import toast from 'react-hot-toast'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

import { HABITS } from '../data.js'

import { api } from '../services/api.js'

// Toast styling utility for consistent premium look
const showToast = (message, icon, color = 'rgba(255,255,255,0.08)') => {
  toast(message, {
    icon,
    style: {
      background: '#121214',
      color: '#f4f4f5',
      border: `1px solid ${color}`,
      borderRadius: '14px',
      fontSize: '13px',
      fontWeight: '600',
      padding: '12px 16px',
      fontFamily: "'Inter', sans-serif",
    },
  })
}

// ── Profile Queries ──────────────────────────────────────────────────────────
export function useProfile() {
  return useQuery({
    queryKey: ['profile'],
    queryFn: api.getProfile,
  })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.updateProfile,
    onSuccess: (newProfile) => {
      queryClient.setQueryData(['profile'], newProfile)
      showToast('⚙️ Settings saved successfully!', '⚙️', 'rgba(168,85,247,0.25)')
    },
  })
}

// ── Habits Queries ───────────────────────────────────────────────────────────
export function useHabits() {
  return useQuery({
    queryKey: ['habits'],
    queryFn: api.getHabits,
  })
}

export function useToggleHabit() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.toggleHabit,
    onSuccess: (newHabits, key) => {
      queryClient.setQueryData(['habits'], newHabits)
      const isDone = newHabits[key]
      if (isDone) {
        const match = key.match(/-h(\d+)$/)
        const hIdx = match ? parseInt(match[1]) : 0
        const hName = HABITS[hIdx]?.name || 'Habit'

        // Calculate current streak
        let streak = 0
        for (let i = 0; i < 30; i++) {
          const d = new Date()
          d.setDate(d.getDate() - i)
          const dk = d.toISOString().slice(0, 10)
          let dailyDone = 0
          HABITS.forEach((_, hi) => {
            if (newHabits[`${dk}-h${hi}`]) dailyDone++
          })
          if (dailyDone / HABITS.length >= 0.8) streak++
          else if (i > 0) break
        }

        showToast(`Habit checked! Streak at ${streak} days`, '🔥', 'rgba(249,115,22,0.25)')
      }
    },
  })
}

// ── Water Queries ────────────────────────────────────────────────────────────
export function useWater() {
  return useQuery({
    queryKey: ['water'],
    queryFn: api.getWater,
  })
}

export function useAddWater() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.addWater,
    onSuccess: (newWater, variables) => {
      queryClient.setQueryData(['water'], newWater)
      const todayVal = newWater[variables.date] || 0
      showToast(`Logged +${variables.ml}ml Water!`, '💧', 'rgba(14,165,233,0.25)')

      // Trigger special alert if goal is hit
      if (todayVal >= 3500 && todayVal - variables.ml < 3500) {
        showToast('Water goal reached for today!', '👑', 'rgba(16,185,129,0.3)')
      }
    },
  })
}

export function useResetWater() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.resetWater,
    onSuccess: (newWater) => {
      queryClient.setQueryData(['water'], newWater)
      showToast('Water counter reset for today.', '🔄', 'rgba(113,113,122,0.25)')
    },
  })
}

// ── Weight Queries ───────────────────────────────────────────────────────────
export function useWeights() {
  return useQuery({
    queryKey: ['weights'],
    queryFn: api.getWeights,
  })
}

export function useLogWeight() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.logWeight,
    onSuccess: (newWeights, variables) => {
      queryClient.setQueryData(['weights'], newWeights)
      showToast(`Weight updated: ${variables.val}kg logged!`, '⚖️', 'rgba(236,72,153,0.25)')
    },
  })
}

// ── Sleep Queries ────────────────────────────────────────────────────────────
export function useSleep() {
  return useQuery({
    queryKey: ['sleep'],
    queryFn: api.getSleep,
  })
}

export function useLogSleep() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.logSleep,
    onSuccess: (newSleep, variables) => {
      queryClient.setQueryData(['sleep'], newSleep)
      showToast(`Sleep logged — ${variables.duration}h`, '✓', 'rgba(16,185,129,0.25)')
    },
  })
}

// ── Journal Queries ──────────────────────────────────────────────────────────
export function useJournal() {
  return useQuery({
    queryKey: ['journal'],
    queryFn: api.getJournal,
  })
}

export function useLogJournal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.logJournal,
    onSuccess: (newJournal) => {
      queryClient.setQueryData(['journal'], newJournal)
      showToast('Reflection entry added to journal.', '📓', 'rgba(245,158,11,0.25)')
    },
  })
}

// ── Nutrition/Meals Queries ──────────────────────────────────────────────────
export function useMeals() {
  return useQuery({
    queryKey: ['meals'],
    queryFn: api.getMeals,
  })
}

export function useToggleMeal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.toggleMeal,
    onSuccess: (newMeals, key) => {
      queryClient.setQueryData(['meals'], newMeals)
      const isEaten = newMeals[key]
      if (isEaten) {
        const match = key.match(/-([^-]+)$/)
        const mealName = match ? match[1] : 'Meal'
        showToast(
          `Meal logged — ${mealName.toUpperCase()} is ready!`,
          '🍽️',
          'rgba(16,185,129,0.25)'
        )
      }
    },
  })
}

// ── Workout/Exercises Queries ────────────────────────────────────────────────
export function useExercises() {
  return useQuery({
    queryKey: ['exercises'],
    queryFn: api.getExercises,
  })
}

export function useToggleExercise() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.toggleExercise,
    onSuccess: (newExercises, key) => {
      queryClient.setQueryData(['exercises'], newExercises)
      const isDone = newExercises[key]
      if (isDone) {
        showToast('Workout complete! Great work', '💪', 'rgba(236,72,153,0.3)')
      }
    },
  })
}

// ── Grocery Queries ──────────────────────────────────────────────────────────
export function useGroceries() {
  return useQuery({
    queryKey: ['groceries'],
    queryFn: api.getGroceries,
  })
}

export function useToggleGrocery() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.toggleGrocery,
    onSuccess: (newGroceries, item) => {
      queryClient.setQueryData(['groceries'], newGroceries)
      const isBought = newGroceries[item]
      if (isBought) {
        showToast(`Grocery item checked off: ${item}!`, '🛒', 'rgba(16,185,129,0.25)')
      }
    },
  })
}

// ── Measurements Queries ─────────────────────────────────────────────────────
export function useMeasurements() {
  return useQuery({
    queryKey: ['measurements'],
    queryFn: api.getMeasurements,
  })
}

export function useSetMeasurement() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.setMeasurement,
    onSuccess: (newMeasurements) => {
      queryClient.setQueryData(['measurements'], newMeasurements)
      showToast('Body measurements updated!', '📐', 'rgba(14,165,233,0.25)')
    },
  })
}

// ── Steps Queries ────────────────────────────────────────────────────────────
export function useSteps() {
  return useQuery({
    queryKey: ['steps'],
    queryFn: api.getSteps,
  })
}

export function useLogSteps() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.logSteps,
    onSuccess: (newSteps, variables) => {
      queryClient.setQueryData(['steps'], newSteps)
      const count = variables.val
      showToast(`Logged ${count.toLocaleString()} steps!`, '🚶', 'rgba(249,115,22,0.25)')

      if (count >= 10000) {
        showToast('🎯 10,000 steps achieved! Goal completed!', '👑', 'rgba(16,185,129,0.3)')
      }
    },
  })
}

export function useAddSteps() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.addSteps,
    onSuccess: (newSteps, variables) => {
      queryClient.setQueryData(['steps'], newSteps)
      const date = variables.date
      const count = newSteps[date] || 0
      showToast(`Added +${variables.val.toLocaleString()} steps!`, '🚶', 'rgba(249,115,22,0.25)')

      if (count >= 10000 && count - variables.val < 10000) {
        showToast('🎯 10,000 steps achieved! Goal completed!', '👑', 'rgba(16,185,129,0.3)')
      }
    },
  })
}

// ── Advanced Nutrition Queries ───────────────────────────────────────────────
export function useMealsLog() {
  return useQuery({
    queryKey: ['mealsLog'],
    queryFn: api.getMealsLog,
  })
}

export function useAddMealLog() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.addMealLog,
    onSuccess: (newMealsLog, variables) => {
      queryClient.setQueryData(['mealsLog'], newMealsLog)
      showToast(
        `Logged ${variables.food.name} to ${variables.slot}!`,
        '🍽️',
        'rgba(16,185,129,0.25)'
      )
    },
  })
}

export function useDeleteMealLog() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.deleteMealLog,
    onSuccess: (newMealsLog) => {
      queryClient.setQueryData(['mealsLog'], newMealsLog)
      showToast('Food item removed from log.', '🗑️', 'rgba(239,68,68,0.25)')
    },
  })
}

export function useCustomFoods() {
  return useQuery({
    queryKey: ['customFoods'],
    queryFn: api.getCustomFoods,
  })
}

export function useAddCustomFood() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.addCustomFood,
    onSuccess: (newCustomFoods) => {
      queryClient.setQueryData(['customFoods'], newCustomFoods)
      showToast('Custom food saved to your database!', '🥗', 'rgba(16,185,129,0.25)')
    },
  })
}

export function useDeleteCustomFood() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.deleteCustomFood,
    onSuccess: (newCustomFoods) => {
      queryClient.setQueryData(['customFoods'], newCustomFoods)
      showToast('Custom food deleted.', '🗑️', 'rgba(239,68,68,0.25)')
    },
  })
}

export function useRecipes() {
  return useQuery({
    queryKey: ['recipes'],
    queryFn: api.getRecipes,
  })
}

export function useAddRecipe() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.addRecipe,
    onSuccess: (newRecipes) => {
      queryClient.setQueryData(['recipes'], newRecipes)
      showToast('Recipe builder saved successfully!', '🍲', 'rgba(16,185,129,0.25)')
    },
  })
}

export function useDeleteRecipe() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.deleteRecipe,
    onSuccess: (newRecipes) => {
      queryClient.setQueryData(['recipes'], newRecipes)
      showToast('Recipe deleted.', '🗑️', 'rgba(239,68,68,0.25)')
    },
  })
}

// ── Master Reset ─────────────────────────────────────────────────────────────
export function useResetAll() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.resetAll,
    onSuccess: () => {
      queryClient.setQueryData(['profile'], null)
      queryClient.setQueryData(['habits'], {})
      queryClient.setQueryData(['water'], {})
      queryClient.setQueryData(['weights'], {})
      queryClient.setQueryData(['sleep'], [])
      queryClient.setQueryData(['journal'], [])
      queryClient.setQueryData(['meals'], {})
      queryClient.setQueryData(['exercises'], {})
      queryClient.setQueryData(['groceries'], {})
      queryClient.setQueryData(['measurements'], {})
      queryClient.setQueryData(['steps'], {})
      queryClient.setQueryData(['mealsLog'], {})
      queryClient.setQueryData(['customFoods'], [])
      queryClient.setQueryData(['recipes'], [])
      queryClient.invalidateQueries()
      showToast('FitOS database has been reset.', '🚨', 'rgba(239,68,68,0.3)')
    },
  })
}
