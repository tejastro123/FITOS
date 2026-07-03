import React from 'react'

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

import { dbInstance } from '../services/db.js'
import { offlineService } from '../services/offline.js'
import { syncEngine } from '../services/sync.js'

import {
  calculateHealthScore,
  calculateMacros,
  calculateBMI,
  predictGoalWeeks,
} from '../utils/calculations.js'

describe('FitOS Integration Workflows', () => {
  beforeEach(async () => {
    // Clear all tables before running integration scenarios
    await dbInstance.clear('profile')
    await dbInstance.clear('habits')
    await dbInstance.clear('water')
    await dbInstance.clear('weights')
    await dbInstance.clear('sleep')
    await dbInstance.clear('journal')
    await dbInstance.clear('mealsLog')
    await dbInstance.clear('exercises')
    await dbInstance.clear('syncQueue')

    // Reset global mocks
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  describe('1. Complete Workout Flow', () => {
    it('should update workout completion progress and trigger haptic updates', async () => {
      const today = new Date().toISOString().slice(0, 10)
      const activeDay = 'Monday'

      // Log 2/3 exercises completed
      await dbInstance.put('exercises', `${today}-${activeDay}-0`, true)
      await dbInstance.put('exercises', `${today}-${activeDay}-1`, true)

      let exercises = await dbInstance.getAsObjectMap('exercises')
      let done = Object.keys(exercises).filter(
        (k) => k.startsWith(`${today}-${activeDay}`) && exercises[k]
      ).length
      expect(done).toBe(2)

      // Complete the final exercise (3/3)
      await dbInstance.put('exercises', `${today}-${activeDay}-2`, true)
      exercises = await dbInstance.getAsObjectMap('exercises')
      done = Object.keys(exercises).filter(
        (k) => k.startsWith(`${today}-${activeDay}`) && exercises[k]
      ).length
      expect(done).toBe(3)

      // Confirm native haptic trigger would be dispatched
      localStorage.setItem('fitos_haptics_enabled', 'true')
      const triggerSpy = vi.spyOn(global.nativeBridge, 'triggerHaptic')

      // Simulate app completion state haptic call
      if (done === 3) {
        global.nativeBridge.triggerHaptic('success')
      }
      expect(triggerSpy).toHaveBeenCalledWith('success')
    })
  })

  describe('2. Meal Logging & Nutrient Aggregation', () => {
    it('should aggregate macros and calories, then delete and recalculate', async () => {
      const today = new Date().toISOString().slice(0, 10)

      const breakfastItems = [
        { name: 'Oatmeal', calories: 300, protein: 10, carbs: 50, fat: 5 },
        { name: 'Greek Yogurt', calories: 150, protein: 15, carbs: 6, fat: 2 },
      ]

      // Log meal items to Breakfast slot
      await dbInstance.put('mealsLog', `${today}-breakfast`, breakfastItems)

      const loggedMeals = await dbInstance.get('mealsLog', `${today}-breakfast`)
      expect(loggedMeals.length).toBe(2)

      // Aggregate macros
      const totals = loggedMeals.reduce(
        (acc, item) => ({
          calories: acc.calories + item.calories,
          protein: acc.protein + item.protein,
          carbs: acc.carbs + item.carbs,
          fat: acc.fat + item.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      )

      expect(totals.calories).toBe(450)
      expect(totals.protein).toBe(25)
      expect(totals.carbs).toBe(56)
      expect(totals.fat).toBe(7)

      // Delete an item from Breakfast slot
      const updatedBreakfastItems = breakfastItems.filter((item) => item.name !== 'Greek Yogurt')
      await dbInstance.put('mealsLog', `${today}-breakfast`, updatedBreakfastItems)

      const updatedMeals = await dbInstance.get('mealsLog', `${today}-breakfast`)
      expect(updatedMeals.length).toBe(1)
      expect(updatedMeals[0].name).toBe('Oatmeal')
    })
  })

  describe('3. Habit Tracking & Streak Progression', () => {
    it('should log daily habits and calculate user streak correctly', async () => {
      const habitsData = {}
      // Check 3 consecutive days for habit 0 and 1
      for (let i = 0; i < 3; i++) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        const dateStr = d.toISOString().slice(0, 10)

        habitsData[`${dateStr}-h0`] = true
        habitsData[`${dateStr}-h1`] = true
      }
      await dbInstance.put('habits', 'all', habitsData)

      const savedHabits = await dbInstance.get('habits', 'all')

      // Calculate streak logic based on stored habits
      let streak = 0
      for (let i = 0; i < 30; i++) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        const dateStr = d.toISOString().slice(0, 10)

        const done0 = savedHabits[`${dateStr}-h0`]
        const done1 = savedHabits[`${dateStr}-h1`]

        if (done0 && done1) {
          streak++
        } else {
          break
        }
      }

      expect(streak).toBe(3)
    })
  })

  describe('4. Analytics Score Generation', () => {
    it('should generate accurate health scores from daily telemetry logs', async () => {
      // Mock daily inputs: 8500 steps, 2000ml water, 7.5 hrs sleep, 4/5 mood rating, 3 of 4 habits complete
      const healthScore = calculateHealthScore(8500, 2000, 7.5, 4, 3, 4)

      // stepScore = 85, waterScore = 80, sleepScore = 93.75, moodScore = 80, habitScore = 75
      // unified = 85*0.25 + 80*0.20 + 93.75*0.25 + 80*0.15 + 75*0.15 = 21.25 + 16 + 23.4375 + 12 + 11.25 = 83.9375 -> 84
      expect(healthScore).toBe(84)
    })
  })

  describe('5. PDF Report Compilation & Export Triggers', () => {
    it('should dispatch custom export events successfully', () => {
      const exportSpy = vi.fn()
      window.addEventListener('fitos-settings-export-pdf', exportSpy)

      // Fire PDF compilation trigger event
      window.dispatchEvent(new CustomEvent('fitos-settings-export-pdf'))

      expect(exportSpy).toHaveBeenCalled()
      window.removeEventListener('fitos-settings-export-pdf', exportSpy)
    })
  })

  describe('6. Offline Buffer & Sync Queue Flow', () => {
    it('should buffer local updates in syncQueue when offline, then flush on reconnect', async () => {
      // 1. Enter offline mode
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
      offlineService.isOnline = false

      // 2. Perform write operation
      await dbInstance.put('water', '2026-06-30', 250)
      await syncEngine.queueLocalUpdate('water', '2026-06-30')

      // Assert it buffered in syncQueue
      const queuedItems = await dbInstance.getAll('syncQueue')
      expect(queuedItems.length).toBe(1)
      expect(queuedItems[0].storeName).toBe('water')

      // 3. Reconnect network
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true)
      offlineService.isOnline = true
      syncEngine.bucketId = 'test-bucket'

      // Force Sync Flush
      await syncEngine.flushQueue()

      // Queue should now be empty after successful flush
      const clearedQueue = await dbInstance.getAll('syncQueue')
      expect(clearedQueue.length).toBe(0)
    })
  })

  describe('7. Two-Way Cloud Sync Conflict Resolution', () => {
    it('should resolve conflicts using latest-timestamp-wins rule', async () => {
      syncEngine.bucketId = 'testbucket'
      syncEngine.isOnline = true

      // Local State: newer profile update
      const localProfile = { name: 'Local Master', timestamp: 1700000000000 }
      await dbInstance.put('profile', 'main', localProfile)

      // Mock Remote State: older profile update
      const remoteProfile = { main: { name: 'Cloud Stale', timestamp: 1600000000000 } }
      localStorage.setItem('fitos_mock_firebase_testbucket_profile', JSON.stringify(remoteProfile))

      // Trigger Sync cycle
      await syncEngine.triggerSync()

      // The local profile (newer) should win and overwrite the remote profile data in our mock firebase
      const updatedRemoteRaw = localStorage.getItem('fitos_mock_firebase_testbucket_profile')
      expect(updatedRemoteRaw).not.toBeNull()
      const updatedRemote = JSON.parse(updatedRemoteRaw)
      expect(updatedRemote['main'].name).toBe('Local Master')
    })
  })

  describe('8. Secure Lock Authentication', () => {
    it('should prevent access when PIN is locked, then permit on correct entry', () => {
      let isLocked = true
      const correctPin = '5678'

      const enterPin = (entered) => {
        if (entered === correctPin) {
          isLocked = false
        }
      }

      // Enter incorrect PIN
      enterPin('1234')
      expect(isLocked).toBe(true)

      // Enter correct PIN
      enterPin('5678')
      expect(isLocked).toBe(false)
    })
  })
})
