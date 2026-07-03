import { useState, useEffect, useCallback } from 'react'

import toast from 'react-hot-toast'

import { motion, AnimatePresence } from 'framer-motion'

import { storageService } from '../services/storageService.js'

export default function OfflineBanner() {
  const [status, setStatus] = useState(null)
  const [syncing, setSyncing] = useState(false)
  const [justSynced, setJustSynced] = useState(false)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    const unsub = storageService.subscribe(setStatus)
    return unsub
  }, [])

  const handleManualSync = useCallback(async () => {
    if (syncing) return
    setSyncing(true)
    const tid = toast.loading('☁️ Syncing to cloud...')
    try {
      const result = await storageService.sync()
      if (result.ok) {
        toast.success('☁️ Sync complete.', { id: tid })
        setJustSynced(true)
        setTimeout(() => setJustSynced(false), 4000)
      } else {
        toast.error(result.message || 'Sync failed.', { id: tid })
      }
    } catch (e) {
      toast.error('Sync error: ' + e.message, { id: tid })
    } finally {
      setSyncing(false)
    }
  }, [syncing])

  if (!status) return null

  // ── LOCAL MODE ────────────────────────────────────────────────────────────────
  // Quiet indicator — no sync button, just "saved at HH:MM"
  if (status.mode === 'local') {
    return (
      <div className="fixed bottom-24 md:bottom-4 right-4 z-[200] pointer-events-none">
        <div className="flex items-center gap-1.5 bg-zinc-950/80 border border-zinc-900 rounded-xl px-3 py-1.5 backdrop-blur-md">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span className="text-[10px] font-bold text-zinc-500 select-none">
            💾 Saved locally · {status.lastSave}
          </span>
        </div>
      </div>
    )
  }

  // ── CLOUD MODE ────────────────────────────────────────────────────────────────
  const offline = !status.online
  const pending = status.pending || 0

  // Nothing to show if cloud + online + no pending + not just synced
  if (!offline && pending === 0 && !justSynced) return null

  return (
    <AnimatePresence>
      <motion.div
        key="cloud-banner"
        initial={{ opacity: 0, y: -44 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -44 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        className="fixed top-3 left-1/2 -translate-x-1/2 z-[200] max-w-sm w-full px-3"
      >
        <div
          className={`rounded-2xl border px-4 py-2.5 flex items-center justify-between gap-3 backdrop-blur-xl shadow-2xl cursor-pointer transition-all ${
            offline
              ? 'bg-zinc-900/90 border-orange-500/25'
              : justSynced
                ? 'bg-zinc-900/90 border-emerald-500/25'
                : 'bg-zinc-900/90 border-sky-500/20'
          }`}
          onClick={() => offline && setExpanded((e) => !e)}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`w-2 h-2 rounded-full flex-shrink-0 ${
                offline
                  ? 'bg-orange-500 animate-pulse'
                  : syncing
                    ? 'bg-sky-400 animate-pulse'
                    : justSynced
                      ? 'bg-emerald-500'
                      : 'bg-sky-400'
              }`}
            />
            <div>
              <p className="text-xs font-bold text-white leading-none">
                {offline
                  ? `📵 Offline · ${pending} queued`
                  : syncing
                    ? '🔄 Syncing...'
                    : justSynced
                      ? '✅ Sync complete'
                      : `☁️ ${pending} change${pending !== 1 ? 's' : ''} pending`}
              </p>
              <p className="text-[9px] text-zinc-500 mt-0.5">
                {offline
                  ? 'Will sync automatically when internet returns.'
                  : syncing
                    ? 'Uploading queued data to cloud...'
                    : justSynced
                      ? 'All data backed up to cloud.'
                      : `Last sync: ${status.lastSync ? new Date(status.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'never'}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {!offline && !syncing && pending > 0 && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  handleManualSync()
                }}
                className="px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-zinc-950 text-[10px] font-black active:scale-95 transition-all"
              >
                Sync Now
              </button>
            )}
            {syncing && (
              <div className="w-4 h-4 border-2 border-sky-400 border-t-transparent rounded-full animate-spin" />
            )}
          </div>
        </div>

        {/* Expanded: offline details */}
        <AnimatePresence>
          {expanded && offline && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-1 rounded-xl bg-zinc-950/90 border border-orange-500/10 p-3 backdrop-blur-xl overflow-hidden"
            >
              <h4 className="text-[10px] font-black text-orange-400 uppercase tracking-widest mb-2">
                Works Offline
              </h4>
              <div className="grid grid-cols-2 gap-1 text-[9px] text-zinc-400">
                {[
                  'Nutrition',
                  'Workouts',
                  'Habits',
                  'Weight',
                  'Sleep',
                  'Water',
                  'Steps',
                  'Analytics',
                ].map((f) => (
                  <span key={f}>✅ {f}</span>
                ))}
              </div>
              <p className="text-[9px] text-zinc-600 mt-2">
                {pending} change{pending !== 1 ? 's' : ''} queued. Auto-syncs on reconnect.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </AnimatePresence>
  )
}
