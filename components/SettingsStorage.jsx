import React, { useState, useEffect } from 'react'
import { dbInstance } from '../services/db.js'
import { storageService } from '../services/storageService.js'
import { nativeBridge } from '../services/native.js'
import toast from 'react-hot-toast'

export default function SettingsStorage({ hapticsEnabled }) {
  const [storageUsage, setStorageUsage] = useState('—')
  const [dbKeysCount, setDbKeysCount] = useState({})

  const loadStats = async () => {
    try {
      const usage = await storageService.getStorageUsage()
      setStorageUsage(usage)

      const stores = [
        'profile',
        'habits',
        'water',
        'weights',
        'sleep',
        'journal',
        'meals',
        'mealsLog',
        'customFoods',
        'recipes',
        'exercises',
        'groceries',
        'measurements',
        'steps',
      ]
      const counts = {}
      for (const s of stores) {
        try {
          const keys = await dbInstance.getKeys(s)
          counts[s] = keys.length
        } catch (_) {
          counts[s] = 0
        }
      }
      setDbKeysCount(counts)
    } catch (e) {
      console.warn('Failed to load storage diagnostics:', e)
    }
  }

  useEffect(() => {
    loadStats()
  }, [])

  const handleDeleteLocalData = () => {
    if (!confirm('⚠️ This will permanently delete ALL local data. This cannot be undone.')) return
    if (!confirm('Final confirmation: delete all FitOS data from this device?')) return

    ;(async () => {
      const stores = [
        'profile',
        'habits',
        'water',
        'weights',
        'sleep',
        'journal',
        'meals',
        'mealsLog',
        'customFoods',
        'recipes',
        'exercises',
        'groceries',
        'measurements',
        'steps',
        'syncQueue',
      ]
      for (const s of stores) {
        try {
          await dbInstance.clear(s)
        } catch (_) {
          /* empty */
        }
      }
      localStorage.clear()
      toast.success('All local data deleted. Reload the app to start fresh.')
      if (hapticsEnabled) nativeBridge.triggerHaptic('warning')
      setTimeout(() => {
        window.location.reload()
      }, 1500)
    })()
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* DB capacity diagnostics */}
      <div className="glass-panel rounded-2xl p-5 border border-zinc-800/40 flex items-center justify-between relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-full blur-3xl pointer-events-none" />
        <div>
          <div className="text-xs font-bold text-zinc-200">💽 Local Storage Capacity</div>
          <div className="text-[10px] text-zinc-500 mt-0.5">
            IndexedDB state + config properties occupied space.
          </div>
        </div>
        <div className="text-right">
          <span className="text-xl font-black text-orange-400">{storageUsage} MB</span>
          <span className="text-[9px] text-zinc-650 block">Offline Cached</span>
        </div>
      </div>

      {/* Database Store Index Card */}
      <div
        className="glass-panel rounded-2xl p-6"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-1 flex items-center gap-2">
          <span>📊</span> Database Schema Registry
        </h3>
        <p className="text-[11px] text-zinc-500 mb-4">
          Details of records indexed inside local IndexedDB storage.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {Object.entries(dbKeysCount).map(([storeName, count]) => (
            <div
              key={storeName}
              className="p-3 rounded-xl bg-zinc-950/40 border border-zinc-900/60 flex flex-col justify-between"
            >
              <span className="text-[10px] text-zinc-400 font-bold font-mono truncate">
                {storeName}
              </span>
              <div className="flex items-baseline justify-between mt-2 pt-2 border-t border-zinc-900/40">
                <span className="text-[8px] text-zinc-600 font-bold uppercase">Records</span>
                <span className="text-xs font-mono font-black text-white">{count}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Danger Zone */}
      <div className="glass-panel rounded-2xl p-5 border border-red-500/10 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-red-400 uppercase tracking-wider">Danger Zone</h3>
          <p className="text-[10px] text-zinc-600 mt-0.5">
            Permanently removes all database tables, preferences, credentials, and local settings.
          </p>
        </div>
        <button
          onClick={handleDeleteLocalData}
          className="w-full py-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-sm font-bold hover:bg-red-500/20 active:scale-95 transition-all"
        >
          🗑️ WIPE LOCAL DATABASES & CACHES
        </button>
      </div>
    </div>
  )
}
