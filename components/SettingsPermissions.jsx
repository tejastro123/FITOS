import React, { useState, useEffect } from 'react'
import { nativeBridge } from '../services/native.js'
import { sensorManager } from '../services/sensors.js'
import toast from 'react-hot-toast'

export default function SettingsPermissions({ hapticsEnabled }) {
  const [permissions, setPermissions] = useState({
    camera: 'checking',
    haptics: 'checking',
    motion: 'checking',
    notifications: 'checking',
    gps: 'checking',
    backgroundSync: 'checking',
  })

  const checkAllPermissions = async () => {
    const updated = { ...permissions }

    // 1. Camera check
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true })
        stream.getTracks().forEach((track) => track.stop())
        updated.camera = 'granted'
      } else {
        updated.camera = 'unsupported'
      }
    } catch (_) {
      updated.camera = 'denied'
    }

    // 2. Haptics check
    updated.haptics = hapticsEnabled ? 'granted' : 'disabled'

    // 3. Motion sensors check
    if (window.DeviceMotionEvent) {
      if (typeof DeviceMotionEvent.requestPermission === 'function') {
        updated.motion = 'prompt'
      } else {
        updated.motion = 'granted'
      }
    } else {
      updated.motion = 'unsupported'
    }

    // 4. Notifications check
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        updated.notifications = 'granted'
      } else if (Notification.permission === 'denied') {
        updated.notifications = 'denied'
      } else {
        updated.notifications = 'prompt'
      }
    } else {
      updated.notifications = 'unsupported'
    }

    // 5. GPS check
    if ('geolocation' in navigator) {
      try {
        const result = await navigator.permissions.query({ name: 'geolocation' })
        updated.gps = result.state // 'granted', 'denied', 'prompt'
      } catch (_) {
        updated.gps = 'prompt'
      }
    } else {
      updated.gps = 'unsupported'
    }

    // 6. Background Sync check
    if ('serviceWorker' in navigator && 'SyncManager' in window) {
      updated.backgroundSync = 'granted'
    } else {
      updated.backgroundSync = 'unsupported'
    }

    setPermissions(updated)
  }

  useEffect(() => {
    checkAllPermissions()
  }, [hapticsEnabled])

  const requestCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      stream.getTracks().forEach((track) => track.stop())
      toast.success('Camera permission authorized!')
      if (hapticsEnabled) nativeBridge.triggerHaptic('success')
    } catch (e) {
      toast.error('Camera authorization failed or denied.')
    }
    checkAllPermissions()
  }

  const requestMotion = async () => {
    try {
      if (
        window.DeviceMotionEvent &&
        typeof DeviceMotionEvent.requestPermission === 'function'
      ) {
        const res = await DeviceMotionEvent.requestPermission()
        if (res === 'granted') {
          toast.success('Motion telemetry authorized!')
        } else {
          toast.error('Motion telemetry access denied.')
        }
      } else {
        const status = await sensorManager.requestPermissions()
        if (status.motion) {
          toast.success('Motion telemetry authorized!')
        } else {
          toast.error('Telemetry unsupported or denied.')
        }
      }
    } catch (e) {
      toast.error('Failed to query motion telemetry access.')
    }
    checkAllPermissions()
  }

  const requestNotifications = async () => {
    if (!('Notification' in window)) {
      toast.error('Notifications not supported by this browser.')
      return
    }
    try {
      const permission = await Notification.requestPermission()
      if (permission === 'granted') {
        toast.success('Notification permissions authorized!')
        if (hapticsEnabled) nativeBridge.triggerHaptic('success')
      } else {
        toast.error('Notifications denied.')
      }
    } catch (e) {
      toast.error('Notification query failed.')
    }
    checkAllPermissions()
  }

  const requestGPS = () => {
    if (!('geolocation' in navigator)) {
      toast.error('GPS is not supported on this device.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      () => {
        toast.success('GPS telemetry location authorized!')
        if (hapticsEnabled) nativeBridge.triggerHaptic('success')
        checkAllPermissions()
      },
      () => {
        toast.error('GPS permission denied.')
        checkAllPermissions()
      }
    )
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'granted':
        return (
          <span className="text-[9px] font-black tracking-widest px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-450 border border-emerald-500/25">
            AUTHORIZED
          </span>
        )
      case 'denied':
        return (
          <span className="text-[9px] font-black tracking-widest px-2.5 py-0.5 rounded-full bg-red-500/10 text-red-400 border border-red-500/25">
            DENIED
          </span>
        )
      case 'prompt':
        return (
          <span className="text-[9px] font-black tracking-widest px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/25">
            PROMPT REQUIRED
          </span>
        )
      case 'disabled':
        return (
          <span className="text-[9px] font-black tracking-widest px-2.5 py-0.5 rounded-full bg-zinc-800 text-zinc-500">
            DISABLED
          </span>
        )
      case 'unsupported':
      default:
        return (
          <span className="text-[9px] font-black tracking-widest px-2.5 py-0.5 rounded-full bg-zinc-950 text-zinc-600">
            UNSUPPORTED
          </span>
        )
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div
        className="glass-panel rounded-2xl p-6 relative overflow-hidden"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 rounded-full blur-3xl pointer-events-none" />
        <h3 className="font-bold text-sm text-zinc-300 uppercase tracking-widest flex items-center gap-2 mb-2">
          <span>📡</span> System Permissions Registry
        </h3>
        <p className="text-xs text-zinc-550 mb-6 leading-relaxed">
          Manage system hardware resources and platform integrations requested by FitOS.
        </p>

        <div className="space-y-4">
          {[
            {
              id: 'camera',
              title: '📷 Camera Integration',
              desc: 'Utilized for snapping profile avatar pictures and logging photo exercises.',
              status: permissions.camera,
              action: requestCamera,
            },
            {
              id: 'haptics',
              title: '📳 Haptic Engine',
              desc: 'Powers tactile confirmation clicks and goal alert animations.',
              status: permissions.haptics,
              action: () => toast('Enable haptic engine inside Appearance settings Tab.', { icon: '📳' }),
            },
            {
              id: 'motion',
              title: '🏃 Motion Telemetry (Accelerometer)',
              desc: 'Enables step counting sensors and activity calculation models.',
              status: permissions.motion,
              action: requestMotion,
            },
            {
              id: 'notifications',
              title: '🔔 Local Notifications Manager',
              desc: 'Authorized to dispatch hydration alerts, steps nudges, and bedtime Wind-Down warnings.',
              status: permissions.notifications,
              action: requestNotifications,
            },
            {
              id: 'gps',
              title: '📍 GPS Location Tracker',
              desc: 'Required to map running logs and record daily distance meters.',
              status: permissions.gps,
              action: requestGPS,
            },
            {
              id: 'backgroundSync',
              title: '🔄 Background ServiceWorker Sync',
              desc: 'Authorized to sync IndexedDB queues with Firebase when app is running in background.',
              status: permissions.backgroundSync,
            },
          ].map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all hover:bg-zinc-900/20"
            >
              <div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-white">{item.title}</span>
                  {getStatusBadge(item.status)}
                </div>
                <p className="text-[10px] text-zinc-500 mt-1 leading-relaxed max-w-md">
                  {item.desc}
                </p>
              </div>

              {item.action && (item.status === 'prompt' || item.status === 'denied') && (
                <button
                  onClick={item.action}
                  className="px-3.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-[10px] font-bold transition-all active:scale-95 flex-shrink-0"
                >
                  Request Permission
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
