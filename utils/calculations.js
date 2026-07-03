/**
 * FitOS Health Calculations & General Utility Functions
 */

/**
 * Calculates Body Mass Index (BMI).
 * @param {number} weightKg
 * @param {number} heightCm
 * @returns {{value: number, category: string}}
 */
export function calculateBMI(weightKg, heightCm) {
  if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) {
    return { value: 0, category: 'Unknown' }
  }
  const heightM = heightCm / 100
  const bmi = +(weightKg / (heightM * heightM)).toFixed(1)
  let category = 'Normal'
  if (bmi < 18.5) category = 'Underweight'
  else if (bmi >= 18.5 && bmi < 25) category = 'Normal'
  else if (bmi >= 25 && bmi < 30) category = 'Overweight'
  else category = 'Obese'
  return { value: bmi, category }
}

/**
 * Calculates Total Daily Energy Expenditure (TDEE).
 * Uses Mifflin-St Jeor Equation.
 * @param {number} weightKg
 * @param {number} heightCm
 * @param {number} age
 * @param {string} gender ('male' | 'female')
 * @param {string} activityLevel ('sedentary' | 'light' | 'moderate' | 'active' | 'very_active')
 * @returns {number}
 */
export function calculateTDEE(weightKg, heightCm, age, gender, activityLevel) {
  if (!weightKg || !heightCm || !age || weightKg <= 0 || heightCm <= 0 || age <= 0) {
    return 2000 // default safe baseline
  }

  // BMR Calculation
  let bmr = 0
  if (gender === 'female') {
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * age - 161
  } else {
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + 5
  }

  // Activity multipliers
  const multipliers = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  }

  const multiplier = multipliers[activityLevel] || 1.2
  return Math.round(bmr * multiplier)
}

/**
 * Calculates target macro nutrients (protein, carbs, fats) in grams.
 * @param {number} calorieTarget
 * @param {string} goal ('weight_loss' | 'muscle_gain' | 'maintenance')
 * @returns {{protein: number, carbs: number, fat: number}}
 */
export function calculateMacros(calorieTarget, goal) {
  if (!calorieTarget || calorieTarget <= 0) {
    return { protein: 0, carbs: 0, fat: 0 }
  }

  let pPct = 0.3 // protein pct
  let fPct = 0.3 // fat pct
  let cPct = 0.4 // carb pct

  if (goal === 'weight_loss') {
    pPct = 0.4 // high protein to preserve muscle
    fPct = 0.25
    cPct = 0.35
  } else if (goal === 'muscle_gain') {
    pPct = 0.3
    fPct = 0.25
    cPct = 0.45 // higher carb to fuel training
  }

  const proteinGrams = Math.round((calorieTarget * pPct) / 4)
  const fatGrams = Math.round((calorieTarget * fPct) / 9)
  const carbGrams = Math.round((calorieTarget * cPct) / 4)

  return { protein: proteinGrams, carbs: carbGrams, fat: fatGrams }
}

/**
 * Calculates daily health score (0-100).
 * @param {number} steps
 * @param {number} waterMl
 * @param {number} sleepHrs
 * @param {number} moodRating (1-5)
 * @param {number} habitsDone
 * @param {number} habitsTotal
 * @returns {number}
 */
export function calculateHealthScore(
  steps,
  waterMl,
  sleepHrs,
  moodRating = 3,
  habitsDone = 0,
  habitsTotal = 1
) {
  if (
    steps === undefined ||
    waterMl === undefined ||
    sleepHrs === undefined ||
    steps === null ||
    waterMl === null ||
    sleepHrs === null ||
    isNaN(steps) ||
    isNaN(waterMl) ||
    isNaN(sleepHrs)
  ) {
    return 75
  }
  const stepScore = Math.min(100, (steps / 10000) * 100)
  const waterScore = Math.min(100, (waterMl / 2500) * 100)
  const sleepScore = Math.min(100, (sleepHrs / 8) * 100)
  const moodScore = Math.min(100, (moodRating / 5) * 100)
  const habitScore = habitsTotal > 0 ? Math.min(100, (habitsDone / habitsTotal) * 100) : 100

  const score = Math.round(
    stepScore * 0.25 + waterScore * 0.2 + sleepScore * 0.25 + moodScore * 0.15 + habitScore * 0.15
  )

  return isNaN(score) ? 75 : Math.max(0, Math.min(100, score))
}

/**
 * Predicts weeks needed to reach weight goal.
 * @param {number} currentWeight
 * @param {number} targetWeight
 * @param {number} dailyCalorieDeficit
 * @returns {number}
 */
export function predictGoalWeeks(currentWeight, targetWeight, dailyCalorieDeficit = 500) {
  if (currentWeight <= targetWeight) return 0
  if (dailyCalorieDeficit <= 0) return 999 // infinite time if no deficit

  // 1 kg of fat = ~7700 kcal
  const totalWeightToLose = currentWeight - targetWeight
  const totalKcalNeeded = totalWeightToLose * 7700
  const daysNeeded = totalKcalNeeded / dailyCalorieDeficit
  return +(daysNeeded / 7).toFixed(1)
}

/**
 * Checks if email address matches basic pattern.
 * @param {string} email
 * @returns {boolean}
 */
export function validateEmail(email) {
  if (!email) return false
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return re.test(email)
}

/**
 * Validates strength of password.
 * @param {string} password
 * @returns {{isValid: boolean, error: string}}
 */
export function validatePassword(password) {
  if (!password || password.length < 6) {
    return { isValid: false, error: 'Password must be at least 6 characters long' }
  }
  return { isValid: true, error: '' }
}

/**
 * Checks if PIN code is a 4-digit numeric string.
 * @param {string} pin
 * @returns {boolean}
 */
export function validatePinCode(pin) {
  return /^\d{4}$/.test(pin)
}

/**
 * Formats a Date object to YYYY-MM-DD string.
 * @param {Date} date
 * @returns {string}
 */
export function formatDate(date) {
  const d = new Date(date)
  if (isNaN(d.getTime())) return ''
  const month = '' + (d.getMonth() + 1)
  const day = '' + d.getDate()
  const year = d.getFullYear()

  return [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-')
}

/**
 * Calculates days between two date strings.
 * @param {string} d1
 * @param {string} d2
 * @returns {number}
 */
export function daysBetween(d1, d2) {
  const date1 = new Date(d1)
  const date2 = new Date(d2)
  if (isNaN(date1.getTime()) || isNaN(date2.getTime())) return 0
  const diffTime = Math.abs(date2 - date1)
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
}
