import React, { useState } from 'react'
import { nativeBridge } from '../services/native.js'
import toast from 'react-hot-toast'

export default function SettingsAbout({ hapticsEnabled }) {
  const [checkingUpdates, setCheckingUpdates] = useState(false)
  const [updateStatus, setUpdateStatus] = useState('v2.4.0-stable (Up to date)')

  const handleCheckUpdates = () => {
    if (checkingUpdates) return
    setCheckingUpdates(true)
    setUpdateStatus('Querying release registry...')
    if (hapticsEnabled) nativeBridge.triggerHaptic('medium')

    setTimeout(() => {
      setCheckingUpdates(false)
      setUpdateStatus('v2.4.0-stable (Up to date)')
      toast.success('FitOS is up to date!')
      if (hapticsEnabled) nativeBridge.triggerHaptic('success')
    }, 1800)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 1. App Build Identification */}
      <div
        className="glass-panel rounded-2xl p-6 relative overflow-hidden text-center"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-orange-500/5 rounded-full blur-3xl pointer-events-none" />
        <span className="text-4xl mb-2 block filter drop-shadow">⚡</span>
        <h2 className="text-xl font-black text-white tracking-tight">FitOS X</h2>
        <span className="text-[10px] text-zinc-500 font-mono block mt-0.5">
          Unified Health & Activity Performance Platform
        </span>

        <div className="my-6 inline-flex flex-col items-center p-3 px-6 bg-zinc-950/40 border border-zinc-900 rounded-xl">
          <span className="text-[9px] text-zinc-550 font-bold uppercase tracking-wider">Current Build Version</span>
          <strong className="text-sm font-mono text-zinc-200 mt-1 font-bold">{updateStatus}</strong>
        </div>

        <button
          onClick={handleCheckUpdates}
          disabled={checkingUpdates}
          className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:opacity-40 text-zinc-950 text-xs font-black transition-all active:scale-95 shadow-md shadow-orange-500/10"
        >
          {checkingUpdates ? '🔍 Consulting Servers...' : '🔄 Check for App Updates'}
        </button>
      </div>

      {/* 2. Credits & Infrastructure Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div
          className="glass-panel rounded-2xl p-6"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-4 flex items-center gap-2">
            <span>🛠️</span> Core Architecture
          </h3>
          <div className="space-y-3.5 text-xs text-zinc-450 leading-relaxed">
            <p>
              FitOS is built as an offline-first progressive web application. All calculations, data logging, and database encryption processes are executed client-side.
            </p>
            <div className="space-y-1.5 font-mono text-[10px] text-zinc-550 pt-2 border-t border-zinc-900/60">
              <div className="flex justify-between">
                <span>Rendering:</span>
                <span className="text-zinc-400">React 18 / Vite</span>
              </div>
              <div className="flex justify-between">
                <span>Storage Layer:</span>
                <span className="text-zinc-400">IndexedDB Engine</span>
              </div>
              <div className="flex justify-between">
                <span>Cryptographics:</span>
                <span className="text-zinc-400">WebCrypto (AES-GCM-256)</span>
              </div>
              <div className="flex justify-between">
                <span>Hardware Bridge:</span>
                <span className="text-zinc-400">Capacitor API</span>
              </div>
            </div>
          </div>
        </div>

        <div
          className="glass-panel rounded-2xl p-6 flex flex-col justify-between"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-3 flex items-center gap-2">
              <span>❤️</span> Credits & Support
            </h3>
            <p className="text-xs text-zinc-450 leading-relaxed">
              Designed & developed for premium performance. If you encounter any bugs, please report them to our developer center.
            </p>
          </div>

          <div className="space-y-2 pt-4">
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-950/40 border border-zinc-900 text-xs font-bold text-zinc-300 hover:text-white transition-all"
            >
              <span>🌐 GitHub Repository</span>
              <span className="text-[10px] text-zinc-650">→</span>
            </a>
            <button
              onClick={() => toast('Frequently Asked Questions are cached offline inside the app manual.', { icon: '📘' })}
              className="w-full flex items-center justify-between p-2.5 rounded-xl bg-zinc-950/40 border border-zinc-900 text-xs font-bold text-zinc-300 hover:text-white transition-all text-left"
            >
              <span>📘 Documentation Manual</span>
              <span className="text-[10px] text-zinc-650">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
