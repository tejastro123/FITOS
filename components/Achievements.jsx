import { useMemo } from 'react'

import toast from 'react-hot-toast'

import { motion } from 'framer-motion'

import { ACHIEVEMENTS, HABITS } from '../data.js'

import {
  useProfile,
  useHabits,
  useWater,
  useSleep,
  useJournal,
  useWeights,
} from '../hooks/useFitQuery.js'

import { nativeBridge } from '../services/native.js'

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100, damping: 15 } },
}

export default function Achievements() {
  const { data: profile } = useProfile()
  const { data: habits = {} } = useHabits()
  const { data: water = {} } = useWater()
  const { data: sleepLogs = [] } = useSleep()
  const { data: journalLogs = [] } = useJournal()
  const { data: weights = {} } = useWeights()

  const handleCardClick = (a, unlocked) => {
    const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
    if (hapticsEnabled) {
      if (unlocked) {
        nativeBridge.triggerHaptic('success')
      } else {
        nativeBridge.triggerHaptic('selection')
      }
    }
    if (unlocked) {
      toast.success(`🎉 Unlocked: ${a.name}! (100 XP Earned)`, {
        style: {
          background: '#18181b',
          color: '#fff',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          fontSize: '12px',
          fontWeight: 'bold',
          borderRadius: '12px',
        },
      })
    } else {
      toast(`Locked: ${a.desc}`, {
        icon: '🔒',
        style: {
          background: '#18181b',
          color: '#fff',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          fontSize: '12px',
          fontWeight: 'bold',
          borderRadius: '12px',
        },
      })
    }
  }

  const isUnlocked = (key) => {
    switch (key) {
      case 'first_day':
        return Object.keys(habits).length > 0 || sleepLogs.length > 0 || journalLogs.length > 0
      case 'streak_3': {
        // Calculate max streak in last 30 days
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
  }

  // Calculate XP
  const { unlockedCount, xp, xpMax, level } = useMemo(() => {
    let unlocked = 0
    ACHIEVEMENTS.forEach((a) => {
      if (isUnlocked(a.id)) unlocked++
    })
    const calculatedXP = unlocked * 100
    const calculatedLevel = Math.floor(calculatedXP / 250) + 1
    const currentLevelXP = calculatedXP % 250
    return { unlockedCount: unlocked, xp: currentLevelXP, xpMax: 250, level: calculatedLevel }
  }, [habits, sleepLogs, journalLogs, weights, profile])

  const pct = Math.round((xp / xpMax) * 100)

  return (
    <motion.div className="space-y-6" variants={containerVariants} initial="hidden" animate="show">
      {/* Level panel */}
      <motion.div
        className="glass-panel rounded-2xl p-6 relative overflow-hidden"
        variants={itemVariants}
        style={{
          background: 'linear-gradient(135deg,rgba(236,72,153,0.1),rgba(139,92,246,0.06))',
          border: '1px solid rgba(236,72,153,0.18)',
        }}
      >
        <div className="absolute right-6 top-4 text-7xl opacity-[0.06] select-none">🏆</div>
        <div className="flex justify-between items-start mb-4">
          <div>
            <div className="text-[10px] text-pink-400 font-bold uppercase tracking-widest">
              Level Progress
            </div>
            <h2 className="text-3xl font-black text-white mt-1">Level {level} Athlete</h2>
            <p className="text-xs text-zinc-500 mt-1">
              Complete achievements to earn XP and level up
            </p>
          </div>
          <div className="text-right flex flex-col items-end gap-2">
            <span className="text-sm font-bold text-zinc-400">
              {unlockedCount} / {ACHIEVEMENTS.length} unlocked
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation()
                window.dispatchEvent(new CustomEvent('fitos-open-share'))
              }}
              className="px-2.5 py-1 rounded-lg bg-pink-500 hover:bg-pink-400 text-zinc-950 text-[10px] font-bold transition-all flex items-center gap-1 shadow-lg shadow-pink-500/10"
            >
              📤 Share
            </button>
          </div>
        </div>

        <div className="progress-bar h-3.5 mb-2">
          <motion.div
            className="progress-fill h-3.5"
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            style={{ background: 'linear-gradient(90deg,#ec4899,#8b5cf6)' }}
          />
        </div>
        <div className="flex justify-between text-[11px] text-zinc-500 font-semibold">
          <span>{xp} XP</span>
          <span>{xpMax} XP to next level</span>
        </div>
      </motion.div>

      {/* Grid of achievements */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        variants={itemVariants}
      >
        {ACHIEVEMENTS.map((a) => {
          const unlocked = isUnlocked(a.id)
          return (
            <motion.div
              key={a.id}
              whileHover={{ scale: 1.02 }}
              onClick={() => handleCardClick(a, unlocked)}
              className="glass-panel rounded-2xl p-5 cursor-pointer transition-all duration-300"
              style={{
                border: `1.5px solid ${unlocked ? 'rgba(236,72,153,0.25)' : 'rgba(39,39,42,0.6)'}`,
                opacity: unlocked ? 1 : 0.55,
                background: unlocked ? 'rgba(24,24,27,0.5)' : 'rgba(18,18,20,0.6)',
              }}
            >
              <div className="flex gap-4">
                <motion.div
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                  style={
                    unlocked
                      ? {
                          background: 'rgba(236,72,153,0.12)',
                          border: '1.5px solid rgba(236,72,153,0.3)',
                        }
                      : {
                          background: 'rgba(39,39,42,0.6)',
                          border: '1.5px solid rgba(63,63,70,0.4)',
                        }
                  }
                  animate={unlocked ? { rotate: [0, 10, -10, 0] } : {}}
                  transition={{ duration: 0.6, repeat: unlocked ? Infinity : 0, repeatDelay: 5 }}
                >
                  {unlocked ? a.icon : '🔒'}
                </motion.div>
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <h3 className="font-bold text-sm text-zinc-200">{a.name}</h3>
                    {unlocked && (
                      <span className="text-[10px] font-bold text-pink-400 bg-pink-500/10 px-1.5 py-0.5 rounded border border-pink-500/20">
                        +100 XP
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 mt-1 leading-relaxed">{a.desc}</p>
                </div>
              </div>
            </motion.div>
          )
        })}
      </motion.div>
    </motion.div>
  )
}
