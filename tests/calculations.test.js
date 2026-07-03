import { describe, it, expect } from 'vitest'

import {
  calculateBMI,
  calculateTDEE,
  calculateMacros,
  calculateHealthScore,
  predictGoalWeeks,
  validateEmail,
  validatePassword,
  validatePinCode,
  formatDate,
  daysBetween,
} from '../utils/calculations.js'

describe('Health & Fitness Calculations', () => {
  describe('calculateBMI', () => {
    it('should correctly calculate normal BMI', () => {
      const result = calculateBMI(70, 175)
      expect(result.value).toBe(22.9)
      expect(result.category).toBe('Normal')
    })

    it('should correctly classify Underweight BMI', () => {
      const result = calculateBMI(50, 175)
      expect(result.value).toBe(16.3)
      expect(result.category).toBe('Underweight')
    })

    it('should correctly classify Overweight BMI', () => {
      const result = calculateBMI(80, 175)
      expect(result.value).toBe(26.1)
      expect(result.category).toBe('Overweight')
    })

    it('should correctly classify Obese BMI', () => {
      const result = calculateBMI(100, 175)
      expect(result.value).toBe(32.7)
      expect(result.category).toBe('Obese')
    })

    it('should return 0 and Unknown for invalid inputs', () => {
      expect(calculateBMI(0, 170).value).toBe(0)
      expect(calculateBMI(70, 0).value).toBe(0)
      expect(calculateBMI(-10, 170).category).toBe('Unknown')
    })
  })

  describe('calculateTDEE', () => {
    it('should calculate TDEE for male sedentary', () => {
      const tdee = calculateTDEE(80, 180, 30, 'male', 'sedentary')
      // BMR = 10*80 + 6.25*180 - 5*30 + 5 = 800 + 1125 - 150 + 5 = 1780
      // TDEE = 1780 * 1.2 = 2136
      expect(tdee).toBe(2136)
    })

    it('should calculate TDEE for female active', () => {
      const tdee = calculateTDEE(60, 165, 25, 'female', 'active')
      // BMR = 10*60 + 6.25*165 - 5*25 - 161 = 600 + 1031.25 - 125 - 161 = 1345.25
      // TDEE = 1345.25 * 1.725 = 2321
      expect(tdee).toBe(2321)
    })

    it('should return baseline 2000 for invalid inputs', () => {
      expect(calculateTDEE(0, 180, 30, 'male', 'sedentary')).toBe(2000)
    })
  })

  describe('calculateMacros', () => {
    it('should calculate macros for weight loss', () => {
      const macros = calculateMacros(2000, 'weight_loss')
      // Protein: 2000 * 0.4 / 4 = 200
      // Fat: 2000 * 0.25 / 9 = 56
      // Carbs: 2000 * 0.35 / 4 = 175
      expect(macros.protein).toBe(200)
      expect(macros.fat).toBe(56)
      expect(macros.carbs).toBe(175)
    })

    it('should calculate macros for muscle gain', () => {
      const macros = calculateMacros(3000, 'muscle_gain')
      // Protein: 3000 * 0.3 / 4 = 225
      // Fat: 3000 * 0.25 / 9 = 83
      // Carbs: 3000 * 0.45 / 4 = 338
      expect(macros.protein).toBe(225)
      expect(macros.fat).toBe(83)
      expect(macros.carbs).toBe(338)
    })

    it('should return zero macros for invalid calorie target', () => {
      const macros = calculateMacros(0, 'maintenance')
      expect(macros.protein).toBe(0)
    })
  })

  describe('calculateHealthScore', () => {
    it('should score 100 for perfect daily metrics', () => {
      const score = calculateHealthScore(10000, 2500, 8, 5, 5, 5)
      expect(score).toBe(100)
    })

    it('should calculate dynamic score based on inputs', () => {
      const score = calculateHealthScore(5000, 1250, 6, 3, 2, 4)
      // stepScore = 50, waterScore = 50, sleepScore = 75, moodScore = 60, habitScore = 50
      // score = 50*0.25 + 50*0.20 + 75*0.25 + 60*0.15 + 50*0.15 = 12.5 + 10 + 18.75 + 9 + 7.5 = 57.75 -> 58
      expect(score).toBe(58)
    })

    it('should return safe default score for NaN outputs', () => {
      expect(calculateHealthScore(undefined, undefined, undefined)).toBe(75)
    })
  })

  describe('predictGoalWeeks', () => {
    it('should estimate weight loss duration', () => {
      const weeks = predictGoalWeeks(90, 80, 500)
      // Loss needed: 10kg. Kcal: 77000. Days: 154. Weeks: 22
      expect(weeks).toBe(22)
    })

    it('should return 0 if target is already met', () => {
      expect(predictGoalWeeks(80, 80)).toBe(0)
    })

    it('should return 999 if calorie deficit is zero or negative', () => {
      expect(predictGoalWeeks(90, 80, 0)).toBe(999)
      expect(predictGoalWeeks(90, 80, -200)).toBe(999)
    })
  })
})

describe('General Input Validation', () => {
  it('should validate email format correctly', () => {
    expect(validateEmail('test@fitos.com')).toBe(true)
    expect(validateEmail('invalid-email')).toBe(false)
    expect(validateEmail('')).toBe(false)
  })

  it('should validate password strength', () => {
    expect(validatePassword('123456').isValid).toBe(true)
    expect(validatePassword('123').isValid).toBe(false)
    expect(validatePassword('').isValid).toBe(false)
  })

  it('should validate 4-digit PIN lock code', () => {
    expect(validatePinCode('1234')).toBe(true)
    expect(validatePinCode('123')).toBe(false)
    expect(validatePinCode('12345')).toBe(false)
    expect(validatePinCode('abcd')).toBe(false)
  })
})

describe('Date Utilities', () => {
  it('should format date object to YYYY-MM-DD string', () => {
    const d = new Date(2026, 5, 30) // June is 5 in JS Date month indexing
    expect(formatDate(d)).toBe('2026-06-30')
  })

  it('should calculate absolute days difference between dates', () => {
    expect(daysBetween('2026-06-01', '2026-06-11')).toBe(10)
    expect(daysBetween('2026-06-11', '2026-06-01')).toBe(10)
  })
})
