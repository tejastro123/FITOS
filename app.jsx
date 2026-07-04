/* eslint-disable no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable no-console */
import { lazy, Suspense, useEffect, useState, useCallback } from 'react'

import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'

import toast, { Toaster } from 'react-hot-toast'

import { useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'

import { QUOTES } from './data.js'

import AchievementUnlockOverlay from './components/AchievementUnlockOverlay.jsx'
import CommandPalette, { useCommandPalette } from './components/CommandPalette.jsx'
import { ContextMenuProvider } from './components/ContextMenu.jsx'
import FAB from './components/FAB.jsx'
import LockScreen from './components/LockScreen.jsx'
import MobileGestureEngine from './components/MobileGestureEngine.jsx'
import OfflineBanner from './components/OfflineBanner.jsx'
import ShareHub from './components/ShareHub.jsx'
import {
  DashboardSkeleton,
  NutritionSkeleton,
  WorkoutSkeleton,
  AnalyticsSkeleton,
  HabitsSkeleton,
  WaterSkeleton,
  SleepSkeleton,
  StepsSkeleton,
  ProgressSkeleton,
  JournalSkeleton,
  CalendarSkeleton,
  AchievementsSkeleton,
  SettingsSkeleton,
  WidgetsSkeleton,
  WeeklyReportSkeleton,
  GenericSkeleton,
} from './components/Skeletons.jsx'

import { useProfile, useUpdateProfile, useAddWater, useLogWeight } from './hooks/useFitQuery.js'

import { backgroundServices } from './services/backgroundServices.js'
import { healthSyncEngine } from './services/healthSyncEngine.js'
import { nativeBridge } from './services/native.js'
import { notificationScheduler } from './services/notificationScheduler.js'
import { offlineService } from './services/offline.js'
import { syncEngine } from './services/sync.js'

// ── CODE SPLITTING (Route-level Lazy Loading) ────────────────────────────────
const Auth = lazy(() => import('./components/Auth.jsx'))
const Onboarding = lazy(() => import('./components/Onboarding.jsx'))
const Dashboard = lazy(() => import('./components/Dashboard.jsx'))
const Nutrition = lazy(() => import('./components/Nutrition.jsx'))
const Workout = lazy(() => import('./components/Workout.jsx'))
const Habits = lazy(() => import('./components/Habits.jsx'))
const Progress = lazy(() => import('./components/Progress.jsx'))
const Water = lazy(() => import('./components/Water.jsx'))
const Sleep = lazy(() => import('./components/Sleep.jsx'))
const Journal = lazy(() => import('./components/Journal.jsx'))
const Achievements = lazy(() => import('./components/Achievements.jsx'))
const Settings = lazy(() => import('./components/Settings.jsx'))
const Calendar = lazy(() => import('./components/Calendar.jsx'))
const Analytics = lazy(() => import('./components/Analytics.jsx'))
const Steps = lazy(() => import('./components/Steps.jsx'))
const Widgets = lazy(() => import('./components/Widgets.jsx'))
const WeeklyReport = lazy(() => import('./components/WeeklyReport.jsx'))

const NAV = [
  { id: 'dashboard', path: '/dashboard', icon: '⚡', label: 'Dashboard' },
  { id: 'widgets', path: '/widgets', icon: '📱', label: 'Widgets' },
  { id: 'analytics', path: '/analytics', icon: '📊', label: 'Analytics' },
  { id: 'steps', path: '/steps', icon: '🚶', label: 'Steps' },
  { id: 'nutrition', path: '/nutrition', icon: '🍽️', label: 'Nutrition' },
  { id: 'workout', path: '/workout', icon: '💪', label: 'Workout' },
  { id: 'habits', path: '/habits', icon: '✅', label: 'Habits' },
  { id: 'progress', path: '/progress', icon: '📈', label: 'Progress' },
  { id: 'calendar', path: '/calendar', icon: '📅', label: 'Calendar' },
  { id: 'water', path: '/water', icon: '💧', label: 'Water' },
  { id: 'sleep', path: '/sleep', icon: '😴', label: 'Sleep' },
  { id: 'journal', path: '/journal', icon: '📓', label: 'Journal' },
  { id: 'achievements', path: '/achievements', icon: '🏆', label: 'Achievements' },
  { id: 'settings', path: '/settings', icon: '⚙️', label: 'Settings' },
]

const AnimatedPage = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -12 }}
    transition={{ duration: 0.22, ease: 'easeOut' }}
    className="h-full w-full"
  >
    {children}
  </motion.div>
)

// Legacy generic fallback (kept for any unmatched routes)
const SkeletonLoader = GenericSkeleton

export default function App() {
  const queryClient = useQueryClient()
  const { data: profile, isLoading } = useProfile()
  const { mutate: updateProfile } = useUpdateProfile()
  const navigate = useNavigate()
  const location = useLocation()

  const [session, setSession] = useState(() => {
    const saved = localStorage.getItem('fitos_session')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        if (parsed.expiresAt > Date.now()) return parsed
      } catch (e) {
        console.error(e)
      }
    }
    return null
  })

  // ── Command Palette ──────────────────────────────────────────────────────
  const { isOpen: isCmdOpen, open: openCmd, close: closeCmd } = useCommandPalette()

  // Mutations used by palette action commands
  const { mutate: addWater } = useAddWater()
  const { mutate: logWeight } = useLogWeight()

  const [securityConfig, setSecurityConfig] = useState({
    pinLockEnabled: false,
    faceUnlockEnabled: false,
    fingerprintUnlockEnabled: false,
    pinCode: '1234',
    autoLockTime: 0,
  })
  const [isLocked, setIsLocked] = useState(false)
  const [isShareOpen, setIsShareOpen] = useState(false)
  const [lastActivity, setLastActivity] = useState(Date.now())

  // Load and subscribe to security configuration changes
  useEffect(() => {
    const loadConfig = () => {
      const configStr = localStorage.getItem('fitos_secure_storage_config')
      if (configStr) {
        try {
          const parsed = JSON.parse(configStr)
          setSecurityConfig((prev) => ({
            ...prev,
            pinLockEnabled: !!parsed.pinLockEnabled,
            faceUnlockEnabled: !!parsed.faceUnlockEnabled,
            fingerprintUnlockEnabled: !!parsed.fingerprintUnlockEnabled,
            pinCode: parsed.pinCode || '1234',
            autoLockTime: Number(parsed.autoLockTime) || 0,
          }))
        } catch (e) {
          console.error('[App Security] Error parsing config:', e)
        }
      }
    }

    loadConfig()

    const handleUpdate = (e) => {
      if (e.detail) {
        setSecurityConfig({
          pinLockEnabled: !!e.detail.pinLockEnabled,
          faceUnlockEnabled: !!e.detail.faceUnlockEnabled,
          fingerprintUnlockEnabled: !!e.detail.fingerprintUnlockEnabled,
          pinCode: e.detail.pinCode || '1234',
          autoLockTime: Number(e.detail.autoLockTime) || 0,
        })
      }
    }

    const handleManualLock = () => {
      setIsLocked(true)
    }

    const handleOpenShare = () => {
      setIsShareOpen(true)
    }

    const handleLogout = () => {
      localStorage.removeItem('fitos_session')
      setSession(null)
    }

    window.addEventListener('fitos-security-update', handleUpdate)
    window.addEventListener('fitos-manual-lock', handleManualLock)
    window.addEventListener('fitos-open-share', handleOpenShare)
    window.addEventListener('fitos-logout', handleLogout)
    return () => {
      window.removeEventListener('fitos-security-update', handleUpdate)
      window.removeEventListener('fitos-manual-lock', handleManualLock)
      window.removeEventListener('fitos-open-share', handleOpenShare)
      window.removeEventListener('fitos-logout', handleLogout)
    }
  }, [])

  // ── Command Palette: Global Action Event Listeners ────────────────────────
  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10)

    // Navigation helpers
    const navTo = (path) => {
      navigate(path)
      nativeBridge.triggerHaptic('selection')
    }

    // ── Action handlers ──────────────────────────────────────────────────
    const onAddMeal = () => {
      navTo('/nutrition')
      toast('🥗 Add a meal in the Nutrition tab', {
        icon: '🍽️',
        style: {
          background: '#18181b',
          color: '#fff',
          border: '1px solid rgba(255,255,255,0.08)',
          fontSize: '12px',
          borderRadius: '12px',
        },
      })
    }
    const onAddWorkout = () => {
      navTo('/workout')
      toast('🏋️ Log your workout below', {
        icon: '💪',
        style: {
          background: '#18181b',
          color: '#fff',
          border: '1px solid rgba(255,255,255,0.08)',
          fontSize: '12px',
          borderRadius: '12px',
        },
      })
    }
    const onLogWater = () => {
      addWater({ date: today, ml: 250 })
    }
    const onAddWeight = () => {
      navTo('/progress')
      toast('⚖️ Log your weight on the Progress page', {
        style: {
          background: '#18181b',
          color: '#fff',
          border: '1px solid rgba(255,255,255,0.08)',
          fontSize: '12px',
          borderRadius: '12px',
        },
      })
    }
    const onStartWorkout = () => {
      navTo('/workout')
      toast('▶️ Start your session — your plan is ready!', {
        style: {
          background: '#18181b',
          color: '#fff',
          border: '1px solid rgba(255,255,255,0.08)',
          fontSize: '12px',
          borderRadius: '12px',
        },
      })
    }
    const onFocusTimer = () => {
      navTo('/workout')
      toast('⏱️ Rest Timer is in the Workout page', {
        style: {
          background: '#18181b',
          color: '#fff',
          border: '1px solid rgba(255,255,255,0.08)',
          fontSize: '12px',
          borderRadius: '12px',
        },
      })
    }
    const onScanFood = () => {
      navTo('/nutrition')
      toast('📷 Use Scan Food inside the Nutrition tab', {
        style: {
          background: '#18181b',
          color: '#fff',
          border: '1px solid rgba(255,255,255,0.08)',
          fontSize: '12px',
          borderRadius: '12px',
        },
      })
    }
    const onExportPdf = () => {
      navTo('/settings')
      toast('📄 Exporting PDF — opening Settings', {
        style: {
          background: '#18181b',
          color: '#fff',
          border: '1px solid rgba(255,255,255,0.08)',
          fontSize: '12px',
          borderRadius: '12px',
        },
      })
      setTimeout(() => window.dispatchEvent(new CustomEvent('fitos-settings-export-pdf')), 600)
    }
    const onBackup = () => {
      navTo('/settings')
      setTimeout(() => window.dispatchEvent(new CustomEvent('fitos-settings-backup')), 600)
    }
    const onRestore = () => {
      navTo('/settings')
      setTimeout(() => window.dispatchEvent(new CustomEvent('fitos-settings-restore')), 600)
    }

    // ── AI command handler ───────────────────────────────────────────────
    const onAiCommand = (e) => {
      const { prompt, label } = e.detail || {}
      const responses = {
        summarize_week: {
          msg: '📊 Fetching your weekly summary — check Analytics for full details.',
          path: '/analytics',
        },
        calorie_deficit: {
          msg: '🔢 Opening Nutrition to review your calorie deficit.',
          path: '/nutrition',
        },
        protein_intake: {
          msg: '🥩 Analyzing your protein intake — loading Nutrition.',
          path: '/nutrition',
        },
        suggest_workout: {
          msg: '💡 Generating a workout suggestion — heading to Workout.',
          path: '/workout',
        },
        grocery_list: {
          msg: '🛒 Your grocery checklist is in the Nutrition → Groceries tab.',
          path: '/nutrition',
        },
      }
      const res = responses[prompt]
      if (res) {
        toast(res.msg, {
          icon: '✨',
          duration: 4500,
          style: {
            background: 'linear-gradient(135deg,rgba(139,92,246,0.15),rgba(13,13,15,0.98))',
            color: '#e4e4e7',
            border: '1px solid rgba(139,92,246,0.3)',
            fontSize: '12px',
            borderRadius: '14px',
            maxWidth: '340px',
            fontWeight: '500',
          },
        })
        setTimeout(() => navTo(res.path), 800)
      } else {
        toast(`✨ AI: "${label}" — processing...`, {
          duration: 3000,
          style: {
            background: '#18181b',
            color: '#fff',
            border: '1px solid rgba(139,92,246,0.25)',
            fontSize: '12px',
            borderRadius: '12px',
          },
        })
      }
    }

    window.addEventListener('fitos-cmd-add-meal', onAddMeal)
    window.addEventListener('fitos-cmd-add-workout', onAddWorkout)
    window.addEventListener('fitos-cmd-log-water', onLogWater)
    window.addEventListener('fitos-cmd-add-weight', onAddWeight)
    window.addEventListener('fitos-cmd-start-workout', onStartWorkout)
    window.addEventListener('fitos-cmd-focus-timer', onFocusTimer)
    window.addEventListener('fitos-cmd-scan-food', onScanFood)
    window.addEventListener('fitos-cmd-export-pdf', onExportPdf)
    window.addEventListener('fitos-cmd-backup', onBackup)
    window.addEventListener('fitos-cmd-restore', onRestore)
    window.addEventListener('fitos-ai-command', onAiCommand)

    return () => {
      window.removeEventListener('fitos-cmd-add-meal', onAddMeal)
      window.removeEventListener('fitos-cmd-add-workout', onAddWorkout)
      window.removeEventListener('fitos-cmd-log-water', onLogWater)
      window.removeEventListener('fitos-cmd-add-weight', onAddWeight)
      window.removeEventListener('fitos-cmd-start-workout', onStartWorkout)
      window.removeEventListener('fitos-cmd-focus-timer', onFocusTimer)
      window.removeEventListener('fitos-cmd-scan-food', onScanFood)
      window.removeEventListener('fitos-cmd-export-pdf', onExportPdf)
      window.removeEventListener('fitos-cmd-backup', onBackup)
      window.removeEventListener('fitos-cmd-restore', onRestore)
      window.removeEventListener('fitos-ai-command', onAiCommand)
    }
  }, [navigate, addWater, logWeight])

  // Global button/ripple microinteraction
  useEffect(() => {
    const handleGlobalRipple = (e) => {
      const target = e.target.closest(
        'button, .btn-ripple, .sidebar-nav-item, .nav-btn, .dashboard-quick-action'
      )
      if (!target) return

      const rect = target.getBoundingClientRect()
      const ripple = document.createElement('span')
      ripple.className = 'btn-ripple-effect'

      const size = Math.max(rect.width, rect.height)
      const x = e.clientX - rect.left - size / 2
      const y = e.clientY - rect.top - size / 2

      ripple.style.width = ripple.style.height = `${size}px`
      ripple.style.left = `${x}px`
      ripple.style.top = `${y}px`

      const style = window.getComputedStyle(target)
      if (style.position === 'static') {
        target.style.position = 'relative'
      }
      if (style.overflow !== 'hidden') {
        target.style.overflow = 'hidden'
      }

      target.appendChild(ripple)

      setTimeout(() => {
        ripple.remove()
      }, 600)
    }

    document.addEventListener('mousedown', handleGlobalRipple)
    return () => document.removeEventListener('mousedown', handleGlobalRipple)
  }, [])

  // Auto-lock inactivity tracker
  useEffect(() => {
    if (securityConfig.autoLockTime <= 0 || isLocked) return

    const resetTimer = () => {
      setLastActivity(Date.now())
    }

    const events = ['mousemove', 'keydown', 'touchstart', 'click', 'scroll']
    events.forEach((e) => window.addEventListener(e, resetTimer))

    const interval = setInterval(() => {
      const inactiveMs = Date.now() - lastActivity
      const thresholdMs = securityConfig.autoLockTime * 60 * 1000
      if (inactiveMs >= thresholdMs) {
        setIsLocked(true)
        nativeBridge.triggerHaptic('warning')
      }
    }, 2000)

    return () => {
      events.forEach((e) => window.removeEventListener(e, resetTimer))
      clearInterval(interval)
    }
  }, [securityConfig.autoLockTime, lastActivity, isLocked])

  const handleNav = (path) => {
    navigate(path)
    const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
    if (hapticsEnabled) {
      nativeBridge.triggerHaptic('selection')
    }
  }

  // Keyboard Shortcuts Engine
  useEffect(() => {
    const handleShortcuts = (e) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0
      const isCmdOrCtrl = isMac ? e.metaKey : e.ctrlKey

      if (e.key === 'Escape') {
        closeCmd()
        setIsShareOpen(false)
        window.dispatchEvent(new CustomEvent('fitos-close-dialogs'))
        return
      }

      // Check if user is typing in an input field
      const activeEl = document.activeElement
      const isTyping =
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.isContentEditable)

      if (isCmdOrCtrl) {
        const key = e.key.toLowerCase()

        // 1. Globally allowed keys (even when typing)
        if (key === 'k' || key === '/') {
          e.preventDefault()
          openCmd()
          return
        }
        if (key === 's') {
          e.preventDefault()
          window.dispatchEvent(new CustomEvent('fitos-shortcut-save'))
          toast.success('💾 Save action triggered!')
          return
        }

        // 2. Navigation shortcuts (skipped if user is typing to avoid breaking inputs)
        if (isTyping) return

        let matched = true
        switch (key) {
          case 'd':
            e.preventDefault()
            handleNav('/dashboard')
            toast.success('⚡ Navigated to Dashboard')
            break
          case 'g':
            e.preventDefault()
            handleNav('/widgets')
            toast.success('📱 Navigated to Widgets')
            break
          case 'q':
            e.preventDefault()
            handleNav('/analytics')
            toast.success('📊 Navigated to Analytics')
            break
          case 'p':
            e.preventDefault()
            handleNav('/steps')
            toast.success('🚶 Navigated to Steps')
            break
          case 'n':
            e.preventDefault()
            handleNav('/nutrition')
            toast.success('🍽️ Navigated to Nutrition')
            break
          case 'o':
            e.preventDefault()
            handleNav('/workout')
            toast.success('💪 Navigated to Workout')
            break
          case 'h':
            e.preventDefault()
            handleNav('/habits')
            toast.success('✅ Navigated to Habits')
            break
          case 'y':
            e.preventDefault()
            handleNav('/progress')
            toast.success('📈 Navigated to Progress')
            break
          case 'm':
            e.preventDefault()
            handleNav('/calendar')
            toast.success('📅 Navigated to Calendar')
            break
          case 'u':
            e.preventDefault()
            handleNav('/water')
            toast.success('💧 Navigated to Water')
            break
          case 'e':
            e.preventDefault()
            handleNav('/sleep')
            toast.success('😴 Navigated to Sleep')
            break
          case 'b':
            e.preventDefault()
            handleNav('/journal')
            toast.success('📓 Navigated to Journal')
            break
          case 't':
            e.preventDefault()
            handleNav('/achievements')
            toast.success('🏆 Navigated to Achievements')
            break
          case 'r':
            e.preventDefault()
            handleNav('/report/weekly')
            toast.success('📋 Navigated to Weekly Report')
            break
          case 'i':
            e.preventDefault()
            handleNav('/settings')
            toast.success('⚙️ Navigated to Settings')
            break
          default:
            matched = false
            break
        }

        if (matched) {
          const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
          if (hapticsEnabled) {
            nativeBridge.triggerHaptic('light')
          }
        }
      }
    }

    window.addEventListener('keydown', handleShortcuts)
    return () => {
      window.removeEventListener('keydown', handleShortcuts)
    }
  }, [navigate, openCmd, closeCmd])

  // Deep Link Handling
  useEffect(() => {
    let appUrlListener = null
    const initDeepLinks = async () => {
      try {
        const { App } = await import('@capacitor/app')
        appUrlListener = await App.addListener('appUrlOpen', (event) => {
          handleDeepLinkUrl(event.url)
        })
      } catch (e) {
        console.warn('[Deep Link] Capacitor App listener not available:', e)
      }
    }

    const checkWebDeepLink = () => {
      const params = new URLSearchParams(window.location.search)
      const deeplink = params.get('deeplink') || params.get('link')
      if (deeplink) {
        handleDeepLinkUrl(deeplink)
        const newUrl = window.location.pathname
        window.history.replaceState({}, document.title, newUrl)
      }
    }

    const handleDeepLinkUrl = (urlStr) => {
      if (!urlStr) return
      console.log('[Deep Link] Received URL:', urlStr)
      try {
        const cleaned = urlStr.replace('fitos://', '')
        if (cleaned === 'dashboard') {
          handleNav('/dashboard')
          toast.success('🔗 Opened Dashboard')
        } else if (cleaned === 'nutrition') {
          handleNav('/nutrition')
          toast.success('🍽️ Opened Nutrition')
        } else if (cleaned === 'workout') {
          handleNav('/workout')
          toast.success('💪 Opened Workouts')
        } else if (cleaned === 'sleep') {
          handleNav('/sleep')
          toast.success('😴 Opened Sleep Tracker')
        } else if (cleaned === 'analytics') {
          handleNav('/analytics')
          toast.success('📊 Opened Analytics')
        } else if (cleaned === 'report/weekly' || cleaned === 'weekly-report') {
          handleNav('/report/weekly')
          toast.success('📅 Opened Weekly Health Report')
        } else if (cleaned === 'widgets') {
          handleNav('/widgets')
          toast.success('📱 Opened Widget Center')
        } else if (cleaned === 'steps') {
          handleNav('/steps')
          toast.success('🚶 Opened Steps')
        } else if (cleaned === 'habits') {
          handleNav('/habits')
          toast.success('✅ Opened Habits')
        } else if (cleaned === 'progress') {
          handleNav('/progress')
          toast.success('📈 Opened Progress')
        } else if (cleaned === 'calendar') {
          handleNav('/calendar')
          toast.success('📅 Opened Calendar')
        } else if (cleaned === 'water') {
          handleNav('/water')
          toast.success('💧 Opened Water')
        } else if (cleaned === 'achievements') {
          handleNav('/achievements')
          toast.success('🏆 Opened Achievements')
        } else if (cleaned === 'settings') {
          handleNav('/settings')
          toast.success('⚙️ Opened Settings')
        }
      } catch (err) {
        console.error('[Deep Link] Error parsing deep link URL:', err)
      }
    }

    initDeepLinks()
    checkWebDeepLink()

    return () => {
      if (appUrlListener) {
        appUrlListener.remove()
      }
    }
  }, [navigate])

  // Real Cloud Sync status tracking
  const [syncStatus, setSyncStatus] = useState('Online')

  useEffect(() => {
    syncEngine.init((status) => {
      setSyncStatus(status)
    })
    backgroundServices.init()
    notificationScheduler.scheduleAll()
    offlineService.checkStatus()
  }, [])

  useEffect(() => {
    healthSyncEngine.init(queryClient)
  }, [queryClient])

  const currentTab = NAV.find((n) => location.pathname === n.path)?.id || 'dashboard'
  const todayQuote = QUOTES[new Date().getDate() % QUOTES.length]

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl animate-spin"
            style={{ background: 'linear-gradient(135deg,#f97316,#ec4899)' }}
          >
            ⚡
          </div>
          <span className="text-xs text-zinc-500 font-bold tracking-widest uppercase">
            Loading FitOS...
          </span>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center">
            <div className="w-8 h-8 rounded-lg animate-spin bg-orange-500" />
          </div>
        }
      >
        <Auth onAuthComplete={(sess) => setSession(sess)} />
      </Suspense>
    )
  }

  if (!profile) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center">
            <div className="w-8 h-8 rounded-lg animate-spin bg-orange-500" />
          </div>
        }
      >
        <Onboarding session={session} onComplete={(profileData) => updateProfile(profileData)} />
      </Suspense>
    )
  }

  return (
    <ContextMenuProvider>
      <div
        className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]"
        style={{ fontFamily: "'Inter',sans-serif" }}
      >
        {/* React Hot Toast Container */}
        <Toaster position="top-right" reverseOrder={false} />

        {/* Mobile Gestures & Interactions Engine */}
        <MobileGestureEngine />

        {/* Floating Action Button (FAB) */}
        <FAB />

        {/* Achievement Unlock Overlay */}
        <AchievementUnlockOverlay />

        {/* ── Universal Command Palette ──────────────────────────────────── */}
        <CommandPalette isOpen={isCmdOpen} onClose={closeCmd} />

        {/* Offline / Sync Status Banner */}
        <OfflineBanner />

        {/* Lock Screen Overlay */}
        {isLocked && (
          <LockScreen
            onUnlock={() => setIsLocked(false)}
            pinCode={securityConfig.pinCode || '1234'}
            faceEnabled={securityConfig.faceUnlockEnabled}
            fingerprintEnabled={securityConfig.fingerprintUnlockEnabled}
          />
        )}

        {/* Share Hub Overlay */}
        <ShareHub isOpen={isShareOpen} onClose={() => setIsShareOpen(false)} />

        {/* Ambient blobs */}
        <div
          className="fixed top-0 left-1/4 w-[600px] h-[600px] rounded-full pointer-events-none glow-breathe"
          style={{ background: 'rgba(249,115,22,0.06)', filter: 'blur(120px)' }}
        />
        <div
          className="fixed bottom-0 right-1/4 w-[500px] h-[500px] rounded-full pointer-events-none"
          style={{ background: 'rgba(139,92,246,0.05)', filter: 'blur(140px)' }}
        />

        {/* ── SIDEBAR ──────────────────────────────────────────────────────────── */}
        <nav className="sidebar-nav text-zinc-400">
          <div
            className="mb-4 w-10 h-10 rounded-xl flex items-center justify-center text-xl font-black select-none cursor-pointer"
            onClick={() => handleNav('/dashboard')}
            style={{ background: 'linear-gradient(135deg,#f97316,#ec4899)' }}
          >
            ⚡
          </div>

          <div className="flex-1 flex flex-col gap-1 w-full items-center">
            {NAV.map((n) => (
              <button
                key={n.id}
                onClick={() => handleNav(n.path)}
                className={`sidebar-nav-item ${currentTab === n.id ? 'active' : ''}`}
                aria-label={n.label}
                title={n.label}
              >
                <span className="text-lg">{n.icon}</span>
                <span className="nav-tooltip">{n.label}</span>
              </button>
            ))}
          </div>

          <div className="mt-auto text-[10px] text-zinc-700 font-bold select-none">v2</div>
        </nav>

        {/* ── MAIN ─────────────────────────────────────────────────────────────── */}
        <main className="ml-0 md:ml-[72px] min-h-screen flex flex-col">
          {/* Top header */}
          <header className="sticky top-0 z-40 px-4 md:px-8 py-3.5 flex items-center justify-between gap-4 app-header">
            <div className="flex items-center gap-3">
              {/* Mobile logo */}
              <div
                className="md:hidden w-8 h-8 rounded-lg flex items-center justify-center text-sm font-black cursor-pointer"
                onClick={() => handleNav('/dashboard')}
                style={{ background: 'linear-gradient(135deg,#f97316,#ec4899)' }}
              >
                ⚡
              </div>
              <div>
                <div className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest hidden md:block">
                  FitOS
                </div>
                <h1 className="text-sm md:text-base font-bold text-white leading-tight">
                  {NAV.find((n) => n.id === currentTab)?.label || 'Dashboard'}
                </h1>
              </div>
            </div>

            {/* Search bar trigger — desktop center, click to open palette */}
            <button
              onClick={openCmd}
              className="hidden lg:flex items-center gap-3 flex-1 justify-start max-w-sm mx-auto px-4 py-2 rounded-xl transition-all cursor-text"
              style={{
                background: 'rgba(39,39,42,0.5)',
                border: '1px solid rgba(255,255,255,0.07)',
                color: '#52525b',
              }}
            >
              <span style={{ fontSize: '13px', opacity: 0.6 }}>🔍</span>
              <span style={{ fontSize: '12px', fontWeight: 500, flex: 1, textAlign: 'left' }}>
                Search commands…
              </span>
              <kbd
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '5px',
                  padding: '1px 6px',
                  fontSize: '10px',
                  fontFamily: 'monospace',
                  color: '#3f3f46',
                }}
              >
                ⌘K
              </kbd>
            </button>

            <div className="flex items-center gap-2">
              {/* Mobile search button — dispatches fitos-open-cmd (picked up by useCommandPalette hook) */}
              <button
                id="mobile-cmd-search-btn"
                onClick={openCmd}
                className="lg:hidden w-8 h-8 flex items-center justify-center rounded-lg transition-all"
                style={{
                  background: 'rgba(249,115,22,0.1)',
                  border: '1px solid rgba(249,115,22,0.2)',
                  color: '#f97316',
                }}
                title="Search commands (⌘K)"
                aria-label="Open Command Palette"
              >
                🔍
              </button>

              {/* Cloud Sync Status Indicator */}
              <div
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[9px] font-bold tracking-wider uppercase"
                style={{
                  background:
                    syncStatus === 'Synced' || syncStatus === 'Online'
                      ? 'rgba(16,185,129,0.08)'
                      : syncStatus === 'Syncing'
                        ? 'rgba(14,165,233,0.08)'
                        : 'rgba(113,113,122,0.08)',
                  border:
                    syncStatus === 'Synced' || syncStatus === 'Online'
                      ? '1px solid rgba(16,185,129,0.18)'
                      : syncStatus === 'Syncing'
                        ? '1px solid rgba(14,165,233,0.18)'
                        : '1px solid rgba(113,113,122,0.18)',
                  color:
                    syncStatus === 'Synced' || syncStatus === 'Online'
                      ? '#34d399'
                      : syncStatus === 'Syncing'
                        ? '#38bdf8'
                        : '#a1a1aa',
                }}
              >
                <span className="w-1 h-1 rounded-full bg-current animate-pulse" />
                <span className="hidden sm:inline">Cloud: {syncStatus}</span>
              </div>

              <div
                className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-xl"
                style={{
                  background: 'rgba(249,115,22,0.08)',
                  border: '1px solid rgba(249,115,22,0.18)',
                }}
              >
                {profile.avatar ? (
                  <img
                    src={profile.avatar}
                    alt="Profile"
                    className="w-5 h-5 rounded-full object-cover border border-orange-500/30"
                  />
                ) : (
                  <span className="text-sm">🔥</span>
                )}
                <span className="text-xs font-bold text-orange-400 whitespace-nowrap">
                  {profile.name || 'Tejas'} · {profile.startWeight || 100}→
                  {profile.goalWeight || 80}kg
                </span>
              </div>
              <button
                onClick={() => setIsShareOpen(true)}
                className="w-8 h-8 flex items-center justify-center rounded-lg transition-colors hover:bg-zinc-800 text-zinc-550 hover:text-zinc-200"
                title="Export & Share Center"
              >
                📤
              </button>
              <button
                onClick={() => handleNav('/settings')}
                className="w-8 h-8 flex items-center justify-center rounded-lg transition-colors hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300"
              >
                ⚙️
              </button>
            </div>
          </header>

          {/* Page content */}
          <div className="flex-1 px-4 md:px-8 py-6 pb-24 md:pb-8 max-w-7xl w-full mx-auto overflow-hidden">
            <AnimatePresence mode="wait">
              <Routes location={location} key={location.pathname}>
                <Route
                  path="/dashboard"
                  element={
                    <Suspense fallback={<DashboardSkeleton />}>
                      <AnimatedPage>
                        <Dashboard setTab={(id) => navigate(`/${id}`)} />
                      </AnimatedPage>
                    </Suspense>
                  }
                />
                <Route
                  path="/widgets"
                  element={
                    <Suspense fallback={<WidgetsSkeleton />}>
                      <AnimatedPage>
                        <Widgets />
                      </AnimatedPage>
                    </Suspense>
                  }
                />
                <Route
                  path="/analytics"
                  element={
                    <Suspense fallback={<AnalyticsSkeleton />}>
                      <AnimatedPage>
                        <Analytics />
                      </AnimatedPage>
                    </Suspense>
                  }
                />
                <Route
                  path="/report/weekly"
                  element={
                    <Suspense fallback={<WeeklyReportSkeleton />}>
                      <AnimatedPage>
                        <WeeklyReport />
                      </AnimatedPage>
                    </Suspense>
                  }
                />
                <Route
                  path="/steps"
                  element={
                    <Suspense fallback={<StepsSkeleton />}>
                      <AnimatedPage>
                        <Steps />
                      </AnimatedPage>
                    </Suspense>
                  }
                />
                <Route
                  path="/nutrition"
                  element={
                    <Suspense fallback={<NutritionSkeleton />}>
                      <AnimatedPage>
                        <Nutrition />
                      </AnimatedPage>
                    </Suspense>
                  }
                />
                <Route
                  path="/workout"
                  element={
                    <Suspense fallback={<WorkoutSkeleton />}>
                      <AnimatedPage>
                        <Workout />
                      </AnimatedPage>
                    </Suspense>
                  }
                />
                <Route
                  path="/habits"
                  element={
                    <Suspense fallback={<HabitsSkeleton />}>
                      <AnimatedPage>
                        <Habits />
                      </AnimatedPage>
                    </Suspense>
                  }
                />
                <Route
                  path="/progress"
                  element={
                    <Suspense fallback={<ProgressSkeleton />}>
                      <AnimatedPage>
                        <Progress />
                      </AnimatedPage>
                    </Suspense>
                  }
                />
                <Route
                  path="/calendar"
                  element={
                    <Suspense fallback={<CalendarSkeleton />}>
                      <AnimatedPage>
                        <Calendar />
                      </AnimatedPage>
                    </Suspense>
                  }
                />
                <Route
                  path="/water"
                  element={
                    <Suspense fallback={<WaterSkeleton />}>
                      <AnimatedPage>
                        <Water />
                      </AnimatedPage>
                    </Suspense>
                  }
                />
                <Route
                  path="/sleep"
                  element={
                    <Suspense fallback={<SleepSkeleton />}>
                      <AnimatedPage>
                        <Sleep />
                      </AnimatedPage>
                    </Suspense>
                  }
                />
                <Route
                  path="/journal"
                  element={
                    <Suspense fallback={<JournalSkeleton />}>
                      <AnimatedPage>
                        <Journal />
                      </AnimatedPage>
                    </Suspense>
                  }
                />
                <Route
                  path="/achievements"
                  element={
                    <Suspense fallback={<AchievementsSkeleton />}>
                      <AnimatedPage>
                        <Achievements />
                      </AnimatedPage>
                    </Suspense>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <Suspense fallback={<SettingsSkeleton />}>
                      <AnimatedPage>
                        <Settings setTab={(id) => navigate(`/${id}`)} />
                      </AnimatedPage>
                    </Suspense>
                  }
                />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </AnimatePresence>
          </div>
        </main>

        {/* ── MOBILE BOTTOM NAV ────────────────────────────────────────────────── */}
        <nav className="mobile-nav">
          {NAV.slice(0, 6).map((n) => (
            <button
              key={n.id}
              onClick={() => handleNav(n.path)}
              className="flex flex-col items-center gap-0.5 px-1 transition-all"
              style={{
                color: currentTab === n.id ? '#f97316' : '#52525b',
                transform: currentTab === n.id ? 'scale(1.1)' : 'scale(1)',
              }}
            >
              <span className="text-xl">{n.icon}</span>
              <span className="text-[9px] font-semibold">{n.label}</span>
            </button>
          ))}
          <button
            onClick={() => handleNav('/settings')}
            className="flex flex-col items-center gap-0.5 px-1"
            style={{ color: currentTab === 'settings' ? '#f97316' : '#52525b' }}
          >
            <span className="text-xl">⚙️</span>
            <span className="text-[9px] font-semibold">More</span>
          </button>
        </nav>
      </div>
    </ContextMenuProvider>
  )
}
