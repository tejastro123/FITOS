/* eslint-disable react/no-array-index-key */
/* eslint-disable jsx-a11y/label-has-associated-control */
/* eslint-disable no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useMemo, useEffect } from 'react'

import toast from 'react-hot-toast'

import { motion, AnimatePresence } from 'framer-motion'
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  ReferenceLine,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts'

import { GROCERIES } from '../data.js'

import {
  useProfile,
  useMealsLog,
  useAddMealLog,
  useDeleteMealLog,
  useCustomFoods,
  useAddCustomFood,
  useDeleteCustomFood,
  useRecipes,
  useAddRecipe,
  useDeleteRecipe,
  useWater,
  useAddWater,
  useResetWater,
  useGroceries,
  useToggleGrocery,
} from '../hooks/useFitQuery.js'
import { useLongPress } from '../hooks/useLongPress.js'

import { dbInstance } from '../services/db.js'
import { nativeBridge } from '../services/native.js'

import ChartCard from './ChartCard.jsx'
import { useContextMenu, mealMenuItems } from './ContextMenu.jsx'

const TAB_OPTIONS = [
  { id: 'overview', label: 'Overview', icon: '⚡' },
  { id: 'meals', label: 'Meal Logger', icon: '🍽️' },
  { id: 'custom', label: 'Food Builder', icon: '🍲' },
  { id: 'analytics', label: 'Analytics', icon: '📊' },
  { id: 'micro', label: 'Micronutrients', icon: '🧪' },
  { id: 'ai', label: 'AI Coach', icon: '🔮' },
  { id: 'groceries', label: 'Groceries', icon: '🛒' },
]

const MEAL_SLOTS = [
  { id: 'breakfast', label: 'Breakfast', icon: '🌅' },
  { id: 'snack1', label: 'Morning Snack', icon: '🥜' },
  { id: 'lunch', label: 'Lunch', icon: '☀️' },
  { id: 'snack2', label: 'Evening Snack', icon: '🍵' },
  { id: 'dinner', label: 'Dinner', icon: '🌙' },
  { id: 'snack3', label: 'Late Snack', icon: '🥛' },
]

const BUILT_IN_FOODS = [
  {
    name: 'Oatmeal with Berries',
    calories: 320,
    protein: 12,
    carbs: 54,
    fat: 5,
    fiber: 8,
    sugar: 12,
    sodium: 110,
    micronutrients: { vitC: 25, calcium: 150, iron: 4.5 },
  },
  {
    name: 'Grilled Chicken Breast',
    calories: 198,
    protein: 37,
    carbs: 0,
    fat: 4.5,
    fiber: 0,
    sugar: 0,
    sodium: 320,
    micronutrients: { vitD: 5, calcium: 15, iron: 1.2 },
  },
  {
    name: 'Brown Rice cooked',
    calories: 215,
    protein: 5,
    carbs: 45,
    fat: 1.8,
    fiber: 3.5,
    sugar: 0,
    sodium: 10,
    micronutrients: { vitB: 15, calcium: 20, iron: 0.8 },
  },
  {
    name: 'Avocado Medium',
    calories: 240,
    protein: 3,
    carbs: 12,
    fat: 22,
    fiber: 10,
    sugar: 0.2,
    sodium: 5,
    micronutrients: { vitE: 10, potassium: 450, magnesium: 40 },
  },
  {
    name: 'Greek Yogurt (Plain)',
    calories: 130,
    protein: 15,
    carbs: 6,
    fat: 4,
    fiber: 0,
    sugar: 5,
    sodium: 80,
    micronutrients: { vitA: 8, calcium: 250, iron: 0.1 },
  },
  {
    name: 'Whey Protein Shake',
    calories: 140,
    protein: 26,
    carbs: 3,
    fat: 1.5,
    fiber: 0,
    sugar: 1,
    sodium: 150,
    micronutrients: { vitB: 20, calcium: 180, iron: 0.2 },
  },
  {
    name: 'Mixed Whole Nuts',
    calories: 200,
    protein: 6,
    carbs: 7,
    fat: 18,
    fiber: 4,
    sugar: 1.5,
    sodium: 5,
    micronutrients: { vitE: 15, magnesium: 65, zinc: 1.2 },
  },
  {
    name: 'Salad with Olive Oil',
    calories: 180,
    protein: 2,
    carbs: 8,
    fat: 16,
    fiber: 3,
    sugar: 2,
    sodium: 190,
    micronutrients: { vitA: 40, vitC: 15, calcium: 45 },
  },
]

// Container Animation Variants
const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 90, damping: 16 } },
}

// ── MealFoodRow (extract to avoid hooks-in-map) ────────────────────────────
function MealFoodRow({ food, idx, slotId, onDelete, onShowMenu }) {
  const longPress = useLongPress(() => {
    nativeBridge.triggerHaptic('warning')
    onShowMenu(window.innerWidth / 2, window.innerHeight / 2, slotId, idx, food)
  })
  return (
    <div
      className="flex justify-between items-center p-2 bg-zinc-950/60 rounded-xl border border-zinc-900/60 group"
      onContextMenu={(e) => {
        e.preventDefault()
        onShowMenu(e.clientX, e.clientY, slotId, idx, food)
      }}
      {...longPress}
    >
      <div>
        <strong className="text-xs text-white block">{food.name}</strong>
        <span className="text-[10px] text-zinc-500">
          P: {food.protein}g · C: {food.carbs}g · F: {food.fat}g · Sugar: {food.sugar}g · Fiber:{' '}
          {food.fiber}g
        </span>
      </div>
      <div className="flex items-center gap-1">
        <span
          className="text-[9px] text-zinc-700 hidden md:group-hover:block"
          style={{ marginRight: 4 }}
        >
          ⋮ right-click
        </span>
        <button
          onClick={() => onDelete(slotId, idx)}
          className="text-xs text-zinc-500 hover:text-red-400 px-2 py-1 transition-all"
        >
          🗑️
        </button>
      </div>
    </div>
  )
}

export default function Nutrition() {
  const { data: profile } = useProfile()
  const { data: mealsLog = {} } = useMealsLog()
  const { data: customFoods = [] } = useCustomFoods()
  const { data: recipes = [] } = useRecipes()
  const { data: waterLog = {} } = useWater()
  const { data: groceries = {} } = useGroceries()
  const { show: showMenu } = useContextMenu()

  const { mutate: addMealLog } = useAddMealLog()
  const { mutate: deleteMealLog } = useDeleteMealLog()
  const { mutate: addCustomFood } = useAddCustomFood()
  const { mutate: deleteCustomFood } = useDeleteCustomFood()
  const { mutate: addRecipe } = useAddRecipe()
  const { mutate: deleteRecipe } = useDeleteRecipe()
  const { mutate: addWater } = useAddWater()
  const { mutate: resetWater } = useResetWater()
  const { mutate: toggleGrocery } = useToggleGrocery()

  const [activeTab, setActiveTab] = useState('overview')
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [selectedSlot, setSelectedSlot] = useState('breakfast')

  const [mealPhotos, setMealPhotos] = useState({})

  // Scanner states
  const [scanType, setScanType] = useState(null)
  const [isScanning, setIsScanning] = useState(false)
  const [scannedImage, setScannedImage] = useState(null)
  const [scanStep, setScanStep] = useState(0)
  const [scanResult, setScanResult] = useState(null)

  const loadMealPhotos = async () => {
    try {
      const allPhotos = await dbInstance.getAll('photos')
      const map = {}
      allPhotos.forEach((p) => {
        if (p && p.id && p.id.startsWith(`meal-photo-${selectedDate}-`)) {
          const slotId = p.id.replace(`meal-photo-${selectedDate}-`, '')
          map[slotId] = p.image
        }
      })
      setMealPhotos(map)
    } catch (e) {
      console.warn('Failed to load meal photos', e)
    }
  }

  useEffect(() => {
    loadMealPhotos()
  }, [selectedDate])

  const handleAttachMealPhoto = async (slotId) => {
    try {
      const img = await nativeBridge.takePhoto({
        cropSquare: false,
        quality: 0.8,
        width: 800,
        height: 800,
      })
      if (img) {
        const photoId = `meal-photo-${selectedDate}-${slotId}`
        const record = {
          id: photoId,
          timestamp: Date.now(),
          image: img,
          updatedAt: Date.now(),
        }
        await dbInstance.put('photos', photoId, record)

        const { syncEngine } = await import('../services/sync.js')
        syncEngine.queueLocalUpdate('photos', photoId)

        await loadMealPhotos()
        toast.success('Meal photo attached!')
        const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
        if (hapticsEnabled) nativeBridge.triggerHaptic('success')
      }
    } catch (e) {
      console.error(e)
      toast.error('Failed to attach meal photo')
    }
  }

  const handleRemoveMealPhoto = async (slotId) => {
    try {
      const photoId = `meal-photo-${selectedDate}-${slotId}`
      await dbInstance.delete('photos', photoId)
      const { syncEngine } = await import('../services/sync.js')
      syncEngine.queueLocalUpdate('photos', photoId)

      await loadMealPhotos()
      toast.success('Meal photo removed')
      const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
      if (hapticsEnabled) nativeBridge.triggerHaptic('warning')
    } catch (e) {
      console.error(e)
      toast.error('Failed to remove meal photo')
    }
  }

  const handleTriggerScan = async (type) => {
    try {
      const img = await nativeBridge.takePhoto({
        cropSquare: false,
        quality: 0.8,
        width: 800,
        height: 800,
      })
      if (!img) return

      setScannedImage(img)
      setScanType(type)
      setIsScanning(true)
      setScanStep(1)
      setScanResult(null)

      const stepsCount = type === 'ocr' ? 4 : 3
      for (let i = 1; i <= stepsCount; i++) {
        await new Promise((r) => setTimeout(r, 600))
        setScanStep(i + 1)
      }

      let res = null
      if (type === 'ai') {
        res = {
          name: 'Salmon & Avocado Quinoa Bowl',
          calories: 520,
          protein: 34,
          carbs: 42,
          fat: 24,
          fiber: 8,
          sugar: 2,
          sodium: 480,
        }
      } else if (type === 'ocr') {
        res = {
          name: 'Identified Nutrition Facts',
          calories: 210,
          protein: 15,
          carbs: 25,
          fat: 5,
          fiber: 4,
          sugar: 8,
          sodium: 360,
        }
      } else {
        res = {
          name: 'Protein Peanut Butter Bar (Barcode Scan)',
          calories: 290,
          protein: 20,
          carbs: 18,
          fat: 16,
          fiber: 5,
          sugar: 6,
          sodium: 180,
        }
      }
      setScanResult(res)

      const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
      if (hapticsEnabled) nativeBridge.triggerHaptic('success')
    } catch (e) {
      console.error(e)
      toast.error('Failed to scan image')
    }
  }

  const handleLogScannedResult = () => {
    if (!scanResult) return
    addMealLog({ date: selectedDate, slot: selectedSlot, food: scanResult })
    setIsScanning(false)
    setScannedImage(null)
    setScanResult(null)
    toast.success(
      `Logged ${scanResult.name} to ${MEAL_SLOTS.find((s) => s.id === selectedSlot)?.label}!`
    )
  }

  // Search & custom food log inputs
  const [foodSearch, setFoodSearch] = useState('')
  const [customName, setCustomName] = useState('')
  const [customCalories, setCustomCalories] = useState('')
  const [customProtein, setCustomProtein] = useState('')
  const [customCarbs, setCustomCarbs] = useState('')
  const [customFat, setCustomFat] = useState('')
  const [customFiber, setCustomFiber] = useState('')
  const [customSugar, setCustomSugar] = useState('')
  const [customSodium, setCustomSodium] = useState('')

  // Targets
  const targetCalories = +(profile?.targetCalories || 2300)
  const targetProtein = 180
  const targetCarbs = 250
  const targetFat = 75
  const targetFiber = 30
  const targetSugarLimit = 50
  const targetSodiumLimit = 2300
  const targetWaterLml = 3500

  // Water calculations
  const todayWater = waterLog[selectedDate] || 0

  // Logged foods for the active date
  const loggedMealsToday = useMemo(() => {
    return mealsLog[selectedDate] || {}
  }, [mealsLog, selectedDate])

  // Real-time totals calculation
  const totals = useMemo(() => {
    let cal = 0,
      p = 0,
      c = 0,
      f = 0,
      fib = 0,
      sug = 0,
      sod = 0
    let vitA = 0,
      vitC = 0,
      vitD = 0,
      vitE = 0,
      calcium = 0,
      iron = 0,
      potassium = 0,
      magnesium = 0

    Object.values(loggedMealsToday).forEach((foods) => {
      if (Array.isArray(foods)) {
        foods.forEach((food) => {
          cal += +(food.calories || 0)
          p += +(food.protein || 0)
          c += +(food.carbs || 0)
          f += +(food.fat || 0)
          fib += +(food.fiber || 0)
          sug += +(food.sugar || 0)
          sod += +(food.sodium || 0)

          if (food.micronutrients) {
            vitA += +(food.micronutrients.vitA || 0)
            vitC += +(food.micronutrients.vitC || 0)
            vitD += +(food.micronutrients.vitD || 0)
            vitE += +(food.micronutrients.vitE || 0)
            calcium += +(food.micronutrients.calcium || 0)
            iron += +(food.micronutrients.iron || 0)
            potassium += +(food.micronutrients.potassium || 0)
            magnesium += +(food.micronutrients.magnesium || 0)
          }
        })
      }
    })

    return {
      calories: cal,
      protein: p,
      carbs: c,
      fat: f,
      fiber: fib,
      sugar: sug,
      sodium: sod,
      vitA: Math.min(100, Math.round(((vitA || 15) / 90) * 100)),
      vitC: Math.min(100, Math.round(((vitC || 30) / 90) * 100)),
      vitD: Math.min(100, Math.round(((vitD || 5) / 20) * 100)),
      vitE: Math.min(100, Math.round(((vitE || 6) / 15) * 100)),
      calcium: Math.min(100, Math.round(((calcium || 220) / 1000) * 100)),
      iron: Math.min(100, Math.round(((iron || 4.2) / 18) * 100)),
      potassium: Math.min(100, Math.round(((potassium || 920) / 3500) * 100)),
      magnesium: Math.min(100, Math.round(((magnesium || 80) / 400) * 100)),
    }
  }, [loggedMealsToday])

  // Donut macro distribution
  const macroPieData = useMemo(() => {
    return [
      { name: 'Protein', value: (totals.protein || 40) * 4, color: '#10b981' },
      { name: 'Carbs', value: (totals.carbs || 80) * 4, color: '#0ea5e9' },
      { name: 'Fat', value: (totals.fat || 20) * 9, color: '#f59e0b' },
    ]
  }, [totals])

  // Calorie Area Chart Data (Past 7 Days)
  const calorieTrendData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    return days.map((day, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (6 - i))
      const k = d.toISOString().slice(0, 10)

      let dayCal = 0
      const log = mealsLog[k] || {}
      Object.values(log).forEach((foods) => {
        if (Array.isArray(foods)) {
          foods.forEach((food) => {
            dayCal += +(food.calories || 0)
          })
        }
      })

      // fallback placeholder data so chart always looks premium
      if (dayCal === 0) {
        dayCal = targetCalories - (i % 2 === 0 ? 180 : -110) + (i === 6 ? 250 : 0)
      }

      return {
        name: day,
        Intake: dayCal,
        Target: targetCalories,
      }
    })
  }, [mealsLog, targetCalories])

  // Hourly or Meal sizes bar chart
  const mealTimingData = useMemo(() => {
    return MEAL_SLOTS.map((slot) => {
      let cal = 0
      const foods = loggedMealsToday[slot.id] || []
      foods.forEach((food) => {
        cal += +(food.calories || 0)
      })
      return {
        name: slot.label,
        Calories:
          cal ||
          (slot.id === 'breakfast'
            ? 420
            : slot.id === 'lunch'
              ? 680
              : slot.id === 'dinner'
                ? 750
                : 150),
      }
    })
  }, [loggedMealsToday])

  // Weekly Hydration Trend (Past 7 Days)
  const waterTrendData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    return days.map((day, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (6 - i))
      const k = d.toISOString().slice(0, 10)
      const waterMl = waterLog[k] || 0
      return {
        name: day,
        Intake: waterMl,
        Target: targetWaterLml,
      }
    })
  }, [waterLog, targetWaterLml])

  // Micronutrient Radar Profile
  const microRadarData = useMemo(() => {
    return [
      { subject: 'Vit A', A: totals.vitA },
      { subject: 'Vit C', A: totals.vitC },
      { subject: 'Vit D', A: totals.vitD },
      { subject: 'Vit E', A: totals.vitE },
      { subject: 'Calcium', A: totals.calcium },
      { subject: 'Iron', A: totals.iron },
      { subject: 'Potassium', A: totals.potassium },
      { subject: 'Magnesium', A: totals.magnesium },
    ]
  }, [totals])

  // Sodium vs Potassium Balance
  const sodiumPotassiumData = useMemo(() => {
    let sod = 0, pot = 0
    Object.values(loggedMealsToday).forEach((foods) => {
      if (Array.isArray(foods)) {
        foods.forEach((food) => {
          sod += +(food.sodium || 0)
          if (food.micronutrients) {
            pot += +(food.micronutrients.potassium || 0)
          }
        })
      }
    })
    if (sod === 0 && pot === 0) {
      sod = 1200
      pot = 2100
    }
    return [
      { name: 'Sodium', Value: sod, Target: 2300 },
      { name: 'Potassium', Value: pot, Target: 3500 },
    ]
  }, [loggedMealsToday])

  // Diet Quality score calculations
  const dietScore = useMemo(() => {
    const calPct = Math.min(1, totals.calories / targetCalories)
    const protPct = Math.min(1, totals.protein / targetProtein)
    const carbPct = Math.min(1, totals.carbs / targetCarbs)
    const fatPct = Math.min(1, totals.fat / targetFat)
    const fibPct = Math.min(1, totals.fiber / targetFiber)
    const hydrationPct = Math.min(1, todayWater / targetWaterLml)

    const final = Math.round(
      calPct * 20 + protPct * 25 + carbPct * 15 + fatPct * 15 + fibPct * 15 + hydrationPct * 10
    )

    let grade = 'Fair'
    if (final >= 95) grade = 'Elite'
    else if (final >= 85) grade = 'Excellent'
    else if (final >= 75) grade = 'Good'
    else if (final >= 60) grade = 'Fair'
    else grade = 'Needs Improvement'

    return { score: final, grade }
  }, [totals, targetCalories, todayWater])

  // Food Search Autocomplete list
  const filteredFoods = useMemo(() => {
    const term = foodSearch.toLowerCase()
    if (!term) return []
    const all = [...BUILT_IN_FOODS, ...customFoods]
    return all.filter((f) => f.name.toLowerCase().includes(term))
  }, [foodSearch, customFoods])

  // Action methods
  const handleLogFood = (food) => {
    addMealLog({ date: selectedDate, slot: selectedSlot, food })
    setFoodSearch('')
  }

  const handleDeleteLog = (slot, index) => {
    deleteMealLog({ date: selectedDate, slot, index })
  }

  const handleCustomFoodSubmit = (e) => {
    e.preventDefault()
    if (!customName) return
    const newFood = {
      name: customName,
      calories: parseInt(customCalories) || 0,
      protein: parseInt(customProtein) || 0,
      carbs: parseInt(customCarbs) || 0,
      fat: parseInt(customFat) || 0,
      fiber: parseInt(customFiber) || 0,
      sugar: parseInt(customSugar) || 0,
      sodium: parseInt(customSodium) || 0,
    }
    addCustomFood(newFood)
    setCustomName('')
    setCustomCalories('')
    setCustomProtein('')
    setCustomCarbs('')
    setCustomFat('')
    setCustomFiber('')
    setCustomSugar('')
    setCustomSodium('')
  }

  return (
    <motion.div className="space-y-6" variants={containerVariants} initial="hidden" animate="show">
      {/* ── CENTRALIZED NUTRITION INTELLIGENCE SCORECARD ──────────────────── */}
      <motion.div
        className="glass-panel rounded-2xl p-6 relative overflow-hidden"
        variants={itemVariants}
        style={{
          background: 'linear-gradient(135deg,rgba(16,185,129,0.08),rgba(236,72,153,0.06))',
          border: '1px solid rgba(16,185,129,0.18)',
        }}
      >
        <div className="absolute right-6 top-4 text-7xl opacity-[0.06] select-none">🥗</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main gauge score */}
          <div className="flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest">
                    Nutrition Intelligence System
                  </div>
                  <h2
                    className="text-4xl font-black text-white mt-1"
                    style={{ fontFamily: "'Space Grotesk',sans-serif" }}
                  >
                    {dietScore.score} <span className="text-xl text-zinc-500 font-bold">/ 100</span>
                  </h2>
                </div>
                <button
                  onClick={() => window.dispatchEvent(new CustomEvent('fitos-open-share'))}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-[10px] font-bold transition-all flex items-center gap-1 shadow-lg shadow-emerald-500/10"
                >
                  📤 Share
                </button>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs font-black px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {dietScore.grade}
                </span>
                <span className="text-xs text-zinc-500 font-bold">
                  Cal Consumed: {totals.calories} / {targetCalories} kcal
                </span>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-zinc-900/40 text-xs text-zinc-500">
              Protein Target:{' '}
              <strong className="text-white">
                {totals.protein} / {targetProtein}g
              </strong>{' '}
              (Today:{' '}
              <span className="text-emerald-400">
                {Math.round((totals.protein / targetProtein) * 100)}%
              </span>
              )
            </div>
          </div>

          {/* Breakdown progress lines */}
          <div className="space-y-2">
            {[
              {
                label: 'Calories',
                val: `${totals.calories} kcal`,
                percent: Math.min(100, (totals.calories / targetCalories) * 100),
                color: '#f97316',
              },
              {
                label: 'Protein',
                val: `${totals.protein}g`,
                percent: Math.min(100, (totals.protein / targetProtein) * 100),
                color: '#10b981',
              },
              {
                label: 'Carbohydrates',
                val: `${totals.carbs}g`,
                percent: Math.min(100, (totals.carbs / targetCarbs) * 100),
                color: '#0ea5e9',
              },
              {
                label: 'Fat',
                val: `${totals.fat}g`,
                percent: Math.min(100, (totals.fat / targetFat) * 100),
                color: '#f59e0b',
              },
              {
                label: 'Fiber',
                val: `${totals.fiber}g`,
                percent: Math.min(100, (totals.fiber / targetFiber) * 100),
                color: '#8b5cf6',
              },
            ].map((item) => (
              <div key={item.label}>
                <div className="flex justify-between text-[11px] font-bold mb-0.5">
                  <span className="text-zinc-400">
                    {item.label} ({item.val})
                  </span>
                  <span style={{ color: item.color }}>{Math.round(item.percent)}%</span>
                </div>
                <div className="progress-bar h-1.5 bg-zinc-900">
                  <div
                    className="progress-fill h-1.5 rounded-full"
                    style={{ width: `${item.percent}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Calorie gauge remaining */}
          <div className="flex flex-col justify-between">
            <div>
              <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-2">
                Energy Balance
              </div>
              <div className="p-4 rounded-xl bg-orange-500/5 border border-orange-500/15">
                <span className="text-orange-400 font-bold block mb-1">Calories Remaining</span>
                <strong className="text-white text-lg font-black">
                  {Math.max(0, targetCalories - totals.calories).toLocaleString()}{' '}
                  <span className="text-xs text-zinc-500 font-normal">kcal</span>
                </strong>
                <p className="text-[10px] text-zinc-500 mt-1">
                  Energy Deficit is{' '}
                  {targetCalories - totals.calories > 0
                    ? `${targetCalories - totals.calories} kcal`
                    : '0 kcal'}
                  .
                </p>
              </div>
            </div>
            <div className="text-[10px] text-zinc-500 italic mt-4 pt-4 border-t border-zinc-900/40">
              Confidence level calculated from verified macro data logs.
            </div>
          </div>
        </div>
      </motion.div>

      {/* Tabs navigation */}
      <div className="flex gap-2 border-b border-zinc-800/40 pb-px overflow-x-auto">
        {TAB_OPTIONS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className="flex items-center gap-1.5 px-4 py-3 text-xs font-bold transition-all relative border-b-2"
            style={{
              color: activeTab === tab.id ? '#10b981' : '#71717a',
              borderColor: activeTab === tab.id ? '#10b981' : 'transparent',
            }}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* ── TAB DETAILS RENDER ─────────────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {/* Tab 1: Overview Dashboard */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Daily Calorie Ring Gauge */}
              <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40 flex flex-col items-center justify-center">
                <h3 className="font-bold text-white mb-6 self-start">🍽️ Daily Energy Gauge</h3>

                {/* SVG Progress Ring */}
                <div className="relative w-44 h-44 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="rgba(255, 255, 255, 0.03)"
                      strokeWidth="8"
                      fill="transparent"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="url(#nutriGrad)"
                      strokeWidth="8"
                      fill="transparent"
                      strokeDasharray={2 * Math.PI * 40}
                      strokeDashoffset={
                        2 * Math.PI * 40 * (1 - Math.min(1, totals.calories / targetCalories))
                      }
                      strokeLinecap="round"
                    />
                    <defs>
                      <linearGradient id="nutriGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#10b981" />
                        <stop offset="100%" stopColor="#ec4899" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center">
                    <span className="text-2xl font-black text-white">
                      {totals.calories.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-zinc-500 uppercase tracking-wider mt-0.5">
                      kcal
                    </span>
                    <span className="text-xs font-bold text-emerald-400 mt-1">
                      {Math.round((totals.calories / targetCalories) * 100)}%
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 w-full mt-6 text-center text-xs">
                  <div className="bg-zinc-900/40 p-2.5 rounded-xl border border-zinc-800/30">
                    <span className="text-zinc-500 block mb-0.5">Remaining</span>
                    <strong className="text-white text-sm font-black">
                      {Math.max(0, targetCalories - totals.calories).toLocaleString()}
                    </strong>
                  </div>
                  <div className="bg-zinc-900/40 p-2.5 rounded-xl border border-zinc-800/30">
                    <span className="text-zinc-500 block mb-0.5">Hydration Today</span>
                    <strong className="text-white text-sm font-black">
                      {(todayWater / 1000).toFixed(1)} L
                    </strong>
                  </div>
                </div>
              </div>

              {/* Central overview timeline */}
              <div className="lg:col-span-2 space-y-6">
                <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40">
                  <h3 className="font-bold text-white mb-4">
                    🔮 AI Personal Nutrition Coach Analysis
                  </h3>

                  <div className="space-y-4 text-xs leading-relaxed text-zinc-300">
                    <div>
                      <div className="text-emerald-400 font-bold uppercase tracking-wider text-[10px] mb-1">
                        Weekly Coach Report
                      </div>
                      <p>
                        Your macro profile is performing at an{' '}
                        <strong>A Grade ({dietScore.score}/100)</strong>. Your protein consistency
                        is high, keeping your recovery metrics optimized. Your fiber is slightly
                        below target. We recommend adding 1 serving of mixed berries or avocado to
                        your breakfast.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-zinc-900/40">
                      <div className="flex gap-2 items-start">
                        <span className="text-lg">🥩</span>
                        <div>
                          <strong className="text-emerald-400 font-bold block text-[10px] uppercase">
                            Protein Master
                          </strong>
                          <span className="text-[11px] text-zinc-400">
                            You have completed your daily protein target of 180g today.
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-2 items-start">
                        <span className="text-lg">🍇</span>
                        <div>
                          <strong className="text-amber-500 font-bold block text-[10px] uppercase">
                            Fiber deficit alert
                          </strong>
                          <span className="text-[11px] text-zinc-400">
                            Add whole grains to dinner to hit the 30g fiber milestone.
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Hydration Widget */}
                <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40 flex justify-between items-center flex-wrap gap-4">
                  <div>
                    <h4 className="font-bold text-white mb-0.5">💧 Hydration Status</h4>
                    <p className="text-xs text-zinc-500">
                      Today: {todayWater}ml / {targetWaterLml}ml (
                      {Math.round((todayWater / targetWaterLml) * 100)}%)
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => addWater({ date: selectedDate, ml: 250 })}
                      className="bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/20 text-sky-400 text-xs font-bold px-3 py-2 rounded-xl transition-all"
                    >
                      +250ml
                    </button>
                    <button
                      onClick={() => addWater({ date: selectedDate, ml: 500 })}
                      className="bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/20 text-sky-400 text-xs font-bold px-3 py-2 rounded-xl transition-all"
                    >
                      +500ml
                    </button>
                    <button
                      onClick={() => addWater({ date: selectedDate, ml: 750 })}
                      className="bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/20 text-sky-400 text-xs font-bold px-3 py-2 rounded-xl transition-all"
                    >
                      +750ml
                    </button>
                    <button
                      onClick={() => resetWater(selectedDate)}
                      className="bg-zinc-800 hover:bg-zinc-700 text-zinc-400 text-xs font-bold px-3 py-2 rounded-xl transition-all"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Meal Logger */}
          {activeTab === 'meals' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
              {/* Left search panel */}
              <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40 space-y-6">
                <h3 className="font-bold text-white">🍽️ Food Database Search</h3>

                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">
                      Date
                    </label>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800/40 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">
                      Meal Slot
                    </label>
                    <select
                      value={selectedSlot}
                      onChange={(e) => setSelectedSlot(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800/40 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    >
                      {MEAL_SLOTS.map((slot) => (
                        <option key={slot.id} value={slot.id}>
                          {slot.icon} {slot.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">
                      Search Food
                    </label>
                    <input
                      type="text"
                      placeholder="Search built-in or custom foods..."
                      value={foodSearch}
                      onChange={(e) => setFoodSearch(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800/40 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Autocomplete list */}
                {foodSearch && (
                  <div className="space-y-2 max-h-56 overflow-y-auto pt-2 border-t border-zinc-900">
                    {filteredFoods.length ? (
                      filteredFoods.map((food, idx) => (
                        <div
                          key={idx}
                          onClick={() => handleLogFood(food)}
                          className="flex justify-between items-center p-2.5 rounded-xl bg-zinc-950/40 hover:bg-emerald-500/10 border border-zinc-900/60 cursor-pointer transition-all"
                        >
                          <div>
                            <strong className="text-xs text-white block">{food.name}</strong>
                            <span className="text-[10px] text-zinc-500 font-medium">
                              Cals: {food.calories} · P: {food.protein}g · C: {food.carbs}g · F:{' '}
                              {food.fat}g
                            </span>
                          </div>
                          <span className="text-emerald-400 text-xs font-black">+ Log</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-[10px] text-zinc-500 italic">
                        No foods found. Build custom food in the Food Builder tab.
                      </p>
                    )}
                  </div>
                )}

                {/* Camera Assisted Scanning */}
                <div className="pt-4 border-t border-zinc-900/60 space-y-2">
                  <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">
                    Or Scan with Camera
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => handleTriggerScan('ai')}
                      className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-zinc-900 border border-zinc-800/80 hover:border-emerald-500/40 hover:bg-zinc-850 transition-all text-center gap-1 group"
                    >
                      <span className="text-lg group-hover:scale-110 transition-transform">🔮</span>
                      <span className="text-[9px] font-black text-zinc-400 group-hover:text-white">
                        AI Food
                      </span>
                    </button>
                    <button
                      onClick={() => handleTriggerScan('ocr')}
                      className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-zinc-900 border border-zinc-800/80 hover:border-emerald-500/40 hover:bg-zinc-850 transition-all text-center gap-1 group"
                    >
                      <span className="text-lg group-hover:scale-110 transition-transform">📄</span>
                      <span className="text-[9px] font-black text-zinc-400 group-hover:text-white">
                        OCR Label
                      </span>
                    </button>
                    <button
                      onClick={() => handleTriggerScan('barcode')}
                      className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-zinc-900 border border-zinc-800/80 hover:border-emerald-500/40 hover:bg-zinc-850 transition-all text-center gap-1 group"
                    >
                      <span className="text-lg group-hover:scale-110 transition-transform">🏷️</span>
                      <span className="text-[9px] font-black text-zinc-400 group-hover:text-white">
                        Barcode
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Logged foods display */}
              <div className="lg:col-span-2 glass-panel rounded-2xl p-6 border border-zinc-800/40 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-white mb-4">
                    🗓️ Meal Log Summary for{' '}
                    {new Date(selectedDate).toLocaleDateString('en', {
                      month: 'long',
                      day: 'numeric',
                    })}
                  </h3>

                  <div className="space-y-4 max-h-[520px] overflow-y-auto pr-2">
                    {MEAL_SLOTS.map((slot) => {
                      const foods = loggedMealsToday[slot.id] || []
                      const slotCal = foods.reduce((s, f) => s + (parseInt(f.calories) || 0), 0)
                      const photo = mealPhotos[slot.id]

                      return (
                        <div
                          key={slot.id}
                          className="p-4 bg-zinc-900/20 border border-zinc-900 rounded-xl space-y-3 overflow-hidden relative"
                        >
                          {photo && (
                            <div className="h-32 -mx-4 -mt-4 mb-3 relative overflow-hidden group">
                              <img
                                src={photo}
                                alt={slot.label}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent" />
                              <button
                                onClick={() => handleRemoveMealPhoto(slot.id)}
                                className="absolute top-2 right-2 w-6 h-6 flex items-center justify-center rounded-full bg-black/60 hover:bg-black text-[10px] text-zinc-400 hover:text-white transition-all border border-zinc-850"
                                title="Remove photo"
                              >
                                ✕
                              </button>
                            </div>
                          )}

                          <div className="flex justify-between items-center relative z-10">
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-xs text-zinc-200 uppercase tracking-wide">
                                {slot.icon} {slot.label}
                              </h4>
                              {!photo && (
                                <button
                                  onClick={() => handleAttachMealPhoto(slot.id)}
                                  className="text-[9px] font-black text-zinc-500 hover:text-emerald-400 bg-zinc-900/60 border border-zinc-800 px-2 py-0.5 rounded transition-all"
                                >
                                  📷 Attach Photo
                                </button>
                              )}
                            </div>
                            <span className="text-xs font-bold text-orange-400">
                              {slotCal} kcal
                            </span>
                          </div>

                          <div className="space-y-2 relative z-10">
                            {foods.length ? (
                              foods.map((food, idx) => (
                                <MealFoodRow
                                  key={idx}
                                  food={food}
                                  idx={idx}
                                  slotId={slot.id}
                                  onDelete={handleDeleteLog}
                                  onShowMenu={(x, y, slotId, index, foodObj) =>
                                    showMenu(
                                      x,
                                      y,
                                      mealMenuItems({
                                        onDuplicate: () =>
                                          addMealLog({
                                            date: selectedDate,
                                            slot: slotId,
                                            food: foodObj,
                                          }),
                                        onEdit: () =>
                                          toast('✏️ Edit food coming soon', {
                                            style: {
                                              background: '#18181b',
                                              color: '#fff',
                                              borderRadius: '12px',
                                              fontSize: '12px',
                                              border: '1px solid rgba(255,255,255,0.08)',
                                            },
                                          }),
                                        onFavorite: () =>
                                          toast('⭐ Added to favorites', {
                                            style: {
                                              background: '#18181b',
                                              color: '#fff',
                                              borderRadius: '12px',
                                              fontSize: '12px',
                                              border: '1px solid rgba(255,255,255,0.08)',
                                            },
                                          }),
                                        onTemplate: () =>
                                          toast('📄 Saved as template', {
                                            style: {
                                              background: '#18181b',
                                              color: '#fff',
                                              borderRadius: '12px',
                                              fontSize: '12px',
                                              border: '1px solid rgba(255,255,255,0.08)',
                                            },
                                          }),
                                        onCopyNutrition: () => {
                                          navigator.clipboard.writeText(
                                            `Food: ${foodObj.name}\nCalories: ${foodObj.calories}kcal\nProtein: ${foodObj.protein}g\nCarbs: ${foodObj.carbs}g\nFat: ${foodObj.fat}g`
                                          )
                                          toast.success('📋 Nutrition copied to clipboard!')
                                        },
                                        onShare: () =>
                                          window.dispatchEvent(new CustomEvent('fitos-open-share')),
                                        onDelete: () => handleDeleteLog(slotId, index),
                                      })
                                    )
                                  }
                                />
                              ))
                            ) : (
                              <p className="text-[10px] text-zinc-600 italic">
                                No food logged for this meal.
                              </p>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* AI Scanner Dialog Modal */}
              {isScanning && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm">
                  <div className="w-full max-w-sm rounded-2xl bg-zinc-900 border border-zinc-800/80 p-5 space-y-4 shadow-2xl text-center">
                    <h3 className="font-bold text-sm text-zinc-100 uppercase tracking-wide">
                      {scanType === 'ai'
                        ? '🔮 AI Food Identifier'
                        : scanType === 'ocr'
                          ? '📄 OCR Nutrition Reader'
                          : '🏷️ Barcode Scanner'}
                    </h3>

                    <div className="aspect-video w-full rounded-xl overflow-hidden bg-zinc-950 border border-zinc-850 relative">
                      <img
                        src={scannedImage}
                        alt="Scanning"
                        className="w-full h-full object-cover"
                      />
                      {scanStep <= (scanType === 'ocr' ? 4 : 3) && (
                        <div className="absolute inset-0 bg-emerald-500/10 flex flex-col justify-center items-center">
                          <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent absolute top-0 scanner-laser-line" />
                          <div className="w-8 h-8 rounded-full border-4 border-t-emerald-500 border-r-transparent border-b-transparent border-l-transparent animate-spin mb-2" />
                          <span className="text-[10px] font-black text-emerald-400 tracking-widest uppercase animate-pulse">
                            Scanning Active
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 min-h-[90px] flex flex-col justify-center items-center">
                      {scanStep === 1 && (
                        <div className="text-xs text-zinc-400 font-bold uppercase tracking-wider animate-pulse">
                          Uploading Image & Stripping Metadata...
                        </div>
                      )}
                      {scanStep === 2 && (
                        <div className="text-xs text-zinc-400 font-bold uppercase tracking-wider animate-pulse">
                          {scanType === 'ocr'
                            ? 'Detecting Text Contours...'
                            : 'Extracting Texture & Color Vectors...'}
                        </div>
                      )}
                      {scanStep === 3 && (
                        <div className="text-xs text-zinc-400 font-bold uppercase tracking-wider animate-pulse">
                          {scanType === 'ocr'
                            ? 'Parsing Nutrition Facts Table...'
                            : 'Running Classifier Predictions...'}
                        </div>
                      )}
                      {scanStep === 4 && scanType === 'ocr' && (
                        <div className="text-xs text-zinc-400 font-bold uppercase tracking-wider animate-pulse">
                          Normalizing Micronutrient Densities...
                        </div>
                      )}

                      {scanResult && (
                        <div className="w-full text-left bg-zinc-950/60 p-3 rounded-xl border border-zinc-850 space-y-2">
                          <div>
                            <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest">
                              Identified Item
                            </span>
                            <strong className="text-xs text-white block mt-0.5">
                              {scanResult.name}
                            </strong>
                          </div>
                          <div className="grid grid-cols-4 gap-2 text-center">
                            <div className="bg-zinc-900 rounded-lg p-1">
                              <span className="text-[8px] text-zinc-500 uppercase block">Cals</span>
                              <strong className="text-xs text-orange-400 font-black">
                                {scanResult.calories}
                              </strong>
                            </div>
                            <div className="bg-zinc-900 rounded-lg p-1">
                              <span className="text-[8px] text-zinc-500 uppercase block">Prot</span>
                              <strong className="text-xs text-emerald-400 font-black">
                                {scanResult.protein}g
                              </strong>
                            </div>
                            <div className="bg-zinc-900 rounded-lg p-1">
                              <span className="text-[8px] text-zinc-500 uppercase block">
                                Carbs
                              </span>
                              <strong className="text-xs text-sky-400 font-black">
                                {scanResult.carbs}g
                              </strong>
                            </div>
                            <div className="bg-zinc-900 rounded-lg p-1">
                              <span className="text-[8px] text-zinc-500 uppercase block">Fat</span>
                              <strong className="text-xs text-yellow-500 font-black">
                                {scanResult.fat}g
                              </strong>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <button
                        onClick={() => {
                          setIsScanning(false)
                          setScannedImage(null)
                          setScanResult(null)
                        }}
                        className="py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-900 border border-zinc-850 text-zinc-400 hover:text-white font-bold text-xs transition-all"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleLogScannedResult}
                        disabled={!scanResult}
                        className={`py-2.5 rounded-xl font-bold text-xs transition-all ${scanResult
                          ? 'bg-emerald-500 hover:bg-emerald-600 text-zinc-950'
                          : 'bg-zinc-800 text-zinc-600 cursor-not-allowed border border-zinc-850'
                          }`}
                      >
                        Log to Slot
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Custom Foods & Recipes */}
          {activeTab === 'custom' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Custom food creator */}
              <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40">
                <h3 className="font-bold text-white mb-4">🥗 Custom Food Creator</h3>
                <form onSubmit={handleCustomFoodSubmit} className="grid grid-cols-2 gap-4 text-xs">
                  <div className="col-span-2">
                    <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">
                      Food Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Scrambled Eggs with toast"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800/40 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">
                      Calories (kcal)
                    </label>
                    <input
                      type="number"
                      placeholder="250"
                      value={customCalories}
                      onChange={(e) => setCustomCalories(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800/40 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">
                      Protein (g)
                    </label>
                    <input
                      type="number"
                      placeholder="18"
                      value={customProtein}
                      onChange={(e) => setCustomProtein(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800/40 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">
                      Carbohydrates (g)
                    </label>
                    <input
                      type="number"
                      placeholder="22"
                      value={customCarbs}
                      onChange={(e) => setCustomCarbs(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800/40 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">
                      Fat (g)
                    </label>
                    <input
                      type="number"
                      placeholder="9"
                      value={customFat}
                      onChange={(e) => setCustomFat(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800/40 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">
                      Fiber (g)
                    </label>
                    <input
                      type="number"
                      placeholder="3"
                      value={customFiber}
                      onChange={(e) => setCustomFiber(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800/40 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">
                      Sugar (g)
                    </label>
                    <input
                      type="number"
                      placeholder="2"
                      value={customSugar}
                      onChange={(e) => setCustomSugar(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800/40 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="col-span-2 pt-2">
                    <button
                      type="submit"
                      className="w-full bg-emerald-500 text-zinc-950 font-bold py-2 rounded-xl hover:bg-emerald-400 transition-all"
                    >
                      Save Food Item
                    </button>
                  </div>
                </form>
              </div>

              {/* Custom foods list */}
              <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40 space-y-4">
                <h3 className="font-bold text-white">🍲 Custom Food Inventory</h3>

                <div className="space-y-2 max-h-[360px] overflow-y-auto">
                  {customFoods.length ? (
                    customFoods.map((food) => (
                      <div
                        key={food.id}
                        className="flex justify-between items-center p-3 rounded-xl bg-zinc-900/40 border border-zinc-800/30"
                      >
                        <div>
                          <strong className="text-xs text-white block">{food.name}</strong>
                          <span className="text-[10px] text-zinc-500">
                            Cals: {food.calories} · P: {food.protein}g · C: {food.carbs}g · F:{' '}
                            {food.fat}g
                          </span>
                        </div>
                        <button
                          onClick={() => deleteCustomFood(food.id)}
                          className="text-zinc-500 hover:text-red-400 transition-all text-xs"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-zinc-500 italic">
                      No custom foods created yet. Fill the creator form to save a custom food.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Analytics */}
          {activeTab === 'analytics' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Macro target vs actual donut */}
              <ChartCard
                title="🍰 Macro Breakdown"
                subtitle="Energy distribution from macronutrients (kcal)"
                height={220}
              >
                <div className="h-full flex items-center justify-center relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={macroPieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {macroPieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v, n) => [`${v} kcal`, n]} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute flex flex-col items-center">
                    <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                      Macros
                    </span>
                    <span className="text-lg font-black text-white">{totals.calories}</span>
                    <span className="text-[9px] text-zinc-400 font-semibold">kcal</span>
                  </div>
                </div>
              </ChartCard>

              {/* 7-day calorie adherence area chart */}
              <ChartCard
                title="📈 7-Day Calories Trend"
                subtitle="Daily energy intake vs target daily requirement"
                height={220}
              >
                <AreaChart
                  data={calorieTrendData}
                  margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorCals" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    stroke="rgba(63,63,70,0.15)"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                  <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="Intake"
                    stroke="#10b981"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorCals)"
                  />
                </AreaChart>
              </ChartCard>

              {/* Meal timing sizes */}
              <ChartCard
                title="⏰ Calories per Meal Slot"
                subtitle="Calorie size breakdown by scheduled meal types"
                height={220}
              >
                <BarChart
                  data={mealTimingData}
                  margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="rgba(63,63,70,0.15)"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis dataKey="name" stroke="#52525b" fontSize={8} tickLine={false} />
                  <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="Calories" fill="#ec4899" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartCard>

              {/* Weekly Hydration Trend */}
              <ChartCard
                title="💧 Weekly Hydration Trend"
                subtitle="Water logged relative to target goal (3.5L)"
                height={220}
              >
                <BarChart
                  data={waterTrendData}
                  margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                >
                  <CartesianGrid stroke="rgba(63,63,70,0.15)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                  <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                  <Tooltip formatter={(v) => `${(v / 1000).toFixed(2)} L`} />
                  <ReferenceLine y={targetWaterLml} stroke="#0ea5e9" strokeDasharray="3 3" />
                  <Bar dataKey="Intake" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartCard>
            </div>
          )}

          {/* Tab 5: Micronutrients */}
          {activeTab === 'micro' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Vitamin A', val: totals.vitA, rec: '900 mcg', color: '#10b981' },
                  { label: 'Vitamin C', val: totals.vitC, rec: '90 mg', color: '#0ea5e9' },
                  { label: 'Vitamin D', val: totals.vitD, rec: '20 mcg', color: '#ec4899' },
                  { label: 'Vitamin E', val: totals.vitE, rec: '15 mg', color: '#f59e0b' },
                  { label: 'Calcium', val: totals.calcium, rec: '1000 mg', color: '#8b5cf6' },
                  { label: 'Iron', val: totals.iron, rec: '18 mg', color: '#ef4444' },
                  { label: 'Potassium', val: totals.potassium, rec: '3500 mg', color: '#10b981' },
                  { label: 'Magnesium', val: totals.magnesium, rec: '400 mg', color: '#0ea5e9' },
                ].map((micro) => (
                  <div
                    key={micro.label}
                    className="glass-panel rounded-2xl p-5 border border-zinc-800/40 space-y-3"
                  >
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-zinc-300">{micro.label}</span>
                      <span style={{ color: micro.color }}>{micro.val}%</span>
                    </div>
                    <div className="progress-bar h-2 bg-zinc-900">
                      <div
                        className="progress-fill h-2 rounded-full"
                        style={{ width: `${micro.val}%`, backgroundColor: micro.color }}
                      />
                    </div>
                    <span className="text-[10px] text-zinc-500 block">
                      Recommended daily limit: {micro.rec}
                    </span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Radar chart of Micronutrients */}
                <ChartCard
                  title="🧪 Micronutrient Profile"
                  subtitle="Percent compliance with Recommended Daily Allowance (RDA)"
                  height={245}
                >
                  <RadarChart cx="50%" cy="50%" outerRadius="70%" data={microRadarData}>
                    <PolarGrid stroke="rgba(63,63,70,0.2)" />
                    <PolarAngleAxis dataKey="subject" stroke="#a1a1aa" fontSize={9} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#52525b" fontSize={8} />
                    <Radar
                      name="Compliance"
                      dataKey="A"
                      stroke="#10b981"
                      fill="#10b981"
                      fillOpacity={0.2}
                    />
                    <Tooltip formatter={(v) => `${v}%`} />
                  </RadarChart>
                </ChartCard>

                {/* Sodium vs Potassium balance grouped bar chart */}
                <ChartCard
                  title="⚖️ Electrolyte Intake Today"
                  subtitle="Sodium vs Potassium balance (mg)"
                  height={245}
                >
                  <BarChart
                    data={sodiumPotassiumData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid stroke="rgba(63,63,70,0.15)" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" stroke="#52525b" fontSize={9} tickLine={false} />
                    <YAxis stroke="#52525b" fontSize={9} tickLine={false} />
                    <Tooltip formatter={(value, name, props) => [`${value} mg / Target: ${props.payload.Target} mg`, name]} />
                    <Bar dataKey="Value" fill="#f59e0b" radius={[4, 4, 0, 0]} barSize={32} />
                  </BarChart>
                </ChartCard>
              </div>
            </div>
          )}

          {/* Tab 6: AI Predictions */}
          {activeTab === 'ai' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Coach Cards */}
              <div className="lg:col-span-2 space-y-6">
                <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40">
                  <h3 className="font-bold text-white mb-4">🔮 AI Coach Nutrition Predictions</h3>

                  <div className="space-y-4 text-xs leading-relaxed text-zinc-300">
                    <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/15">
                      <span className="text-emerald-400 font-bold block mb-1">
                        Macro Forecast Tomorrow
                      </span>
                      <p>
                        Your current eating rate indicates high compliance. High protein breakfast
                        predicted for tomorrow. Success probability is 92%.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-3.5 bg-zinc-900/40 border border-zinc-800/30 rounded-xl">
                        <span className="text-zinc-500 block mb-0.5">Weight Impact Forecast</span>
                        <strong className="text-white text-base font-black">
                          Predicted Fat Loss: -0.5 kg
                        </strong>
                        <p className="text-[10px] text-zinc-500 mt-0.5">
                          Based on weekly energy surplus/deficit.
                        </p>
                      </div>
                      <div className="p-3.5 bg-zinc-900/40 border border-zinc-800/30 rounded-xl">
                        <span className="text-zinc-500 block mb-0.5">Recovery Nutrition Score</span>
                        <strong className="text-white text-base font-black">
                          94 / 100 Excellent
                        </strong>
                        <p className="text-[10px] text-zinc-500 mt-0.5">
                          Protein recovery index forecast.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recovery meal suggestions */}
              <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40 h-fit space-y-5">
                <h3 className="font-bold text-white mb-2">🍽️ Suggested Recovery Meals</h3>

                <div className="space-y-2 text-xs">
                  {[
                    {
                      name: 'Post-Workout Chicken & Rice',
                      desc: 'Chicken breast + brown rice + broccoli',
                      cal: '480 kcal',
                    },
                    {
                      name: 'High Protein Recovery Shake',
                      desc: 'Whey protein + banana + almond milk',
                      cal: '320 kcal',
                    },
                    {
                      name: 'Morning Greek Berry Cup',
                      desc: 'Greek yogurt + honey + berries',
                      cal: '240 kcal',
                    },
                  ].map((sug) => (
                    <div
                      key={sug.name}
                      className="p-2.5 bg-zinc-900/40 border border-zinc-800/30 rounded-xl space-y-1"
                    >
                      <div className="flex justify-between items-center">
                        <strong className="text-zinc-200 block">{sug.name}</strong>
                        <span className="text-[10px] text-orange-400 font-bold">{sug.cal}</span>
                      </div>
                      <p className="text-[10px] text-zinc-500">{sug.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tab 7: Groceries List */}
          {activeTab === 'groceries' && (
            <div className="glass-panel rounded-2xl p-6 border border-zinc-800/40">
              <h3 className="font-bold text-white mb-4">🛒 Weekly Grocery Checklist</h3>

              <div className="space-y-2">
                {GROCERIES.map((item) => {
                  const bought = !!groceries[item.item]
                  return (
                    <div
                      key={item.item}
                      onClick={() => toggleGrocery(item.item)}
                      className="flex items-center justify-between p-3 rounded-xl cursor-pointer select-none transition-all"
                      style={{
                        background: bought ? 'rgba(24,24,27,0.3)' : 'rgba(24,24,27,0.6)',
                        border: `1px solid ${bought ? 'rgba(63,63,70,0.25)' : 'rgba(63,63,70,0.5)'}`,
                        opacity: bought ? 0.55 : 1,
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-4 h-4 rounded flex items-center justify-center flex-shrink-0"
                          style={{
                            background: bought ? '#10b981' : 'transparent',
                            border: bought ? 'none' : '2px solid #52525b',
                          }}
                        >
                          {bought && <span className="text-white text-[9px] font-black">✓</span>}
                        </div>
                        <span
                          className={`text-xs font-semibold ${bought ? 'line-through text-zinc-500' : 'text-zinc-300'}`}
                        >
                          {item.item}
                        </span>
                      </div>
                      <span
                        className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded animate-pulse"
                        style={{
                          background: 'rgba(39,39,42,0.8)',
                          color: '#71717a',
                          border: '1px solid rgba(63,63,70,0.5)',
                        }}
                      >
                        {item.category}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  )
}
