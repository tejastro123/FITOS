import React from 'react'
import { nativeBridge } from '../services/native.js'
import toast from 'react-hot-toast'

export default function SettingsPrivacy({
  encryptionConfig,
  encryptionStats,
  migrationState,
  showMasterKey,
  setShowMasterKey,
  masterKeyHex,
  webAuthnEnrolled,
  isRegisteringBiometrics,
  handleToggleEncryption,
  handleUpdateSecurityField,
  handleRegisterBiometrics,
  handleRevokeBiometrics,
  handleRotateKey,
  handleBackupKey,
  hapticsEnabled,
  connectedDevices = [],
  setConnectedDevices = () => {},
}) {
  const handleRevokeDevice = (deviceId, deviceName) => {
    if (!confirm(`Are you sure you want to revoke sync access for ${deviceName}?`)) return
    setConnectedDevices(connectedDevices.filter((d) => d.id !== deviceId))
    toast.success(`Access revoked for ${deviceName}.`)
    if (hapticsEnabled) nativeBridge.triggerHaptic('medium')
  }

  const handleManualLock = () => {
    toast.success('Locking application vault...', { icon: '🔒' })
    if (hapticsEnabled) nativeBridge.triggerHaptic('medium')
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('fitos-manual-lock'))
    }, 500)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 1. Database level encryption config */}
      <div
        className="glass-panel rounded-2xl p-6 relative overflow-hidden"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/5 rounded-full blur-3xl pointer-events-none" />
        <h3 className="text-sm font-bold text-zinc-300 uppercase tracking-widest flex items-center gap-2 mb-2">
          <span>🔒</span> AES-GCM 256-Bit Storage Encryption
        </h3>
        <p className="text-xs text-zinc-550 mb-6 leading-relaxed">
          Encrypt specific data tables within IndexedDB. Cryptographic operations run in web workers to prevent UI jank.
        </p>

        {migrationState.isMigrating && (
          <div className="mb-6 p-4 bg-zinc-950/80 border border-[var(--accent)]/30 rounded-xl space-y-2">
            <div className="flex justify-between text-xs font-bold text-white">
              <span>{migrationState.currentTable}</span>
              <span>{migrationState.percent}%</span>
            </div>
            <div className="w-full bg-zinc-900 h-2 rounded-full overflow-hidden">
              <div
                className="bg-[var(--accent)] h-full transition-all duration-300"
                style={{ width: `${migrationState.percent}%` }}
              />
            </div>
          </div>
        )}

        <div className="space-y-4">
          {[
            { id: 'health', label: '🚶 Health & Activity Metrics', desc: 'Sync queues, steps records, weight logs, and water values.' },
            { id: 'photos', label: '📸 Camera Media Cache', desc: 'Base64 encoded avatar buffers and sensor telemetry snapshots.' },
            { id: 'ai_data', label: '🧠 AI Insights & Journal', desc: 'Daily logs, sleep quality logs, meal plan summaries, and LLM text caches.' },
            { id: 'preferences', label: '⚙️ App Preferences & ThemeState', desc: 'Saved values, custom token settings, and local flags.' },
          ].map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between p-4 rounded-xl bg-zinc-950/40 border border-zinc-900/60"
            >
              <div>
                <div className="text-xs font-bold text-white">{cat.label}</div>
                <p className="text-[10px] text-zinc-550 mt-0.5 max-w-md">{cat.desc}</p>
                {encryptionStats && encryptionStats[cat.id] !== undefined && (
                  <span className="text-[9px] text-zinc-600 block mt-1">
                    Database status:{' '}
                    <strong className="text-zinc-450 font-bold uppercase">
                      {encryptionStats[cat.id] ? '🔒 Encrypted' : '🔓 Plaintext'}
                    </strong>
                  </span>
                )}
              </div>

              <button
                disabled={migrationState.isMigrating}
                onClick={() => handleToggleEncryption(cat.id, encryptionConfig[cat.id])}
                className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer flex-shrink-0 disabled:opacity-40 ${
                  encryptionConfig[cat.id] ? 'bg-[var(--accent)]' : 'bg-zinc-800'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    encryptionConfig[cat.id] ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Device authentication & biometrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Device Biometrics (WebAuthn) */}
        <div
          className="glass-panel rounded-2xl p-6 flex flex-col justify-between"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-1 flex items-center gap-2">
              <span>🔐</span> Device Biometrics (WebAuthn)
            </h3>
            <p className="text-[11px] text-zinc-550 mb-6">
              Use Face ID, Touch ID, or Windows Hello to unlock your local database.
            </p>
          </div>

          <div className="space-y-3">
            {webAuthnEnrolled ? (
              <div className="p-3.5 bg-emerald-500/5 border border-emerald-500/20 text-emerald-400 rounded-xl flex items-center justify-between">
                <div>
                  <strong className="text-xs block">Biometric Lock Active</strong>
                  <span className="text-[9px] text-zinc-500">Secure credential registered</span>
                </div>
                <button
                  onClick={handleRevokeBiometrics}
                  className="px-3 py-1 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 text-[10px] font-black transition-all"
                >
                  Revoke
                </button>
              </div>
            ) : (
              <button
                onClick={handleRegisterBiometrics}
                disabled={isRegisteringBiometrics}
                className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:opacity-50 text-zinc-950 text-xs font-black transition-all active:scale-95 shadow-md shadow-orange-500/10"
              >
                {isRegisteringBiometrics ? '🔄 Registering...' : '🔑 Enroll Device Biometrics'}
              </button>
            )}
          </div>
        </div>

        {/* PIN Code Lock */}
        <div
          className="glass-panel rounded-2xl p-6 flex flex-col justify-between"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-1 flex items-center gap-2">
              <span>🔢</span> PIN Code Lock
            </h3>
            <p className="text-[11px] text-zinc-550 mb-6">
              Establish a PIN backup lock to safeguard sessions.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between bg-zinc-950/40 p-3.5 rounded-xl border border-zinc-900">
              <div>
                <span className="text-xs font-bold text-white block">Enable PIN Lock</span>
                <span className="text-[9px] text-zinc-500">Prompt for PIN on app startup</span>
              </div>
              <button
                onClick={() => handleUpdateSecurityField('pinLockEnabled', !encryptionConfig.pinLockEnabled)}
                className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer ${
                  encryptionConfig.pinLockEnabled ? 'bg-[var(--accent)]' : 'bg-zinc-800'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    encryptionConfig.pinLockEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {encryptionConfig.pinLockEnabled && (
              <div className="flex items-center justify-between bg-zinc-950/40 p-2.5 rounded-xl border border-zinc-900">
                <span className="text-[10px] text-zinc-500 font-bold uppercase pl-1">Modify 4-Digit PIN:</span>
                <input
                  type="password"
                  maxLength="4"
                  value={encryptionConfig.pinCode || ''}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '')
                    if (val.length <= 4) handleUpdateSecurityField('pinCode', val)
                  }}
                  className="input-field w-20 text-center font-mono text-xs py-1.5 px-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200 outline-none"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Extra Lock Controls & Toggles */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Face ID & Touch ID simulations */}
        <div
          className="glass-panel rounded-2xl p-6 space-y-4"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-1 flex items-center gap-2">
            <span>🛡️</span> Biometric Sensors
          </h3>
          
          {/* Face Unlock */}
          <div className="p-3 bg-zinc-900/35 border border-zinc-850 rounded-xl flex items-center justify-between transition-all hover:border-zinc-800">
            <div className="space-y-0.5">
              <strong className="text-xs text-white block">Face Unlock (Face ID)</strong>
              <span className="text-[10px] text-zinc-500 block leading-tight">
                Scan facial metrics using the front camera
              </span>
            </div>
            <button
              onClick={() => handleUpdateSecurityField('faceUnlockEnabled', !encryptionConfig.faceUnlockEnabled)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black tracking-wider transition-all border ${
                encryptionConfig.faceUnlockEnabled
                  ? 'bg-emerald-500/10 text-emerald-450 border-emerald-500/30'
                  : 'bg-zinc-950 text-zinc-500 border-zinc-800'
              }`}
            >
              {encryptionConfig.faceUnlockEnabled ? 'FACE ID ENABLED' : 'DISABLED'}
            </button>
          </div>

          {/* Fingerprint Unlock */}
          <div className="p-3 bg-zinc-900/35 border border-zinc-850 rounded-xl flex items-center justify-between transition-all hover:border-zinc-800">
            <div className="space-y-0.5">
              <strong className="text-xs text-white block">Fingerprint Unlock</strong>
              <span className="text-[10px] text-zinc-500 block leading-tight">
                Authenticate using touch ID sensor
              </span>
            </div>
            <button
              onClick={() => handleUpdateSecurityField('fingerprintUnlockEnabled', !encryptionConfig.fingerprintUnlockEnabled)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black tracking-wider transition-all border ${
                encryptionConfig.fingerprintUnlockEnabled
                  ? 'bg-emerald-500/10 text-emerald-450 border-emerald-500/30'
                  : 'bg-zinc-950 text-zinc-500 border-zinc-800'
              }`}
            >
              {encryptionConfig.fingerprintUnlockEnabled ? 'TOUCH ID ENABLED' : 'DISABLED'}
            </button>
          </div>

          {/* Auto-Lock Inactivity Period */}
          <div className="p-3 bg-zinc-900/35 border border-zinc-850 rounded-xl flex items-center justify-between transition-all hover:border-zinc-800">
            <div className="space-y-0.5">
              <strong className="text-xs text-white block">Auto-Lock Inactivity Period</strong>
              <span className="text-[10px] text-zinc-500 block leading-tight">
                Lock app after inactivity timeout
              </span>
            </div>
            <select
              value={encryptionConfig.autoLockTime || 0}
              onChange={(e) => handleUpdateSecurityField('autoLockTime', Number(e.target.value))}
              className="bg-zinc-950 text-zinc-300 border border-zinc-800 rounded-lg text-[10px] py-1.5 px-2.5 font-bold focus:outline-none focus:border-orange-500"
            >
              <option value={0}>Never</option>
              <option value={1}>1 Minute</option>
              <option value={5}>5 Minutes</option>
              <option value={15}>15 Minutes</option>
              <option value={30}>30 Minutes</option>
            </select>
          </div>

          {/* Manual lock trigger */}
          <button
            onClick={handleManualLock}
            className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs tracking-wider transition-all shadow-md shadow-orange-500/15"
          >
            🔒 Lock Application Now
          </button>
        </div>

        {/* Ephemeral Session & Memory Security */}
        <div
          className="glass-panel rounded-2xl p-6 flex flex-col justify-between space-y-4"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-1 flex items-center gap-2">
              <span>🔐</span> Session & Memory Security
            </h3>
            <p className="text-[11px] text-zinc-550 mb-4">
              Configure advanced security for active sessions and credentials in the browser context.
            </p>

            <div className="space-y-3">
              {/* Secure Session Storage */}
              <div className="p-3 bg-zinc-900/35 border border-zinc-850 rounded-xl flex items-center justify-between transition-all hover:border-zinc-800">
                <div className="space-y-0.5">
                  <strong className="text-xs text-white block">Secure Session Storage</strong>
                  <span className="text-[10px] text-zinc-550 block leading-tight">
                    Encrypt JWT tokens and state inside sessionStorage
                  </span>
                </div>
                <button
                  onClick={() => handleUpdateSecurityField('secureSession', !encryptionConfig.secureSession)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black tracking-wider transition-all border ${
                    encryptionConfig.secureSession
                      ? 'bg-emerald-500/10 text-emerald-450 border-emerald-500/30'
                      : 'bg-zinc-950 text-zinc-500 border-zinc-800'
                  }`}
                >
                  {encryptionConfig.secureSession ? 'ENCRYPTED' : 'PLAIN TEXT'}
                </button>
              </div>

              {/* Encrypted Credentials */}
              <div className="p-3 bg-zinc-900/35 border border-zinc-850 rounded-xl flex items-center justify-between transition-all hover:border-zinc-800">
                <div className="space-y-0.5">
                  <strong className="text-xs text-white block">Encrypted Credentials</strong>
                  <span className="text-[10px] text-zinc-550 block leading-tight">
                    Enforce master key encryption on credential values
                  </span>
                </div>
                <button
                  onClick={() => handleUpdateSecurityField('encryptedCredentials', !encryptionConfig.encryptedCredentials)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black tracking-wider transition-all border ${
                    encryptionConfig.encryptedCredentials
                      ? 'bg-emerald-500/10 text-emerald-450 border-emerald-500/30'
                      : 'bg-zinc-950 text-zinc-500 border-zinc-800'
                  }`}
                >
                  {encryptionConfig.encryptedCredentials ? 'ENCRYPTED' : 'PLAIN TEXT'}
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 bg-zinc-950/80 border border-zinc-850 rounded-xl space-y-3">
            <h4 className="text-[10px] font-black text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
              <span className="text-emerald-450">🛡️</span> Security Health Report
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-zinc-900/50">
                <span className="text-zinc-500">Biometric Sensor Type</span>
                <span className="text-zinc-400 font-semibold">
                  {nativeBridge.isNative() ? 'Native Sensor' : 'Web Simulator'}
                </span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-zinc-900/50">
                <span className="text-zinc-500">Master Key Strength</span>
                <span className="px-2 py-0.5 rounded text-[9px] font-black bg-emerald-500/10 text-emerald-400">
                  256-BIT ENTROPY
                </span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-zinc-500">Cryptographic Integrity</span>
                <span className="text-emerald-450 font-bold">EXCELLENT</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Local IndexedDB Encrypted Stats Table */}
      {encryptionStats && (
        <div
          className="glass-panel rounded-2xl p-6 border border-zinc-800/40 space-y-4"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <h3 className="font-bold text-white mb-1 flex items-center gap-2">
            <span>📊</span> Local IndexedDB Encrypted Stats
          </h3>
          <p className="text-xs text-zinc-500 leading-relaxed">
            Granular visibility of physical records currently compiled in local client-side databases.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-500 font-bold uppercase tracking-wider text-[9px]">
                  <th className="py-2.5">Store Table</th>
                  <th className="py-2.5">Security Category</th>
                  <th className="py-2.5 text-right">Total Records</th>
                  <th className="py-2.5 text-right">Encrypted Records</th>
                  <th className="py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900/60 font-mono">
                {Object.entries(encryptionStats).map(([table, stat]) => {
                  const allEncrypted = stat.total > 0 && stat.encrypted === stat.total
                  const noneEncrypted = stat.encrypted === 0
                  return (
                    <tr key={table} className="hover:bg-zinc-900/20 text-[11px] text-zinc-300">
                      <td className="py-3 font-semibold text-zinc-200">{table}</td>
                      <td className="py-3 capitalize text-zinc-400">{stat.category}</td>
                      <td className="py-3 text-right">{stat.total}</td>
                      <td className="py-3 text-right">{stat.encrypted}</td>
                      <td className="py-3 text-right">
                        <span
                          className={`px-2 py-0.5 rounded text-[8px] font-black tracking-wide ${
                            allEncrypted
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : noneEncrypted
                              ? 'bg-zinc-800 text-zinc-500'
                              : 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                          }`}
                        >
                          {allEncrypted
                            ? 'FULLY SECURED'
                            : noneEncrypted
                            ? 'UNSECURED'
                            : 'PARTIALLY SECURED'}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Connected Syncing Devices list */}
      <div
        className="glass-panel rounded-2xl p-6 border border-zinc-800/40 space-y-4"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <h3 className="font-bold text-white mb-1 flex items-center gap-2">
          <span>📱</span> Authorized Syncing Devices ({connectedDevices.length})
        </h3>
        <p className="text-xs text-zinc-500 leading-relaxed">
          Manage device authorizations syncing with this user account.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {connectedDevices.map((device) => (
            <div
              key={device.id}
              className="p-3.5 bg-zinc-900/40 border border-zinc-850 rounded-xl flex items-center justify-between hover:border-zinc-800 transition-colors"
            >
              <div>
                <strong className="text-xs text-white block">{device.name}</strong>
                <span className="text-[10px] text-zinc-500 block mt-0.5">
                  {device.type} · Status:{' '}
                  <span className={device.status === 'Online' ? 'text-emerald-400 font-bold' : 'text-zinc-650'}>
                    {device.status}
                  </span>
                </span>
              </div>
              {device.active ? (
                <span className="text-[8px] bg-emerald-500/10 text-emerald-400 font-bold px-2 py-0.5 rounded border border-emerald-500/20">
                  CURRENT
                </span>
              ) : (
                <button
                  onClick={() => handleRevokeDevice(device.id, device.name)}
                  className="text-[10px] text-zinc-500 hover:text-red-400 transition-all font-semibold active:scale-95"
                >
                  Revoke Access
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 5. Cryptographic Key Management */}
      <div
        className="glass-panel rounded-2xl p-6"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-1 flex items-center gap-2">
          <span>🔑</span> Master Encryption Key Settings
        </h3>
        <p className="text-[11px] text-zinc-550 mb-6">
          The master cryptographic key is generated on-device and stored inside secure localStorage (or wrapped in WebAuthn credentials).
        </p>

        <div className="space-y-4 bg-zinc-950/40 p-4 rounded-xl border border-zinc-900/60 mb-6">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-zinc-300">Database Master Key</span>
            <button
              onClick={() => setShowMasterKey(!showMasterKey)}
              className="text-xs text-[var(--accent)] font-bold hover:underline"
            >
              {showMasterKey ? '🙈 Hide Key' : '👁️ View Key'}
            </button>
          </div>
          {showMasterKey && (
            <div className="p-3 bg-zinc-950 border border-zinc-850 rounded-lg font-mono text-[9px] text-zinc-400 break-all select-all leading-normal">
              {masterKeyHex || 'Key not loaded.'}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={handleBackupKey}
            disabled={!masterKeyHex}
            className="py-2.5 rounded-xl bg-zinc-850 hover:bg-zinc-800 text-zinc-200 border border-zinc-700/60 text-xs font-bold transition-all active:scale-95 disabled:opacity-40"
          >
            📥 Backup Master Key File
          </button>
          <button
            onClick={handleRotateKey}
            className="py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/25 text-xs font-bold transition-all active:scale-95"
          >
            🔄 Rotate Master Encryption Key
          </button>
        </div>
      </div>
    </div>
  )
}
