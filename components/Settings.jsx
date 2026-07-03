import { useState, useEffect } from 'react'

import toast from 'react-hot-toast'

import { useQueryClient } from '@tanstack/react-query'

import { useProfile, useUpdateProfile, useResetAll } from '../hooks/useFitQuery.js'
import { useTheme } from '../hooks/useTheme.jsx'

import { nativeBridge } from '../services/native.js'

// Import modular subtab components

import SettingsAbout from './SettingsAbout.jsx'
import SettingsBackup from './SettingsBackup.jsx'
import SettingsCloud from './SettingsCloud.jsx'
import SettingsDeveloper from './SettingsDeveloper.jsx'
import SettingsGoals from './SettingsGoals.jsx'
import SettingsNotifications from './SettingsNotifications.jsx'
import SettingsPermissions from './SettingsPermissions.jsx'
import SettingsPrivacy from './SettingsPrivacy.jsx'
import SettingsProfile from './SettingsProfile.jsx'
import SettingsSensors from './SettingsSensors.jsx'
import SettingsStorage from './SettingsStorage.jsx'
import SettingsTheme from './SettingsTheme.jsx'



const showToast = (message, icon) => {
  toast(message, {
    icon,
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

export default function Settings({ setTab }) {
  const { data: profile } = useProfile()
  const { mutate: updateProfile } = useUpdateProfile()
  const { mutate: resetAll } = useResetAll()
  const queryClient = useQueryClient()

  const {
    themeMode,
    setThemeMode,
    accentColor,
    setAccentColor,
    density,
    setDensity,
    elevation,
    setElevation,
    glassEffect,
    setGlassEffect,
    minimalMode,
    setMinimalMode,
    geometry,
    setGeometry,
    highContrast,
    setHighContrast,
    largeText,
    setLargeText,
    reducedMotion,
    setReducedMotion,
    focusIndicators,
    setFocusIndicators,
  } = useTheme()

  // Tab State
  const [activeSubTab, setActiveSubTab] = useState('profile')

  // Form State
  const [form, setForm] = useState({
    name: profile?.name || '',
    age: profile?.age || '',
    heightCm: profile?.heightCm || '',
    startWeight: profile?.startWeight || '',
    goalWeight: profile?.goalWeight || '',
    gender: profile?.gender || 'male',
    goal: profile?.goal || 'weight_loss',
    activityLevel: profile?.activityLevel || 'moderate',
    wakeTime: profile?.wakeTime || '06:00',
    sleepTime: profile?.sleepTime || '23:00',
    workoutLocation: profile?.workoutLocation || 'home',
    foodPref: profile?.foodPref || 'non_veg',
    avatar: profile?.avatar || '',
    goalSteps: profile?.goalSteps || 10000,
    goalWater: profile?.goalWater || 2500,
    goalCalories: profile?.goalCalories || 500,
    goalSleep: profile?.goalSleep || 8,
    goalWorkouts: profile?.goalWorkouts || 4,
    macroProtein: profile?.macroProtein || 30,
    macroCarbs: profile?.macroCarbs || 45,
    macroFat: profile?.macroFat || 25,
  })

  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (profile) {
      setForm({
        name: profile.name || '',
        age: profile.age || '',
        heightCm: profile.heightCm || '',
        startWeight: profile.startWeight || '',
        goalWeight: profile.goalWeight || '',
        gender: profile.gender || 'male',
        goal: profile.goal || 'weight_loss',
        activityLevel: profile.activityLevel || 'moderate',
        wakeTime: profile.wakeTime || '06:00',
        sleepTime: profile.sleepTime || '23:00',
        workoutLocation: profile.workoutLocation || 'home',
        foodPref: profile.foodPref || 'non_veg',
        avatar: profile.avatar || '',
        goalSteps: profile.goalSteps || 10000,
        goalWater: profile.goalWater || 2500,
        goalCalories: profile.goalCalories || 500,
        goalSleep: profile.goalSleep || 8,
        goalWorkouts: profile.goalWorkouts || 4,
        macroProtein: profile.macroProtein || 30,
        macroCarbs: profile.macroCarbs || 45,
        macroFat: profile.macroFat || 25,
      })
    }
  }, [profile])

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }))

  // Save Settings
  const save = () => {
    updateProfile(form, {
      onSuccess: () => {
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
        showToast('Settings saved successfully!', '💾')
        if (hapticsEnabled) nativeBridge.triggerHaptic('success')
      },
    })
  }

  // Reset Application Data
  const handleReset = () => {
    if (confirm('🚨 Are you absolutely sure you want to reset all data? This cannot be undone.')) {
      resetAll(undefined, {
        onSuccess: () => {
          setTab('dashboard')
        },
      })
    }
  }

  // Avatar Capture
  const handleChangeAvatar = async () => {
    try {
      const img = await nativeBridge.takePhoto({
        cropSquare: true,
        quality: 0.8,
        width: 300,
        height: 300,
      })
      if (img) {
        set('avatar', img)
        showToast('Avatar photo processed!', '📸')
        if (hapticsEnabled) nativeBridge.triggerHaptic('success')
      }
    } catch (e) {
      console.warn('Avatar update failed:', e)
    }
  }

  // Capacitor config states
  const [hapticsEnabled, setHapticsEnabled] = useState(
    () => localStorage.getItem('fitos_haptics_enabled') !== 'false'
  )
  const [gestureSensitivity, setGestureSensitivity] = useState(
    () => Number(localStorage.getItem('fitos_gesture_sensitivity')) || 80
  )
  const [gestureSwipeTabs, setGestureSwipeTabs] = useState(
    () => localStorage.getItem('fitos_gesture_swipe_tabs') !== 'false'
  )
  const [reminders, setReminders] = useState({
    water: true,
    steps: true,
    workout: true,
    sleep: false,
  })

  // Privacy & Encryption States
  const [encryptionConfig, setEncryptionConfig] = useState({
    health: false,
    photos: false,
    ai_data: false,
    preferences: false,
    pinLockEnabled: false,
    pinCode: '1234',
  })
  const [encryptionStats, setEncryptionStats] = useState(null)
  const [migrationState, setMigrationState] = useState({
    isMigrating: false,
    percent: 0,
    currentTable: '',
  })
  const [showMasterKey, setShowMasterKey] = useState(false)
  const [masterKeyHex, setMasterKeyHex] = useState('')
  const [webAuthnEnrolled, setWebAuthnEnrolled] = useState(
    () => !!localStorage.getItem('fitos_webauthn_cred_id')
  )
  const [isRegisteringBiometrics, setIsRegisteringBiometrics] = useState(false)

  const [connectedDevices, setConnectedDevices] = useState([
    {
      id: 'dev-1',
      name: 'MacBook Pro (This device)',
      type: 'Laptop',
      active: true,
      status: 'Online',
    },
    { id: 'dev-2', name: 'iPhone 15 Pro Max', type: 'Phone', active: false, status: 'Offline' },
  ])

  // Load Encryption Details
  const loadEncryptionData = async () => {
    try {
      const { secureStorage } = await import('../services/secureStorage.js')
      await secureStorage.initPromise
      setEncryptionConfig({ ...secureStorage.config })
      setMasterKeyHex(secureStorage.masterKeyHex)
      const stats = await secureStorage.getEncryptionStats()
      setEncryptionStats(stats)
    } catch (e) {
      console.error('Failed to load encryption state:', e)
    }
  }

  useEffect(() => {
    if (activeSubTab === 'privacy') {
      loadEncryptionData()
    }
  }, [activeSubTab])

  // AES Toggles
  const handleToggleEncryption = async (category, currentVal) => {
    const { secureStorage } = await import('../services/secureStorage.js')
    const newVal = !currentVal

    setMigrationState({
      isMigrating: true,
      percent: 0,
      currentTable: 'Initializing migration...',
    })

    try {
      if (hapticsEnabled) await nativeBridge.triggerHaptic('medium')
      await secureStorage.toggleCategoryEncryption(category, newVal, (progress) => {
        setMigrationState({
          isMigrating: true,
          percent: progress.percent,
          currentTable: `Migrating ${progress.currentTable}...`,
        })
      })

      const stats = await secureStorage.getEncryptionStats()
      setEncryptionStats(stats)
      setEncryptionConfig({ ...secureStorage.config })
      queryClient.invalidateQueries()

      showToast(
        `${newVal ? 'Encrypted' : 'Decrypted'} ${category} database successfully!`,
        '🔒'
      )
      if (hapticsEnabled) await nativeBridge.triggerHaptic('success')
    } catch (e) {
      console.error(e)
      showToast('Encryption migration failed.', '❌')
      if (hapticsEnabled) await nativeBridge.triggerHaptic('error')
    } finally {
      setMigrationState({
        isMigrating: false,
        percent: 0,
        currentTable: '',
      })
    }
  }

  const handleUpdateSecurityField = async (field, value) => {
    try {
      const { secureStorage } = await import('../services/secureStorage.js')
      const updatedConfig = await secureStorage.updateSecurityConfig({ [field]: value })
      setEncryptionConfig({ ...updatedConfig })
      showToast(`Security setting updated: ${field}`, '🔒')
      if (hapticsEnabled) nativeBridge.triggerHaptic('success')
    } catch (e) {
      console.error('Failed to update security field:', e)
      showToast('Error updating security settings.', '⚠️')
    }
  }

  // WebAuthn
  const handleRegisterBiometrics = async () => {
    if (!window.PublicKeyCredential) {
      showToast('WebAuthn is not supported on this device/browser.', '❌')
      return
    }
    if (!confirm('Register your device biometrics (Face ID / Fingerprint) as a secure unlock method for FitOS?')) return
    setIsRegisteringBiometrics(true)
    try {
      const { secureStorage } = await import('../services/secureStorage.js')
      await secureStorage.registerWebAuthn()
      setWebAuthnEnrolled(true)
      showToast('Biometrics registered!', '🔐')
      if (hapticsEnabled) nativeBridge.triggerHaptic('success')
    } catch (e) {
      console.error('[WebAuthn] Registration failed:', e)
      showToast(e.message || 'Biometric registration failed.', '❌')
      if (hapticsEnabled) nativeBridge.triggerHaptic('error')
    } finally {
      setIsRegisteringBiometrics(false)
    }
  }

  const handleRevokeBiometrics = () => {
    if (!confirm('Remove registered biometric credentials? You will need to use PIN to unlock.')) return
    localStorage.removeItem('fitos_webauthn_cred_id')
    setWebAuthnEnrolled(false)
    showToast('Biometric credential removed.', '🔑')
  }

  // Master key rotation
  const handleRotateKey = async () => {
    if (
      !confirm(
        'Are you sure you want to rotate the Master Encryption Key? This will decrypt all existing encrypted database records and re-encrypt them with a new key. Do not close or reload the app during this process.'
      )
    ) {
      return
    }

    const { secureStorage } = await import('../services/secureStorage.js')
    setMigrationState({
      isMigrating: true,
      percent: 0,
      currentTable: 'Generating new master key...',
    })

    try {
      if (hapticsEnabled) await nativeBridge.triggerHaptic('heavy')
      await secureStorage.rotateMasterKey((progress) => {
        setMigrationState({
          isMigrating: true,
          percent: progress.percent,
          currentTable: `Re-encrypting ${progress.currentTable}...`,
        })
      })

      setMasterKeyHex(secureStorage.masterKeyHex)
      const stats = await secureStorage.getEncryptionStats()
      setEncryptionStats(stats)

      showToast('Master encryption key rotated successfully!', '🔑')
      if (hapticsEnabled) await nativeBridge.triggerHaptic('success')
    } catch (e) {
      console.error(e)
      showToast('Key rotation failed.', '❌')
      if (hapticsEnabled) await nativeBridge.triggerHaptic('error')
    } finally {
      setMigrationState({
        isMigrating: false,
        percent: 0,
        currentTable: '',
      })
    }
  }

  const handleBackupKey = () => {
    if (!masterKeyHex) return
    const blob = new Blob([masterKeyHex], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `fitos_master_key_${new Date().toISOString().slice(0, 10)}.key`
    a.click()
    URL.revokeObjectURL(url)
    showToast('Secure Master Key backup downloaded!', '🔑')
    if (hapticsEnabled) nativeBridge.triggerHaptic('success')
  }

  const toggleHapticsSetting = () => {
    const nextVal = !hapticsEnabled
    setHapticsEnabled(nextVal)
    localStorage.setItem('fitos_haptics_enabled', String(nextVal))
    if (nextVal) nativeBridge.triggerHaptic('light')
  }

  // Trigger test alerts
  const handleTestNotification = async () => {
    const time = new Date(Date.now() + 5000)
    await nativeBridge.scheduleNotification({
      id: 99,
      title: '💧 FitOS Hydration Reminder',
      body: 'Time to drink some fresh water and log your progress!',
      scheduleAt: time,
    })
    showToast('Notification queued for 5 seconds from now!', '🔔')
    if (hapticsEnabled) nativeBridge.triggerHaptic('light')
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Subtab Navigation Bar */}
      <div className="flex gap-2 border-b border-zinc-800/40 pb-px flex-wrap overflow-x-auto scrollbar-none">
        {[
          { id: 'profile', label: 'Profile', icon: '👤' },
          { id: 'goals', label: 'Goals', icon: '🎯' },
          { id: 'theme', label: 'Theme', icon: '🎨' },
          { id: 'notifications', label: 'Notifications', icon: '🔔' },
          { id: 'sensors', label: 'Sensors', icon: '📡' },
          { id: 'storage', label: 'Storage', icon: '💾' },
          { id: 'backup', label: 'Backup', icon: '📦' },
          { id: 'cloud', label: 'Cloud Sync', icon: '☁️' },
          { id: 'privacy', label: 'Privacy & Security', icon: '🔒' },
          { id: 'permissions', label: 'Permissions', icon: '📡' },
          { id: 'about', label: 'About', icon: '⚡' },
          { id: 'developer', label: 'Developer', icon: '🛠️' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveSubTab(t.id)}
            className="flex items-center gap-1.5 px-4 py-3 text-xs font-bold transition-all relative border-b-2 whitespace-nowrap active:scale-95"
            style={{
              color: activeSubTab === t.id ? 'var(--accent)' : '#71717a',
              borderColor: activeSubTab === t.id ? 'var(--accent)' : 'transparent',
            }}
          >
            <span>{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Render selected subtab panel */}
      {activeSubTab === 'profile' && (
        <SettingsProfile
          form={form}
          set={set}
          save={save}
          saved={saved}
          handleReset={handleReset}
          handleChangeAvatar={handleChangeAvatar}
        />
      )}

      {activeSubTab === 'goals' && (
        <SettingsGoals
          form={form}
          set={set}
          save={save}
          saved={saved}
        />
      )}

      {activeSubTab === 'theme' && (
        <SettingsTheme
          themeMode={themeMode}
          setThemeMode={setThemeMode}
          accentColor={accentColor}
          setAccentColor={setAccentColor}
          density={density}
          setDensity={setDensity}
          elevation={elevation}
          setElevation={setElevation}
          glassEffect={glassEffect}
          setGlassEffect={setGlassEffect}
          minimalMode={minimalMode}
          setMinimalMode={setMinimalMode}
          geometry={geometry}
          setGeometry={setGeometry}
          highContrast={highContrast}
          setHighContrast={setHighContrast}
          largeText={largeText}
          setLargeText={setLargeText}
          reducedMotion={reducedMotion}
          setReducedMotion={setReducedMotion}
          focusIndicators={focusIndicators}
          setFocusIndicators={setFocusIndicators}
          hapticsEnabled={hapticsEnabled}
          toggleHapticsSetting={toggleHapticsSetting}
          gestureSwipeTabs={gestureSwipeTabs}
          setGestureSwipeTabs={setGestureSwipeTabs}
          gestureSensitivity={gestureSensitivity}
          setGestureSensitivity={setGestureSensitivity}
        />
      )}

      {activeSubTab === 'notifications' && (
        <SettingsNotifications
          reminders={reminders}
          setReminders={setReminders}
          hapticsEnabled={hapticsEnabled}
          handleTestNotification={handleTestNotification}
        />
      )}

      {activeSubTab === 'storage' && (
        <SettingsStorage
          hapticsEnabled={hapticsEnabled}
        />
      )}

      {activeSubTab === 'backup' && (
        <SettingsBackup
          hapticsEnabled={hapticsEnabled}
        />
      )}

      {activeSubTab === 'cloud' && (
        <SettingsCloud
          hapticsEnabled={hapticsEnabled}
        />
      )}

      {activeSubTab === 'sensors' && (
        <SettingsSensors
          hapticsEnabled={hapticsEnabled}
        />
      )}

      {activeSubTab === 'privacy' && (
        <SettingsPrivacy
          encryptionConfig={encryptionConfig}
          encryptionStats={encryptionStats}
          migrationState={migrationState}
          showMasterKey={showMasterKey}
          setShowMasterKey={setShowMasterKey}
          masterKeyHex={masterKeyHex}
          webAuthnEnrolled={webAuthnEnrolled}
          isRegisteringBiometrics={isRegisteringBiometrics}
          handleToggleEncryption={handleToggleEncryption}
          handleUpdateSecurityField={handleUpdateSecurityField}
          handleRegisterBiometrics={handleRegisterBiometrics}
          handleRevokeBiometrics={handleRevokeBiometrics}
          handleRotateKey={handleRotateKey}
          handleBackupKey={handleBackupKey}
          hapticsEnabled={hapticsEnabled}
          connectedDevices={connectedDevices}
          setConnectedDevices={setConnectedDevices}
        />
      )}

      {activeSubTab === 'permissions' && (
        <SettingsPermissions
          hapticsEnabled={hapticsEnabled}
        />
      )}

      {activeSubTab === 'about' && (
        <SettingsAbout
          hapticsEnabled={hapticsEnabled}
        />
      )}

      {activeSubTab === 'developer' && (
        <SettingsDeveloper
          hapticsEnabled={hapticsEnabled}
        />
      )}
    </div>
  )
}
