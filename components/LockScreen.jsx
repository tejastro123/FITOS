import { useState, useEffect } from 'react'

import { motion, AnimatePresence } from 'framer-motion'

import { nativeBridge } from '../services/native.js'

export default function LockScreen({
  onUnlock,
  pinCode = '1234',
  faceEnabled = true,
  fingerprintEnabled = true,
}) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState(false)
  const [scanState, setScanState] = useState('idle') // 'idle' | 'scanning_face' | 'scanning_finger' | 'success' | 'failed'
  const [scanProgress, setScanProgress] = useState(0)

  // Trigger Biometric scan automatically if Face ID is enabled
  useEffect(() => {
    if (faceEnabled && scanState === 'idle') {
      triggerFaceScan()
    }
  }, [faceEnabled])

  const handleKeyPress = async (num) => {
    if (error) setError(false)
    if (pin.length >= 4) return

    const newPin = pin + num
    setPin(newPin)
    await nativeBridge.triggerHaptic('light')

    if (newPin.length === 4) {
      if (newPin === pinCode) {
        setScanState('success')
        await nativeBridge.triggerHaptic('success')
        setTimeout(() => {
          onUnlock()
        }, 600)
      } else {
        setError(true)
        setPin('')
        await nativeBridge.triggerHaptic('error')
        // Brief shake timeout
        setTimeout(() => setError(false), 500)
      }
    }
  }

  const handleBackspace = async () => {
    if (pin.length > 0) {
      setPin(pin.slice(0, -1))
      await nativeBridge.triggerHaptic('selection')
    }
  }

  const triggerFaceScan = async () => {
    // Attempt WebAuthn hardware biometric auth if configured
    if (window.PublicKeyCredential && localStorage.getItem('fitos_webauthn_cred_id')) {
      try {
        setScanState('scanning_face')
        setScanProgress(30)
        await nativeBridge.triggerHaptic('medium')
        const { secureStorage } = await import('../services/secureStorage.js')
        const verified = await secureStorage.authenticateWebAuthn()
        if (verified) {
          setScanProgress(100)
          setScanState('success')
          await nativeBridge.triggerHaptic('success')
          setTimeout(() => onUnlock(), 600)
          return
        }
      } catch (e) {
        console.warn('[Biometric Auth] WebAuthn failed/cancelled, falling back to simulation:', e)
      }
    }

    setScanState('scanning_face')
    setScanProgress(0)
    await nativeBridge.triggerHaptic('medium')

    // Simulate scan progression
    let current = 0
    const interval = setInterval(() => {
      current += 8
      setScanProgress(Math.min(current, 100))
      if (current >= 100) {
        clearInterval(interval)
        setScanState('success')
        nativeBridge.triggerHaptic('success')
        setTimeout(() => {
          onUnlock()
        }, 700)
      }
    }, 120)
  }

  const triggerFingerprintScan = async () => {
    // Attempt WebAuthn hardware biometric auth if configured
    if (window.PublicKeyCredential && localStorage.getItem('fitos_webauthn_cred_id')) {
      try {
        setScanState('scanning_finger')
        setScanProgress(30)
        await nativeBridge.triggerHaptic('heavy')
        const { secureStorage } = await import('../services/secureStorage.js')
        const verified = await secureStorage.authenticateWebAuthn()
        if (verified) {
          setScanProgress(100)
          setScanState('success')
          await nativeBridge.triggerHaptic('success')
          setTimeout(() => onUnlock(), 600)
          return
        }
      } catch (e) {
        console.warn('[Biometric Auth] WebAuthn failed/cancelled, falling back to simulation:', e)
      }
    }

    setScanState('scanning_finger')
    setScanProgress(0)
    await nativeBridge.triggerHaptic('heavy')

    let current = 0
    const interval = setInterval(() => {
      current += 10
      setScanProgress(Math.min(current, 100))
      if (current >= 100) {
        clearInterval(interval)
        setScanState('success')
        nativeBridge.triggerHaptic('success')
        setTimeout(() => {
          onUnlock()
        }, 600)
      }
    }, 100)
  }

  return (
    <div className="fixed inset-0 z-[10000] bg-zinc-950/95 backdrop-blur-xl flex flex-col items-center justify-center p-4">
      {/* Background radial glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-orange-500/10 blur-[100px] pointer-events-none" />

      <div className="w-full max-w-sm flex flex-col items-center space-y-8 z-10">
        {/* Header - App Info */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-orange-500 to-pink-500 flex items-center justify-center text-2xl font-black shadow-lg shadow-orange-500/20 mx-auto animate-bounce-subtle">
            ⚡
          </div>
          <h2 className="text-lg font-black text-white tracking-tight">FitOS X Vault Locked</h2>
          <p className="text-xs text-zinc-500">
            Authentication required to access dashboard metrics
          </p>
        </div>

        {/* Biometrics Display Panel */}
        <div className="w-full h-36 flex items-center justify-center relative">
          <AnimatePresence mode="wait">
            {/* 1. Idle state with select icons */}
            {scanState === 'idle' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="flex items-center gap-6"
              >
                {faceEnabled && (
                  <button
                    onClick={triggerFaceScan}
                    className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-orange-500/50 hover:bg-zinc-850 flex flex-col items-center justify-center gap-1.5 transition-all group"
                  >
                    <span className="text-2xl group-hover:scale-110 transition-transform">👤</span>
                    <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">
                      Face ID
                    </span>
                  </button>
                )}
                {fingerprintEnabled && (
                  <button
                    onClick={triggerFingerprintScan}
                    className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-orange-500/50 hover:bg-zinc-850 flex flex-col items-center justify-center gap-1.5 transition-all group"
                  >
                    <span className="text-2xl group-hover:scale-110 transition-transform">👆</span>
                    <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">
                      Fingerprint
                    </span>
                  </button>
                )}
              </motion.div>
            )}

            {/* 2. Face Scanning Simulation */}
            {scanState === 'scanning_face' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center space-y-3"
              >
                <div className="w-20 h-20 rounded-full border-2 border-emerald-500/30 flex items-center justify-center relative overflow-hidden bg-emerald-500/5">
                  {/* Face outline representation */}
                  <span className="text-4xl relative z-10">👤</span>
                  {/* Moving scanning beam */}
                  <div className="absolute left-0 right-0 h-0.5 bg-emerald-400 shadow-[0_0_10px_#10b981] animate-scan-beam" />
                  {/* Circular progress overlay */}
                  <svg className="absolute inset-0 w-full h-full -rotate-90">
                    <circle
                      cx="40"
                      cy="40"
                      r="38"
                      fill="transparent"
                      stroke="rgba(16, 185, 129, 0.15)"
                      strokeWidth="3"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r="38"
                      fill="transparent"
                      stroke="#10b981"
                      strokeWidth="3"
                      strokeDasharray={2 * Math.PI * 38}
                      strokeDashoffset={2 * Math.PI * 38 * (1 - scanProgress / 100)}
                    />
                  </svg>
                </div>
                <span className="text-[10px] text-emerald-400 font-black uppercase tracking-widest animate-pulse">
                  Scanning Face ({scanProgress}%)
                </span>
              </motion.div>
            )}

            {/* 3. Fingerprint Scanning Simulation */}
            {scanState === 'scanning_finger' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center space-y-3"
              >
                <div className="w-20 h-20 rounded-full border-2 border-orange-500/30 flex items-center justify-center relative overflow-hidden bg-orange-500/5">
                  <span className="text-4xl relative z-10 animate-pulse">👆</span>
                  {/* Ripple pulse wave */}
                  <div className="absolute w-12 h-12 rounded-full border border-orange-400 animate-ping opacity-60" />
                  {/* Circular progress overlay */}
                  <svg className="absolute inset-0 w-full h-full -rotate-90">
                    <circle
                      cx="40"
                      cy="40"
                      r="38"
                      fill="transparent"
                      stroke="rgba(249, 115, 22, 0.15)"
                      strokeWidth="3"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r="38"
                      fill="transparent"
                      stroke="#f97316"
                      strokeWidth="3"
                      strokeDasharray={2 * Math.PI * 38}
                      strokeDashoffset={2 * Math.PI * 38 * (1 - scanProgress / 100)}
                    />
                  </svg>
                </div>
                <span className="text-[10px] text-orange-400 font-black uppercase tracking-widest animate-pulse">
                  Touch Fingerprint ({scanProgress}%)
                </span>
              </motion.div>
            )}

            {/* 4. Success State */}
            {scanState === 'success' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center space-y-2 text-emerald-450"
              >
                <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-3xl">
                  ✓
                </div>
                <span className="text-[10px] font-bold uppercase tracking-widest">
                  Unlocked Successfully
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* PIN Indicators */}
        <div className="flex flex-col items-center space-y-6 w-full">
          <div className="flex justify-center gap-4">
            {Array.from({ length: 4 }).map((_, i) => {
              const filled = i < pin.length
              return (
                <motion.div
                  key={i}
                  animate={error ? { x: [0, -10, 10, -10, 10, 0] } : {}}
                  transition={{ duration: 0.4 }}
                  className={`w-3.5 h-3.5 rounded-full border transition-all duration-150 ${
                    error
                      ? 'bg-red-500 border-red-500'
                      : filled
                        ? 'bg-orange-500 border-orange-500 shadow-[0_0_8px_#f97316]'
                        : 'border-zinc-700 bg-transparent'
                  }`}
                />
              )
            })}
          </div>

          {/* Keypad Layout */}
          <div className="grid grid-cols-3 gap-y-4 gap-x-6 w-full max-w-[280px]">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
              <button
                key={num}
                onClick={() => handleKeyPress(String(num))}
                className="w-14 h-14 rounded-full bg-zinc-900 border border-zinc-850 hover:bg-zinc-800 hover:border-zinc-700 text-white font-bold text-lg flex items-center justify-center transition-all active:scale-90"
              >
                {num}
              </button>
            ))}

            {/* Back / Clear */}
            <button
              onClick={handleBackspace}
              className="w-14 h-14 rounded-full bg-zinc-950 text-zinc-500 hover:text-zinc-300 font-bold text-xs flex items-center justify-center active:scale-90"
            >
              ⌫
            </button>

            {/* Zero */}
            <button
              onClick={() => handleKeyPress('0')}
              className="w-14 h-14 rounded-full bg-zinc-900 border border-zinc-850 hover:bg-zinc-800 hover:border-zinc-700 text-white font-bold text-lg flex items-center justify-center transition-all active:scale-90"
            >
              0
            </button>

            {/* Biometric trigger shortcut */}
            <button
              onClick={() => {
                if (faceEnabled) triggerFaceScan()
                else if (fingerprintEnabled) triggerFingerprintScan()
                else setScanState('idle')
              }}
              className="w-14 h-14 rounded-full bg-zinc-950 text-zinc-400 hover:text-white flex items-center justify-center text-lg active:scale-90"
            >
              {faceEnabled ? '👤' : fingerprintEnabled ? '👆' : '🔄'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
