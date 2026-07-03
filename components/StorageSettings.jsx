/**
 * StorageSettings — Settings panel for Storage Mode & Cloud Sync management.
 * Provides selection of Firebase cloud sync, credentials input, auto-sync options,
 * sync queue visibility, live sync logs, and CSV/PDF export options.
 */
import { useState, useEffect } from 'react'

import toast from 'react-hot-toast'

import { dbInstance } from '../services/db.js'
import { nativeBridge } from '../services/native.js'
import { getConfig, setConfig, STORAGE_MODES } from '../services/storageConfig.js'
import { storageService } from '../services/storageService.js'

import { exportStoreToCSV, generatePDFReport } from '../utils/export.js'

export default function StorageSettings() {
  const [config, setLocalConfig] = useState(getConfig)
  const [status, setStatus] = useState(null)
  const [storageUsage, setStorageUsage] = useState('—')

  // Firebase credential states
  const [cloudEmail, setCloudEmail] = useState('')
  const [cloudPassword, setCloudPassword] = useState('')
  const [firebaseConfig, setFirebaseConfig] = useState(() => localStorage.getItem('fitos_firebase_config') || '')

  const [loggingIn, setLoggingIn] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [showCloudForm, setShowCloudForm] = useState(false)

  // Queue items state
  const [queueItems, setQueueItems] = useState([])

  // Sync logs state
  const [syncLogs, setSyncLogs] = useState(() => {
    const saved = localStorage.getItem('fitos_sync_logs')
    return saved ? JSON.parse(saved) : [
      { id: '1', event: 'System initialized offline storage', timestamp: new Date().toLocaleTimeString(), status: 'success' }
    ]
  })

  // Selected CSV export store
  const [csvStore, setCsvStore] = useState('weights')

  // Update local state when config changes elsewhere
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
    storageService.getStorageUsage().then(setStorageUsage)
    return unsub
  }, [])

  // Persist sync logs helper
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

  const handleSwitchToLocal = async () => {
    if (config.mode === STORAGE_MODES.LOCAL) return
    if (!confirm('Switch to Local Only? Cloud sync will be paused. Your data stays on device.'))
      return
    await storageService.logoutCloud()
    setLocalConfig(getConfig())
    addLog('Switched to local-only mode')
    toast.success('💾 Switched to Local Only mode.')
    nativeBridge.triggerHaptic('success')
  }

  const handleSwitchToCloud = () => {
    setShowCloudForm(true)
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
        nativeBridge.triggerHaptic('success')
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

  const handleExportCSV = async () => {
    try {
      await exportStoreToCSV(csvStore)
      toast.success(`CSV export for ${csvStore} downloaded successfully!`)
      nativeBridge.triggerHaptic('success')
    } catch (err) {
      toast.error(err.message)
    }
  }

  const handleExportPDF = async () => {
    try {
      await generatePDFReport()
      toast.success('PDF Report window opened! Press Ctrl+P to save.')
      nativeBridge.triggerHaptic('success')
    } catch (err) {
      toast.error(err.message)
    }
  }

  const handleExportJSON = async () => {
    try {
      const stores = [
        'profile', 'habits', 'water', 'weights', 'sleep', 'journal',
        'meals', 'mealsLog', 'customFoods', 'recipes', 'exercises',
        'groceries', 'measurements', 'steps'
      ]
      const backup = { version: 2, exportedAt: new Date().toISOString() }
      for (const s of stores) {
        backup[s] = await dbInstance.getAsObjectMap(s)
      }
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `fitos-backup-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('📦 JSON backup downloaded.')
      nativeBridge.triggerHaptic('success')
    } catch (e) {
      toast.error('Export failed: ' + e.message)
    }
  }

  const handleDeleteLocalData = () => {
    if (!confirm('⚠️ This will permanently delete ALL local data. This cannot be undone.')) return
    if (!confirm('Final confirmation: delete all FitOS data from this device?')) return
      ; (async () => {
        const stores = [
          'profile', 'habits', 'water', 'weights', 'sleep', 'journal',
          'meals', 'mealsLog', 'customFoods', 'recipes', 'exercises',
          'groceries', 'measurements', 'steps', 'syncQueue'
        ]
        for (const s of stores) {
          try { await dbInstance.clear(s) } catch (_) { /* empty */ }
        }
        localStorage.clear()
        toast.success('All local data deleted. Reload to start fresh.')
        nativeBridge.triggerHaptic('warning')
      })()
  }

  const isCloud = config.mode === STORAGE_MODES.CLOUD
  const isLocal = config.mode === STORAGE_MODES.LOCAL

  return (
    <div className="space-y-5">
      {/* Current Mode Card */}
      <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
          Current Storage Mode
        </h3>
        <div
          className={`flex items-center gap-3 p-4 rounded-xl border-2 ${isLocal ? 'border-orange-500/30 bg-orange-500/5' : 'border-sky-500/30 bg-sky-500/5'
            }`}
        >
          <span className="text-2xl">{isLocal ? '💾' : '☁️'}</span>
          <div>
            <div className="text-sm font-black text-white">
              {isLocal ? 'Local Only' : 'Firebase Cloud Sync Active'}
            </div>
            <div className="text-[10px] text-zinc-500 mt-0.5">
              {isLocal
                ? 'All data stored securely on this device. No cloud backup active.'
                : 'Synchronized via Firebase Realtime Database. Auto backup enabled.'}
            </div>
          </div>
          {isCloud && status && (
            <div className="ml-auto text-right">
              <div
                className={`text-[9px] font-bold px-2 py-0.5 rounded-lg ${status.online
                  ? 'bg-emerald-500/10 text-emerald-400'
                  : 'bg-orange-500/10 text-orange-400'
                  }`}
              >
                {status.online ? 'Online' : 'Offline'}
              </div>
              {status.lastSync && (
                <div className="text-[8px] text-zinc-600 mt-1">
                  Last sync:{' '}
                  {new Date(status.lastSync).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Cloud Configuration Options */}
      {isCloud && (
        <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Sync Control Panel</h3>
            <div className="flex gap-2">
              <button
                onClick={handleManualSync}
                disabled={syncing || !status?.online}
                className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-zinc-950 text-xs font-black active:scale-95 transition-all"
              >
                {syncing ? '🔄 Syncing...' : '☁️ Sync Now'}
              </button>
            </div>
          </div>

          {/* Auto Sync Toggle */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-950/40 border border-zinc-900">
            <div>
              <div className="text-xs font-bold text-zinc-200">Auto-Sync on Changes</div>
              <div className="text-[10px] text-zinc-500 mt-0.5">Automatically upload changes to Firebase when online</div>
            </div>
            <button
              onClick={handleToggleAutoSync}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${config.autoSync ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-zinc-800 text-zinc-500'
                }`}
            >
              {config.autoSync ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              {
                label: 'Pending Queue',
                value: queueItems.length,
                color: queueItems.length > 0 ? '#f97316' : '#10b981',
              },
              {
                label: 'Connection Status',
                value: status?.online ? 'Online' : 'Offline',
                color: status?.online ? '#10b981' : '#f97316',
              },
              { label: 'Active Provider', value: 'FIREBASE', color: '#a855f7' },
            ].map(({ label, value, color }) => (
              <div
                key={label}
                className="p-3 rounded-xl bg-zinc-950/40 border border-zinc-900 text-center"
              >
                <div className="text-sm font-black" style={{ color }}>
                  {String(value)}
                </div>
                <div className="text-[9px] text-zinc-500 uppercase tracking-wider mt-0.5">
                  {label}
                </div>
              </div>
            ))}
          </div>

          {/* Pending Queue Items List */}
          {queueItems.length > 0 && (
            <div className="space-y-1 bg-zinc-950/60 p-3 rounded-xl border border-zinc-900">
              <div className="text-[9px] font-black text-orange-400 uppercase tracking-widest mb-1">
                Pending Sync Actions
              </div>
              <div className="max-h-24 overflow-y-auto text-[10px] space-y-1">
                {queueItems.map((item) => (
                  <div key={item} className="flex justify-between text-zinc-500">
                    <span>{item.split('-')[0]} table update</span>
                    <span className="text-[8px]">{item.split('-')[1]}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Switch Mode / Provider Selection Form */}
      <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 space-y-3">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-1">
          Cloud Integration
        </h3>

        {isLocal && !showCloudForm && (
          <div className="space-y-2">
            <p className="text-zinc-500 text-xs">
              Connect to your Firebase database to sync data securely.
            </p>
            <button
              onClick={handleSwitchToCloud}
              className="w-full py-2.5 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 text-sm font-bold hover:bg-sky-500/15 active:scale-95 transition-all"
            >
              ☁️ Configure Firebase Cloud Storage →
            </button>
          </div>
        )}

        {showCloudForm && isLocal && (
          <div className="space-y-3 bg-zinc-950/40 p-4 rounded-xl border border-zinc-900">
            <div className="text-[9px] text-zinc-400 font-bold uppercase tracking-wider mb-1">
              Firebase Realtime Database Setup
            </div>

            <div className="space-y-2">
              <input
                className="input-field w-full text-xs"
                type="email"
                placeholder="Database email user"
                value={cloudEmail}
                onChange={(e) => setCloudEmail(e.target.value)}
              />
              <input
                className="input-field w-full text-xs"
                type="password"
                placeholder="Sync access key / password"
                value={cloudPassword}
                onChange={(e) => setCloudPassword(e.target.value)}
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-zinc-900">
              <div className="text-[9px] text-zinc-500 font-bold uppercase">Firebase Configuration JSON</div>
              <textarea
                className="input-field w-full text-xs h-24 font-mono"
                placeholder='{"apiKey": "...", "databaseURL": "...", "projectId": "..."}'
                value={firebaseConfig}
                onChange={(e) => setFirebaseConfig(e.target.value)}
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setShowCloudForm(false)}
                className="flex-1 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                onClick={handleCloudLogin}
                disabled={loggingIn}
                className="flex-1 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-zinc-950 text-xs font-black active:scale-95 transition-all"
              >
                {loggingIn ? 'Connecting...' : 'Link Firebase Cloud'}
              </button>
            </div>
          </div>
        )}

        {isCloud && (
          <div className="space-y-2">
            <p className="text-zinc-500 text-xs">
              Firebase cloud connection active. You can switch to local only at any time to pause background cloud sync.
            </p>
            <button
              onClick={handleSwitchToLocal}
              className="w-full py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 text-sm font-bold hover:bg-zinc-800 active:scale-95 transition-all"
            >
              💾 Switch to Local Only (Disable Cloud)
            </button>
          </div>
        )}
      </div>

      {/* CSV / PDF Data Export Hub */}
      <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 space-y-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider">Data Export & Reports</h3>

        {/* CSV exporter */}
        <div className="flex flex-col gap-2 p-3 bg-zinc-950/40 border border-zinc-900 rounded-xl">
          <div className="text-xs font-bold text-zinc-200">📥 Export Specific Table (CSV)</div>
          <div className="flex gap-2 mt-1">
            <select
              className="flex-1 input-field bg-zinc-950 border-zinc-800 text-zinc-300 text-xs py-1.5 rounded-lg"
              value={csvStore}
              onChange={(e) => setCsvStore(e.target.value)}
            >
              <option value="weights">Weights Log</option>
              <option value="water">Water Log</option>
              <option value="sleep">Sleep Log</option>
              <option value="journal">Journal Logs</option>
              <option value="steps">Step Counter</option>
              <option value="mealsLog">Nutrition Log</option>
              <option value="groceries">Grocery List</option>
            </select>
            <button
              onClick={handleExportCSV}
              className="px-4 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-zinc-950 text-xs font-black transition-all"
            >
              Download CSV
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={handleExportPDF}
            className="flex flex-col items-center justify-center p-4 rounded-xl bg-zinc-950/40 border border-zinc-900 hover:bg-zinc-900/30 transition-all text-center"
          >
            <span className="text-2xl mb-1">📋</span>
            <div className="text-xs font-bold text-zinc-200">Generate Report</div>
            <div className="text-[8px] text-zinc-500 mt-0.5">Print-ready Weekly PDF Report</div>
          </button>

          <button
            onClick={handleExportJSON}
            className="flex flex-col items-center justify-center p-4 rounded-xl bg-zinc-950/40 border border-zinc-900 hover:bg-zinc-900/30 transition-all text-center"
          >
            <span className="text-2xl mb-1">📦</span>
            <div className="text-xs font-bold text-zinc-200">JSON Database</div>
            <div className="text-[8px] text-zinc-500 mt-0.5">Complete FitOS IndexedDB export</div>
          </button>
        </div>
      </div>

      {/* Sync Logs */}
      <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 space-y-2">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2">⚡ Live Storage Logs</h3>
        <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
          {syncLogs.map((log) => (
            <div key={log.id} className="flex items-center justify-between text-[10px] border-b border-zinc-900/40 pb-1">
              <div className="flex items-center gap-1.5">
                <span className={log.status === 'error' ? 'text-red-400' : 'text-emerald-400'}>
                  {log.status === 'error' ? '●' : '○'}
                </span>
                <span className="text-zinc-300 font-medium">{log.event}</span>
              </div>
              <span className="text-zinc-600 font-mono">{log.timestamp}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Diagnostics / storage info */}
      <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex items-center justify-between">
        <div>
          <div className="text-xs font-bold text-zinc-200">💽 Local Storage Used</div>
          <div className="text-[10px] text-zinc-500 mt-0.5">IndexedDB state + config properties</div>
        </div>
        <span className="text-sm font-black text-orange-400">{storageUsage} MB</span>
      </div>

      {/* Danger Zone */}
      <div className="glass-panel rounded-2xl p-5 border border-red-500/10 space-y-3">
        <h3 className="text-sm font-bold text-red-400 uppercase tracking-wider">Danger Zone</h3>
        <button
          onClick={handleDeleteLocalData}
          className="w-full py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-bold hover:bg-red-500/15 active:scale-95 transition-all"
        >
          🗑️ Delete All Local Data
        </button>
        <p className="text-[10px] text-zinc-600">
          Permanently removes all data from this device. Cannot be undone.
        </p>
      </div>
    </div>
  )
}
