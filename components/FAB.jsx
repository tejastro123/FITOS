import { useState } from 'react'

import toast from 'react-hot-toast'

import { motion, AnimatePresence } from 'framer-motion'

import { useSteps, useLogSteps } from '../hooks/useFitQuery.js'
import { useTheme } from '../hooks/useTheme.jsx'

import { nativeBridge } from '../services/native.js'

export default function FAB() {
  const [isOpen, setIsOpen] = useState(false)
  const { themeMode, setThemeMode } = useTheme()
  const { data: stepsData } = useSteps()
  const { mutate: logSteps } = useLogSteps()

  const today = new Date().toISOString().slice(0, 10)
  const currentSteps = (stepsData && stepsData[today]) || 0

  const triggerHaptic = (type = 'light') => {
    const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
    if (hapticsEnabled) {
      nativeBridge.triggerHaptic(type)
    }
  }

  const handleToggle = () => {
    triggerHaptic('medium')
    setIsOpen(!isOpen)
  }

  const handleWater = () => {
    triggerHaptic('light')
    window.dispatchEvent(new CustomEvent('fitos-cmd-log-water'))
    setIsOpen(false)
  }

  const handleSteps = () => {
    triggerHaptic('light')
    logSteps({ date: today, val: currentSteps + 1000 })
    setIsOpen(false)
  }

  const handleTheme = () => {
    triggerHaptic('light')
    const modes = ['light', 'dark', 'amoled', 'system', 'auto']
    const nextIdx = (modes.indexOf(themeMode) + 1) % modes.length
    setThemeMode(modes[nextIdx])
    toast(`🎨 Theme set to: ${modes[nextIdx].toUpperCase()}`, {
      icon: '✨',
      style: {
        background: '#18181b',
        color: '#fff',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        fontSize: '12px',
        fontWeight: 'bold',
        borderRadius: '12px',
      },
    })
    setIsOpen(false)
  }

  const handleCommands = () => {
    triggerHaptic('light')
    window.dispatchEvent(new CustomEvent('fitos-open-cmd'))
    setIsOpen(false)
  }

  const handleShare = () => {
    triggerHaptic('light')
    window.dispatchEvent(new CustomEvent('fitos-open-share'))
    setIsOpen(false)
  }

  const actions = [
    {
      label: 'Export & Share',
      icon: '📤',
      onClick: handleShare,
      color: 'linear-gradient(135deg, #ec4899, #f43f5e)',
    },
    {
      label: 'AI Command Palette',
      icon: '🤖',
      onClick: handleCommands,
      color: 'linear-gradient(135deg, #8b5cf6, #d946ef)',
    },
    {
      label: 'Cycle Theme Mode',
      icon: '🎨',
      onClick: handleTheme,
      color: 'linear-gradient(135deg, #f59e0b, #ef4444)',
    },
    {
      label: 'Log 1,000 Steps',
      icon: '👟',
      onClick: handleSteps,
      color: 'linear-gradient(135deg, #10b981, #0ea5e9)',
    },
    {
      label: 'Log 250ml Water',
      icon: '💧',
      onClick: handleWater,
      color: 'linear-gradient(135deg, #0ea5e9, #8b5cf6)',
    },
  ]

  return (
    <div className="fixed bottom-20 md:bottom-6 right-6 z-40 flex flex-col items-end gap-3 select-none">
      {/* Expanded sub-buttons */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="flex flex-col items-end gap-3.5 mb-2"
            initial="hidden"
            animate="visible"
            exit="hidden"
            variants={{
              visible: { transition: { staggerChildren: 0.05 } },
              hidden: { transition: { staggerChildren: 0.03, staggerDirection: -1 } },
            }}
          >
            {actions.map((act, index) => (
              <motion.div
                key={act.label}
                className="flex items-center gap-3 cursor-pointer group"
                variants={{
                  visible: { opacity: 1, y: 0, scale: 1 },
                  hidden: { opacity: 0, y: 15, scale: 0.8 },
                }}
                transition={{ type: 'spring', stiffness: 280, damping: 20 }}
              >
                {/* Tooltip Label */}
                <span
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-white shadow-xl border border-zinc-800/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none"
                  style={{ background: 'rgba(24, 24, 27, 0.92)' }}
                >
                  {act.label}
                </span>

                {/* Sub-button Icon circle */}
                <motion.button
                  onClick={act.onClick}
                  whileHover={{ scale: 1.15, rotate: 5 }}
                  whileTap={{ scale: 0.9 }}
                  className="w-11 h-11 rounded-full flex items-center justify-center text-lg text-white shadow-lg border border-white/10 hover:shadow-xl transition-shadow btn-ripple"
                  style={{ background: act.color }}
                  title={act.label}
                >
                  {act.icon}
                </motion.button>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Trigger FAB Button */}
      <motion.button
        onClick={handleToggle}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.92 }}
        className="w-14 h-14 rounded-full flex items-center justify-center text-2xl text-white shadow-xl border border-white/15 focus:outline-none z-50 btn-ripple"
        style={{
          background: 'linear-gradient(135deg, var(--accent), var(--accent-gradient-end))',
          boxShadow: '0 8px 30px rgba(var(--accent-rgb), 0.35)',
        }}
      >
        <motion.div
          animate={{ rotate: isOpen ? 135 : 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
          className="flex items-center justify-center"
        >
          ➕
        </motion.div>
      </motion.button>
    </div>
  )
}
