import React, { useState } from 'react'
import { dbInstance } from '../services/db.js'
import { nativeBridge } from '../services/native.js'
import { exportStoreToCSV, generatePDFReport } from '../utils/export.js'
import toast from 'react-hot-toast'

export default function SettingsBackup({ hapticsEnabled }) {
  const [exportCategories, setExportCategories] = useState({
    profile: true,
    nutrition: true,
    steps: true,
    weight: true,
    habits: true,
    water: true,
    sleep: true,
    journal: true,
  })

  const [restorePreview, setRestorePreview] = useState(null)
  const [restoreMergeMode, setRestoreMergeMode] = useState('merge') // 'merge' or 'overwrite'
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false)
  const [csvStore, setCsvStore] = useState('weights')

  const toggleCategory = (cat) => {
    setExportCategories((prev) => ({ ...prev, [cat]: !prev[cat] }))
  }

  // JSON Export Handler
  const handleExportJSON = async () => {
    try {
      const backupData = {}
      const storeMap = {
        profile: ['profile'],
        nutrition: ['mealsLog', 'customFoods', 'recipes'],
        steps: ['steps'],
        weight: ['weights', 'measurements'],
        habits: ['habits'],
        water: ['water'],
        sleep: ['sleep'],
        journal: ['journal'],
      }

      for (const [cat, stores] of Object.entries(storeMap)) {
        if (exportCategories[cat]) {
          for (const s of stores) {
            backupData[s] = await dbInstance.getAsObjectMap(s)
          }
        }
      }

      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `fitos_backup_${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Full JSON Backup downloaded!')
      if (hapticsEnabled) nativeBridge.triggerHaptic('success')
    } catch (e) {
      console.error('Backup JSON export failed:', e)
      toast.error('Failed to generate backup JSON.')
    }
  }

  // CSV Export Handler
  const handleExportCSV = async () => {
    try {
      await exportStoreToCSV(csvStore)
      toast.success(`CSV export for ${csvStore} complete!`)
      if (hapticsEnabled) nativeBridge.triggerHaptic('success')
    } catch (err) {
      toast.error(err.message || 'CSV export failed.')
    }
  }

  // PDF Report Handler
  const handleExportPDF = async () => {
    setIsGeneratingPDF(true)
    try {
      await generatePDFReport()
      toast.success('PDF Report window opened! Press Ctrl+P to save.')
      if (hapticsEnabled) nativeBridge.triggerHaptic('success')
    } catch (e) {
      console.error('PDF generation failed:', e)
      toast.error('Failed to generate PDF report.')
    } finally {
      setIsGeneratingPDF(false)
    }
  }

  // Restore file parsing
  const handleUploadRestoreFile = (event) => {
    const file = event.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async (e) => {
      try {
        const parsed = JSON.parse(e.target.result)
        const keys = Object.keys(parsed)
        const validStores = [
          'profile',
          'habits',
          'water',
          'weights',
          'sleep',
          'journal',
          'mealsLog',
          'steps',
        ]
        const matched = keys.filter((k) => validStores.includes(k))

        if (matched.length === 0) {
          toast.error('Invalid backup file structure.')
          return
        }

        const preview = {}
        matched.forEach((store) => {
          preview[store] = Object.keys(parsed[store] || {}).length
        })

        setRestorePreview({
          raw: parsed,
          stats: preview,
          fileName: file.name,
        })
        toast.success('Backup file validated!')
        if (hapticsEnabled) nativeBridge.triggerHaptic('success')
      } catch (err) {
        console.error('Validate restore file failed:', err)
        toast.error('Failed to parse backup JSON file.')
      }
    }
    reader.readAsText(file)
  }

  const handleCommitRestore = async () => {
    if (!restorePreview) return
    const tid = toast.loading('Restoring data...')
    try {
      const data = restorePreview.raw
      const stores = Object.keys(data)

      for (const storeName of stores) {
        if (restoreMergeMode === 'overwrite') {
          await dbInstance.clear(storeName)
        }
        for (const [k, v] of Object.entries(data[storeName])) {
          await dbInstance.put(storeName, k, v)
        }
      }

      setRestorePreview(null)
      toast.success('Database successfully restored!', { id: tid })
      if (hapticsEnabled) nativeBridge.triggerHaptic('success')
      setTimeout(() => {
        window.location.reload()
      }, 1000)
    } catch (e) {
      console.error('Commit restore failed:', e)
      toast.error('Failed to restore backup.', { id: tid })
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 1. Selective JSON backup */}
      <div
        className="glass-panel rounded-2xl p-6"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-1 flex items-center gap-2">
          <span>📦</span> JSON Backup Center
        </h3>
        <p className="text-[11px] text-zinc-500 mb-6">
          Export database logs into a single structured backup file.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {Object.entries(exportCategories).map(([cat, val]) => (
            <button
              key={cat}
              onClick={() => toggleCategory(cat)}
              className={`p-3 rounded-xl border text-center transition-all cursor-pointer capitalize active:scale-95 ${
                val
                  ? 'border-[var(--accent)] bg-[rgba(var(--accent-rgb),0.08)] text-[var(--accent)]'
                  : 'border-zinc-800/40 bg-zinc-900/40 text-zinc-500 hover:border-zinc-700/60'
              }`}
            >
              <span className="text-[10px] font-black">{cat}</span>
            </button>
          ))}
        </div>

        <button
          onClick={handleExportJSON}
          className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-400 text-zinc-950 text-xs font-black transition-all active:scale-95 shadow-md shadow-orange-500/10"
        >
          Download JSON Database Backup
        </button>
      </div>

      {/* 2. CSV Table Export & PDF Report generation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div
          className="glass-panel rounded-2xl p-6 flex flex-col justify-between"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-1 flex items-center gap-2">
              <span>📊</span> CSV Exporter
            </h3>
            <p className="text-[11px] text-zinc-500 mb-4">
              Export specific tables to CSV format for spreadsheets.
            </p>
          </div>

          <div className="flex gap-2">
            <select
              className="flex-1 input-field bg-zinc-950 border-zinc-800 text-zinc-300 text-xs py-2 px-3 rounded-xl outline-none"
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
              className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold transition-all active:scale-95"
            >
              Export
            </button>
          </div>
        </div>

        <div
          className="glass-panel rounded-2xl p-6 flex flex-col justify-between"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-1 flex items-center gap-2">
              <span>📋</span> Executive Report
            </h3>
            <p className="text-[11px] text-zinc-500 mb-4">
              Compile a print-ready weekly health assessment PDF report.
            </p>
          </div>

          <button
            onClick={handleExportPDF}
            disabled={isGeneratingPDF}
            className="w-full py-2.5 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs font-bold hover:bg-sky-500/15 active:scale-95 transition-all"
          >
            {isGeneratingPDF ? '🔄 Compiling PDF...' : 'Generate PDF Summary Report'}
          </button>
        </div>
      </div>

      {/* 3. Restore Database Center */}
      <div
        className="glass-panel rounded-2xl p-6"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-1 flex items-center gap-2">
          <span>🔄</span> Restore Database Backup
        </h3>
        <p className="text-[11px] text-zinc-500 mb-6">
          Upload a previously exported `.json` file to restore your profile history and metric logs.
        </p>

        {!restorePreview ? (
          <div className="border border-dashed border-zinc-850 hover:border-zinc-700 transition-all rounded-xl p-6 text-center cursor-pointer relative bg-zinc-950/20">
            <input
              type="file"
              accept=".json"
              onChange={handleUploadRestoreFile}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            <span className="text-2xl mb-1 block">📥</span>
            <span className="text-xs font-bold text-zinc-300 block">Click to upload JSON file</span>
            <span className="text-[9px] text-zinc-500 block mt-1">Accepts valid `.json` database backups</span>
          </div>
        ) : (
          <div className="space-y-4 bg-zinc-950/40 p-4 rounded-xl border border-zinc-900">
            <div className="flex justify-between items-center pb-2 border-b border-zinc-900/60">
              <div>
                <div className="text-xs font-bold text-white">Selected: {restorePreview.fileName}</div>
                <span className="text-[9px] text-zinc-500">Validation passed</span>
              </div>
              <button
                onClick={() => setRestorePreview(null)}
                className="text-xs text-zinc-500 hover:text-zinc-350"
              >
                Clear
              </button>
            </div>

            {/* Preview counts */}
            <div className="grid grid-cols-2 gap-2 text-[10px] py-1">
              {Object.entries(restorePreview.stats).map(([storeName, count]) => (
                <div key={storeName} className="flex justify-between text-zinc-400">
                  <span>{storeName}:</span>
                  <span className="font-mono font-bold text-white">{count} items</span>
                </div>
              ))}
            </div>

            {/* Merge options */}
            <div className="flex items-center gap-3 pt-3 border-t border-zinc-900/60">
              <label className="text-xs text-zinc-400 font-semibold">Restore Strategy:</label>
              <div className="flex bg-zinc-950 p-0.5 rounded-lg border border-zinc-900">
                <button
                  onClick={() => setRestoreMergeMode('merge')}
                  className={`px-3 py-1 rounded text-[10px] font-bold transition-all ${
                    restoreMergeMode === 'merge' ? 'bg-zinc-800 text-white' : 'text-zinc-500'
                  }`}
                >
                  Merge
                </button>
                <button
                  onClick={() => setRestoreMergeMode('overwrite')}
                  className={`px-3 py-1 rounded text-[10px] font-bold transition-all ${
                    restoreMergeMode === 'overwrite' ? 'bg-red-500/10 text-red-400' : 'text-zinc-500'
                  }`}
                >
                  Overwrite
                </button>
              </div>
            </div>

            <button
              onClick={handleCommitRestore}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-black transition-all active:scale-95 shadow-md shadow-emerald-500/10"
            >
              Commit Database Restore (Reloads App)
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
