import React, { useState, useEffect } from 'react'
import { dbInstance } from '../services/db.js'
import { nativeBridge } from '../services/native.js'
import { getConfig, setConfig, STORAGE_MODES } from '../services/storageConfig.js'
import { storageService } from '../services/storageService.js'
import toast from 'react-hot-toast'

export default function SettingsCloud({ hapticsEnabled }) {
  const [config, setLocalConfig] = useState(getConfig)
  const [status, setStatus] = useState(null)
  const [cloudEmail, setCloudEmail] = useState('')
  const [cloudPassword, setCloudPassword] = useState('')
  const [firebaseConfig, setFirebaseConfig] = useState(() => localStorage.getItem('fitos_firebase_config') || '')
  
  const [loggingIn, setLoggingIn] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [showCloudForm, setShowCloudForm] = useState(false)
  const [queueItems, setQueueItems] = useState([])

  const [syncLogs, setSyncLogs] = useState(() => {
    const saved = localStorage.getItem('fitos_sync_logs')
    return saved ? JSON.parse(saved) : [
      { id: '1', event: 'System initialized offline storage', timestamp: new Date().toLocaleTimeString(), status: 'success' }
    ]
  })

  // Sync log persistence helper
  const addLog = (event, logStatus = 'success') => {
    const newLog = {
      id: Date.now().toString(),
      event,
      timestamp: new Date().toLocaleTimeString(),
      status: logStatus
    }
    const updated = [newLog, ...syncLogs].slice(0, 10)
    setSyncLogs(updated)
    localStorage.setItem('fitos_sync_logs', JSON.stringify(updated))
  }

  useEffect(() => {
    const handler = (e) => setLocalConfig(e.detail)
    window.addEventListener('fitos-storage-config-change', handler)
    return () => window.removeEventListener('fitos-storage-config-change', handler)
  }, [])

  useEffect(() => {
    const unsub = storageService.subscribe((s) => {
      setStatus(s)
      dbInstance.getKeys('syncQueue').then((keys) => {
        setQueueItems(keys)
      })
    })
    return unsub
  }, [])

  const handleSwitchToLocal = async () => {
    if (config.mode === STORAGE_MODES.LOCAL) return
    if (!confirm('Switch to Local Only? Cloud sync will be paused. Your data stays on device.')) return
    await storageService.logoutCloud()
    setLocalConfig(getConfig())
    addLog('Switched to local-only mode')
    toast.success('💾 Switched to Local Only mode.')
    if (hapticsEnabled) nativeBridge.triggerHaptic('success')
  }

  const handleCloudLogin = async () => {
    if (!cloudEmail || !cloudPassword) {
      toast.error('Enter email and password.')
      return
    }

    if (!firebaseConfig) {
      toast.error('Please provide Firebase Configuration JSON.')
      return
    }

    setLoggingIn(true)
    const tid = toast.loading('Connecting to Firebase Database...')
    try {
      const result = await storageService.loginCloud(cloudEmail, cloudPassword, firebaseConfig)
      if (result.ok) {
        toast.success('☁️ Firebase database sync enabled.', { id: tid })
        setLocalConfig(getConfig())
        setShowCloudForm(false)
        addLog('Connected to Firebase cloud storage')
        if (hapticsEnabled) nativeBridge.triggerHaptic('success')
      } else {
        toast.error(result.message || 'Connection failed.', { id: tid })
        addLog('Connection to Firebase failed', 'error')
      }
    } catch (e) {
      toast.error('Connection error: ' + e.message, { id: tid })
      addLog(`Connection error: ${e.message}`, 'error')
    } finally {
      setLoggingIn(false)
    }
  }

  const handleManualSync = async () => {
    if (syncing) return
    setSyncing(true)
    const tid = toast.loading('Syncing...')
    try {
      const result = await storageService.sync()
      if (result.ok) {
        toast.success('☁️ Sync complete.', { id: tid })
        addLog('Manual sync completed successfully')
      } else {
        toast.error(result.message || 'Sync failed.', { id: tid })
        addLog(`Sync failed: ${result.message}`, 'error')
      }
    } finally {
      setSyncing(false)
    }
  }

  const handleToggleAutoSync = () => {
    const nextVal = !config.autoSync
    setConfig({ autoSync: nextVal })
    addLog(`Auto-sync ${nextVal ? 'enabled' : 'disabled'}`)
    toast.success(`Auto-sync ${nextVal ? 'Enabled' : 'Disabled'}`)
  }

  const isCloud = config.mode === STORAGE_MODES.CLOUD
  const isLocal = config.mode === STORAGE_MODES.LOCAL

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 1. Storage mode details card */}
      <div
        className="glass-panel rounded-2xl p-6 relative overflow-hidden"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/5 rounded-full blur-3xl pointer-events-none" />
        <h3 className="text-sm font-bold text-zinc-300 uppercase tracking-wider mb-4 flex items-center gap-2">
          <span>☁️</span> Integration Status
        </h3>

        <div
          className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
            isLocal
              ? 'border-orange-500/20 bg-orange-500/5 text-orange-400'
              : 'border-sky-500/20 bg-sky-500/5 text-sky-400'
          }`}
        >
          <span className="text-3xl">{isLocal ? '💾' : '☁️'}</span>
          <div>
            <div className="text-sm font-bold text-white">
              {isLocal ? 'Local Offline Mode' : 'Firebase Sync Active'}
            </div>
            <div className="text-[10px] text-zinc-500 mt-0.5 max-w-sm leading-relaxed">
              {isLocal
                ? 'All health records are saved securely inside your browser\'s local IndexedDB.'
                : 'Your metrics are actively backed up and synced in real-time with Firebase.'}
            </div>
          </div>

          {isCloud && status && (
            <div className="ml-auto text-right">
              <span
                className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                  status.online
                    ? 'bg-emerald-500/10 text-emerald-400'
                    : 'bg-orange-500/10 text-orange-400'
                }`}
              >
                {status.online ? 'Online' : 'Offline'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 2. Control panel & queue */}
      {isCloud && (
        <div
          className="glass-panel rounded-2xl p-6 border border-zinc-800/40 space-y-5"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
              <span>⚡</span> Cloud Controller
            </h3>
            <button
              onClick={handleManualSync}
              disabled={syncing || !status?.online}
              className="px-4 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-zinc-950 text-xs font-black transition-all active:scale-95 shadow-md shadow-sky-500/10"
            >
              {syncing ? '🔄 Syncing...' : '☁️ Sync Database Now'}
            </button>
          </div>

          {/* Auto sync switch */}
          <div className="flex items-center justify-between p-4 bg-zinc-950/40 border border-zinc-900 rounded-xl">
            <div>
              <div className="text-xs font-bold text-white">Automated Sync</div>
              <div className="text-[9px] text-zinc-500 mt-0.5">
                Automatically push edits to Firebase upon internet network restoration
              </div>
            </div>
            <button
              onClick={handleToggleAutoSync}
              className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all ${
                config.autoSync
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-zinc-850 text-zinc-500'
              }`}
            >
              {config.autoSync ? 'ACTIVE' : 'PAUSED'}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              {
                label: 'Queue Size',
                value: queueItems.length,
                color: queueItems.length > 0 ? '#f97316' : '#10b981',
              },
              {
                label: 'Network',
                value: status?.online ? 'Connected' : 'Offline',
                color: status?.online ? '#10b981' : '#f97316',
              },
              { label: 'Provider', value: 'FIREBASE', color: '#a855f7' },
            ].map(({ label, value, color }) => (
              <div
                key={label}
                className="p-3 rounded-xl bg-zinc-950/40 border border-zinc-900/60 text-center"
              >
                <div className="text-sm font-black" style={{ color }}>
                  {String(value)}
                </div>
                <div className="text-[8px] text-zinc-500 uppercase tracking-widest mt-1">
                  {label}
                </div>
              </div>
            ))}
          </div>

          {queueItems.length > 0 && (
            <div className="bg-zinc-950/40 p-4 rounded-xl border border-zinc-900/60">
              <span className="text-[9px] font-black text-orange-450 uppercase tracking-wider block mb-2">
                Pending Sync Actions ({queueItems.length})
              </span>
              <div className="max-h-24 overflow-y-auto space-y-1 pr-1 font-mono text-[9px]">
                {queueItems.map((item) => (
                  <div key={item} className="flex justify-between text-zinc-500 border-b border-zinc-900/30 pb-0.5">
                    <span>{item.split('-')[0]} update</span>
                    <span className="text-[8px]">{item.split('-')[1]}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Link form or unlink mode */}
      <div
        className="glass-panel rounded-2xl p-6"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <h3 className="text-sm font-bold text-zinc-300 uppercase tracking-wider mb-2 flex items-center gap-2">
          <span>🔐</span> Connection Settings
        </h3>

        {isLocal && !showCloudForm && (
          <div className="space-y-3">
            <p className="text-zinc-550 text-[11px] leading-relaxed">
              Connect database to a remote Firebase Realtime Database. Your data will sync across multiple web/mobile devices.
            </p>
            <button
              onClick={() => setShowCloudForm(true)}
              className="w-full py-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs font-bold hover:bg-sky-500/15 transition-all active:scale-95"
            >
              ☁️ Configure Firebase Cloud Storage →
            </button>
          </div>
        )}

        {showCloudForm && isLocal && (
          <div className="space-y-4 bg-zinc-950/40 p-4 rounded-xl border border-zinc-900/80">
            <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider pb-2 border-b border-zinc-900/40">
              Firebase Credentials Setup
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-[10px] text-zinc-500 font-semibold block">Email User</span>
                <input
                  type="email"
                  placeholder="name@domain.com"
                  value={cloudEmail}
                  onChange={(e) => setCloudEmail(e.target.value)}
                  className="input-field w-full text-xs py-2 px-3 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-300"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-zinc-500 font-semibold block">Password / Access Key</span>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={cloudPassword}
                  onChange={(e) => setCloudPassword(e.target.value)}
                  className="input-field w-full text-xs py-2 px-3 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-300"
                />
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] text-zinc-500 font-semibold block">Firebase Config JSON Object</span>
              <textarea
                placeholder='{"apiKey": "...", "databaseURL": "...", "projectId": "..."}'
                value={firebaseConfig}
                onChange={(e) => setFirebaseConfig(e.target.value)}
                className="input-field w-full text-xs h-24 font-mono p-3 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-300 outline-none"
              />
            </div>

            <div className="flex gap-2 pt-2 border-t border-zinc-900/40">
              <button
                onClick={() => setShowCloudForm(false)}
                className="flex-1 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 text-xs font-bold transition-all active:scale-95"
              >
                Cancel
              </button>
              <button
                onClick={handleCloudLogin}
                disabled={loggingIn}
                className="flex-1 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-zinc-950 text-xs font-black transition-all active:scale-95"
              >
                {loggingIn ? 'Connecting...' : 'Link Database'}
              </button>
            </div>
          </div>
        )}

        {isCloud && (
          <div className="space-y-3">
            <p className="text-zinc-550 text-[11px] leading-relaxed">
              Firebase sync session active. Disconnect cloud mode at any time. Your offline database copies will remain fully intact.
            </p>
            <button
              onClick={handleSwitchToLocal}
              className="w-full py-3 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 text-xs font-bold hover:bg-zinc-850 transition-all active:scale-95"
            >
              💾 Switch to Offline Only (Disconnect Firebase)
            </button>
          </div>
        )}
      </div>

      {/* 4. Logs summary */}
      <div
        className="glass-panel rounded-2xl p-6"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <h3 className="text-sm font-bold text-zinc-300 uppercase tracking-wider mb-4 flex items-center gap-2">
          <span>⚡</span> Live Sync logs
        </h3>

        <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
          {syncLogs.map((log) => (
            <div
              key={log.id}
              className="flex items-center justify-between text-[10px] border-b border-zinc-900/30 pb-1.5"
            >
              <div className="flex items-center gap-2">
                <span className={log.status === 'error' ? 'text-red-400' : 'text-emerald-400'}>
                  {log.status === 'error' ? '●' : '○'}
                </span>
                <span className="text-zinc-300 font-medium">{log.event}</span>
              </div>
              <span className="text-zinc-550 font-mono">{log.timestamp}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
