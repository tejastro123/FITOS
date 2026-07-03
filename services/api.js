import { dbInstance } from './db.js'
import { storageService } from './storageService.js'

const delay = (ms = 100) => new Promise((resolve) => setTimeout(resolve, ms))

// Route all writes through storageService:
//   → always writes IndexedDB first
//   → queues cloud sync only if cloud mode is active
const touchAndQueue = async (storeName, key, value) => {
  return storageService.save(storeName, key, value)
}

// Database Migration & Initialization Guard
let isMigrated = false
const ensureMigration = async () => {
  if (isMigrated) return
  isMigrated = true
  try {
    const legacyRaw = localStorage.getItem('fitos_db')
    if (!legacyRaw) return

    const legacy = JSON.parse(legacyRaw)
    const existing = await dbInstance.get('profile', 'main')
    if (!existing && legacy.profile) {
      console.log('[IndexedDB] Migrating legacy LocalStorage databases to IndexedDB stores...')

      // Save profile
      await dbInstance.put('profile', 'main', legacy.profile)

      // Save maps
      const mapStores = [
        'habits',
        'water',
        'weights',
        'meals',
        'groceries',
        'measurements',
        'steps',
        'mealsLog',
      ]
      for (const store of mapStores) {
        const data = legacy[store] || {}
        for (const [k, v] of Object.entries(data)) {
          await dbInstance.put(store, k, v)
        }
      }

      // Save arrays
      if (Array.isArray(legacy.sleep)) {
        for (const s of legacy.sleep) {
          await dbInstance.put('sleep', s.date, s)
        }
      }
      if (Array.isArray(legacy.journal)) {
        for (const j of legacy.journal) {
          await dbInstance.put('journal', j.date, j)
        }
      }
      if (Array.isArray(legacy.customFoods)) {
        for (const cf of legacy.customFoods) {
          await dbInstance.put('customFoods', cf.id, cf)
        }
      }
      if (Array.isArray(legacy.recipes)) {
        for (const r of legacy.recipes) {
          await dbInstance.put('recipes', r.id, r)
        }
      }
      console.log('[IndexedDB] Migration successfully verified and committed.')
    }
  } catch (error) {
    console.error('Migration failed:', error)
  }
}

export const api = {
  // ── Profile ────────────────────────────────────────────────────────────
  async getProfile() {
    await ensureMigration()
    await delay()
    const val = await dbInstance.get('profile', 'main')
    return val !== undefined ? val : null
  },
  async updateProfile(profileData) {
    await ensureMigration()
    await delay()
    const updated = await touchAndQueue('profile', 'main', profileData)
    return updated
  },

  // ── Habits ─────────────────────────────────────────────────────────────
  async getHabits() {
    await ensureMigration()
    await delay()
    return await dbInstance.getAsObjectMap('habits')
  },
  async toggleHabit(key) {
    await ensureMigration()
    await delay()
    const current = await dbInstance.get('habits', key)
    const updated = !current
    await touchAndQueue('habits', key, updated)
    return await dbInstance.getAsObjectMap('habits')
  },

  // ── Water ──────────────────────────────────────────────────────────────
  async getWater() {
    await ensureMigration()
    await delay()
    return await dbInstance.getAsObjectMap('water')
  },
  async addWater({ date, ml }) {
    await ensureMigration()
    await delay()
    const current = (await dbInstance.get('water', date)) || 0
    const updated = Math.max(0, current + ml)
    await touchAndQueue('water', date, updated)
    return await dbInstance.getAsObjectMap('water')
  },
  async resetWater(date) {
    await ensureMigration()
    await delay()
    await touchAndQueue('water', date, 0)
    return await dbInstance.getAsObjectMap('water')
  },

  // ── Weights ────────────────────────────────────────────────────────────
  async getWeights() {
    await ensureMigration()
    await delay()
    return await dbInstance.getAsObjectMap('weights')
  },
  async logWeight({ weekIdx, val }) {
    await ensureMigration()
    await delay()
    localStorage.setItem('fitos_manual_weights_current', 'true')
    localStorage.setItem(`fitos_manual_weights_${weekIdx}`, 'true')
    localStorage.setItem('fitos_manual_measurements_weight-current', 'true')
    await touchAndQueue('weights', weekIdx, val)
    return await dbInstance.getAsObjectMap('weights')
  },

  // ── Sleep ──────────────────────────────────────────────────────────────
  async getSleep() {
    await ensureMigration()
    await delay()
    const list = await dbInstance.getAll('sleep')
    return list.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 90)
  },
  async logSleep(entry) {
    await ensureMigration()
    await delay()
    localStorage.setItem(`fitos_manual_sleep_${entry.date}`, 'true')
    await touchAndQueue('sleep', entry.date, entry)
    const list = await dbInstance.getAll('sleep')
    return list.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 90)
  },

  // ── Journal ────────────────────────────────────────────────────────────
  async getJournal() {
    await ensureMigration()
    await delay()
    const list = await dbInstance.getAll('journal')
    return list.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 90)
  },
  async logJournal(entry) {
    await ensureMigration()
    await delay()
    await touchAndQueue('journal', entry.date, entry)
    const list = await dbInstance.getAll('journal')
    return list.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 90)
  },

  // ── Meals ──────────────────────────────────────────────────────────────
  async getMeals() {
    await ensureMigration()
    await delay()
    return await dbInstance.getAsObjectMap('meals')
  },
  async toggleMeal(key) {
    await ensureMigration()
    await delay()
    const current = await dbInstance.get('meals', key)
    const updated = !current
    await touchAndQueue('meals', key, updated)
    return await dbInstance.getAsObjectMap('meals')
  },

  // ── Meals Log (Advanced Food logging) ──────────────────────────────────
  async getMealsLog() {
    await ensureMigration()
    await delay()
    return await dbInstance.getAsObjectMap('mealsLog')
  },
  async addMealLog({ date, slot, food }) {
    await ensureMigration()
    await delay()
    const current = (await dbInstance.get('mealsLog', date)) || {}
    if (!current[slot]) current[slot] = []
    current[slot].push(food)
    await touchAndQueue('mealsLog', date, current)
    return await dbInstance.getAsObjectMap('mealsLog')
  },
  async deleteMealLog({ date, slot, index }) {
    await ensureMigration()
    await delay()
    const current = (await dbInstance.get('mealsLog', date)) || {}
    if (current[slot]) {
      current[slot].splice(index, 1)
      await touchAndQueue('mealsLog', date, current)
    }
    return await dbInstance.getAsObjectMap('mealsLog')
  },

  // ── Custom Foods & Recipes ─────────────────────────────────────────────
  async getCustomFoods() {
    await ensureMigration()
    await delay()
    return await dbInstance.getAll('customFoods')
  },
  async addCustomFood(food) {
    await ensureMigration()
    await delay()
    const id = 'f-' + Date.now()
    const newFood = { ...food, id }
    await touchAndQueue('customFoods', id, newFood)
    return await dbInstance.getAll('customFoods')
  },
  async deleteCustomFood(id) {
    await ensureMigration()
    await delay()
    await dbInstance.delete('customFoods', id)
    syncEngine.queueLocalUpdate('customFoods', id)
    return await dbInstance.getAll('customFoods')
  },
  async getRecipes() {
    await ensureMigration()
    await delay()
    return await dbInstance.getAll('recipes')
  },
  async addRecipe(recipe) {
    await ensureMigration()
    await delay()
    const id = 'r-' + Date.now()
    const newRecipe = { ...recipe, id }
    await touchAndQueue('recipes', id, newRecipe)
    return await dbInstance.getAll('recipes')
  },
  async deleteRecipe(id) {
    await ensureMigration()
    await delay()
    await dbInstance.delete('recipes', id)
    syncEngine.queueLocalUpdate('recipes', id)
    return await dbInstance.getAll('recipes')
  },

  // ── Exercises ──────────────────────────────────────────────────────────
  async getExercises() {
    await ensureMigration()
    await delay()
    return await dbInstance.getAsObjectMap('exercises')
  },
  async toggleExercise(key) {
    await ensureMigration()
    await delay()
    const current = await dbInstance.get('exercises', key)
    const updated = !current
    await touchAndQueue('exercises', key, updated)
    return await dbInstance.getAsObjectMap('exercises')
  },

  // ── Groceries ──────────────────────────────────────────────────────────
  async getGroceries() {
    await ensureMigration()
    await delay()
    return await dbInstance.getAsObjectMap('groceries')
  },
  async toggleGrocery(item) {
    await ensureMigration()
    await delay()
    const current = await dbInstance.get('groceries', item)
    const updated = !current
    await touchAndQueue('groceries', item, updated)
    return await dbInstance.getAsObjectMap('groceries')
  },

  // ── Measurements ───────────────────────────────────────────────────────
  async getMeasurements() {
    await ensureMigration()
    await delay()
    return await dbInstance.getAsObjectMap('measurements')
  },
  async setMeasurement({ key, val }) {
    await ensureMigration()
    await delay()
    localStorage.setItem(`fitos_manual_measurements_${key}`, 'true')
    await touchAndQueue('measurements', key, val)
    return await dbInstance.getAsObjectMap('measurements')
  },

  // ── Steps ──────────────────────────────────────────────────────────────
  async getSteps() {
    await ensureMigration()
    await delay()
    return await dbInstance.getAsObjectMap('steps')
  },
  async logSteps({ date, val }) {
    await ensureMigration()
    await delay()
    localStorage.setItem(`fitos_manual_steps_${date}`, 'true')
    await touchAndQueue('steps', date, Math.max(0, val))
    return await dbInstance.getAsObjectMap('steps')
  },
  async addSteps({ date, val }) {
    await ensureMigration()
    await delay()
    localStorage.setItem(`fitos_manual_steps_${date}`, 'true')
    const current = (await dbInstance.get('steps', date)) || 0
    const updated = Math.max(0, current + val)
    await touchAndQueue('steps', date, updated)
    return await dbInstance.getAsObjectMap('steps')
  },

  // ── Reset ──────────────────────────────────────────────────────────────
  async resetAll() {
    await ensureMigration()
    await delay()

    // Clear all IndexedDB stores
    const stores = [
      'profile',
      'habits',
      'water',
      'weights',
      'sleep',
      'journal',
      'meals',
      'mealsLog',
      'customFoods',
      'recipes',
      'exercises',
      'groceries',
      'measurements',
      'steps',
      'syncQueue',
    ]
    for (const store of stores) {
      await dbInstance.clear(store)
    }

    // Also clear localStorage database
    localStorage.removeItem('fitos_db')
    syncEngine.logout()

    return {
      profile: null,
      habits: {},
      water: {},
      weights: {},
      sleep: [],
      journal: [],
      meals: {},
      exercises: {},
      groceries: {},
      measurements: {},
      steps: {},
      mealsLog: {},
      customFoods: [],
      recipes: [],
    }
  },
}
