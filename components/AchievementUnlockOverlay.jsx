import { useState, useEffect, useMemo } from 'react'

import { motion, AnimatePresence } from 'framer-motion'

import { ACHIEVEMENTS, HABITS } from '../data.js'

import {
  useProfile,
  useHabits,
  useWater,
  useSleep,
  useJournal,
  useWeights,
} from '../hooks/useFitQuery.js'

import { launchConfetti } from '../services/confetti.js'
import { nativeBridge } from '../services/native.js'

export default function AchievementUnlockOverlay() {
  const { data: profile } = useProfile()
  const { data: habits = {} } = useHabits()
  const { data: water = {} } = useWater()
  const { data: sleepLogs = [] } = useSleep()
  const { data: journalLogs = [] } = useJournal()
  const { data: weights = {} } = useWeights()

  const [activeUnlock, setActiveUnlock] = useState(null)

  // Duplicate checks from Achievements.jsx to maintain consistency
  const isUnlocked = useMemo(
    () => (key) => {
      switch (key) {
        case 'first_day':
          return Object.keys(habits).length > 0 || sleepLogs.length > 0 || journalLogs.length > 0
        case 'streak_3': {
          let max = 0,
            run = 0
          for (let i = 0; i < 30; i++) {
            const d = new Date()
            d.setDate(d.getDate() - i)
            const dk = d.toISOString().slice(0, 10)
            let done = 0
            HABITS.forEach((_, hi) => {
              if (habits[`${dk}-h${hi}`]) done++
            })
            if (done / HABITS.length >= 0.8) {
              run++
              if (run > max) max = run
            } else {
              run = 0
            }
          }
          return max >= 3
        }
        case 'weight_5': {
          const start = +(profile?.startWeight || 100)
          const vals = Object.values(weights).filter(Boolean)
          const current = +(vals[vals.length - 1] || start)
          return start - current >= 5
        }
        case 'water_king':
          return Object.values(water).some((ml) => ml >= 4000)
        case 'sleep_perfect':
          return sleepLogs.some((e) => e.quality === 5 && e.duration >= 7.5)
        case 'reflection_7':
          return journalLogs.length >= 7
        default:
          return false
      }
    },
    [habits, sleepLogs, journalLogs, weights, profile]
  )

  useEffect(() => {
    // Wait for all data to load
    if (!profile) return

    const prevShownStr = localStorage.getItem('fitos_unlocked_achievements_shown')
    const prevShown = prevShownStr ? JSON.parse(prevShownStr) : []

    const currentUnlocked = []
    ACHIEVEMENTS.forEach((a) => {
      if (isUnlocked(a.id)) {
        currentUnlocked.push(a.id)
      }
    })

    // Find any new unlocks not in prevShown
    const newUnlockId = currentUnlocked.find((id) => !prevShown.includes(id))

    if (newUnlockId) {
      const achObj = ACHIEVEMENTS.find((a) => a.id === newUnlockId)
      if (achObj) {
        // Add to shown list in localStorage
        const updatedShown = [...prevShown, newUnlockId]
        localStorage.setItem('fitos_unlocked_achievements_shown', JSON.stringify(updatedShown))

        // Trigger effects
        setActiveUnlock(achObj)
        launchConfetti()

        const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
        if (hapticsEnabled) {
          nativeBridge.triggerHaptic('success')
        }
      }
    }
  }, [isUnlocked, profile, habits, water, sleepLogs, journalLogs, weights])

  const handleShare = () => {
    const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
    if (hapticsEnabled) {
      nativeBridge.triggerHaptic('selection')
    }
    window.dispatchEvent(new CustomEvent('fitos-open-share'))
    setActiveUnlock(null)
  }

  const handleClose = () => {
    const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
    if (hapticsEnabled) {
      nativeBridge.triggerHaptic('light')
    }
    setActiveUnlock(null)
  }

  return (
    <AnimatePresence>
      {activeUnlock && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop Blur */}
          <motion.div
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
          />

          {/* Achievement Card */}
          <motion.div
            className="relative w-full max-w-sm rounded-3xl p-6 overflow-hidden border border-amber-500/30 text-center shadow-2xl glass-panel-2"
            initial={{ scale: 0.9, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: -20, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            style={{
              background:
                'radial-gradient(circle at top, rgba(245, 158, 11, 0.15) 0%, rgba(18, 18, 20, 0.98) 70%)',
              boxShadow: '0 10px 40px -10px rgba(245, 158, 11, 0.25)',
            }}
          >
            {/* Spotlight shimmer effect */}
            <div className="absolute inset-0 pointer-events-none opacity-30 bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12 translate-x-[-100%] animate-shimmer" />

            {/* Glowing Aura behind icon */}
            <div className="absolute top-12 left-1/2 -translate-x-1/2 w-28 h-28 rounded-full bg-amber-500/20 blur-xl animate-pulse" />

            {/* Confetti Particle Emitters inside */}
            <div className="text-[10px] text-amber-400 font-bold uppercase tracking-widest mb-1 mt-2">
              ACHIEVEMENT UNLOCKED
            </div>

            {/* Spinning/Bouncing Badge */}
            <motion.div
              className="w-24 h-24 rounded-2xl mx-auto flex items-center justify-center text-5xl bg-amber-500/10 border-2 border-amber-500/30 shadow-lg mb-6 relative z-10"
              animate={{
                rotateY: [0, 360],
                y: [0, -6, 0],
              }}
              transition={{
                rotateY: { duration: 1.8, ease: 'easeInOut', delay: 0.2 },
                y: { duration: 2, repeat: Infinity, ease: 'easeInOut' },
              }}
            >
              {activeUnlock.icon}
            </motion.div>

            <h3 className="text-2xl font-black text-white leading-tight mb-2 font-display">
              {activeUnlock.title || activeUnlock.name}
            </h3>

            <p className="text-zinc-400 text-sm leading-relaxed px-4 mb-6">{activeUnlock.desc}</p>

            {/* Reward Badging */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-xs font-bold text-amber-400 mb-8">
              ✨ +{activeUnlock.xp || 100} XP Bonus
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-2 relative z-10">
              <button
                onClick={handleShare}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-zinc-950 font-bold text-sm transition-all hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-orange-500/20 btn-ripple"
              >
                📤 Share & Brag
              </button>
              <button
                onClick={handleClose}
                className="w-full py-3 rounded-xl bg-zinc-900/60 hover:bg-zinc-800/80 border border-zinc-800/80 text-zinc-400 hover:text-white font-bold text-sm transition-all btn-ripple"
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
