import { useState, useEffect } from 'react'

import { motion } from 'framer-motion'

import { todayKey } from '../store/useFitStore.js'

import { useJournal, useLogJournal } from '../hooks/useFitQuery.js'

const MOODS = ['😤', '😔', '😐', '🙂', '😊', '🤩']
const ENERGY = ['⚡ Drained', '🔋 Low', '💡 Okay', '⚡ Good', '🔥 High']

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100, damping: 15 } },
}

export default function Journal() {
  const { data: logs = [] } = useJournal()
  const { mutate: logJournal } = useLogJournal()

  const today = todayKey()
  const todayLog = logs.find((l) => l.date === today)

  const [mood, setMood] = useState(3)
  const [energy, setEnergy] = useState(2)
  const [notes, setNotes] = useState('')
  const [wins, setWins] = useState('')

  // Sync state if todayLog exists/loads
  useEffect(() => {
    if (todayLog) {
      setMood(todayLog.mood ?? 3)
      setEnergy(todayLog.energy ?? 2)
      setNotes(todayLog.notes || '')
      setWins(todayLog.wins || '')
    }
  }, [todayLog])

  const save = () => {
    const entry = { date: today, mood, energy, notes, wins, createdAt: Date.now() }
    logJournal(entry)
  }

  const streak7 = logs.slice(0, 7).length >= 7

  return (
    <motion.div className="space-y-6" variants={containerVariants} initial="hidden" animate="show">
      {/* Stats */}
      <motion.div className="grid grid-cols-2 md:grid-cols-4 gap-4" variants={itemVariants}>
        {[
          { icon: '📓', label: 'Total Entries', value: logs.length, sub: 'days journaled' },
          {
            icon: '😊',
            label: "Today's Mood",
            value: MOODS[mood] || '😐',
            sub: `${['Angry', 'Sad', 'Neutral', 'Good', 'Happy', 'Amazing'][mood] || 'Neutral'} mood`,
          },
          {
            icon: '⚡',
            label: "Today's Energy",
            value: (ENERGY[energy] || '💡 Okay').split(' ')[0],
            sub: (ENERGY[energy] || '💡 Okay').split(' ').slice(1).join(' '),
          },
          {
            icon: '🔥',
            label: 'Journal Streak',
            value: `${Math.min(logs.length, 7)} days`,
            sub: streak7 ? '🌟 7-day bonus!' : 'keep going!',
          },
        ].map(({ icon, label, value, sub }) => (
          <div key={label} className="stat-card">
            <div className="text-2xl mb-2">{icon}</div>
            <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
              {label}
            </div>
            <div className="text-xl font-black text-white mt-1">{value}</div>
            <div className="text-[10px] text-zinc-500 mt-0.5">{sub}</div>
          </div>
        ))}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's entry */}
        <motion.div
          className="glass-panel rounded-2xl p-6"
          variants={itemVariants}
          style={{ border: '1px solid rgba(249,115,22,0.15)' }}
        >
          <div className="flex justify-between items-center mb-5">
            <h3 className="font-bold text-white">📝 Today's Entry</h3>
            <span className="text-xs text-zinc-500">
              {new Date().toLocaleDateString('en', {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
              })}
            </span>
          </div>

          <div className="space-y-5">
            {/* Mood */}
            <div>
              <label className="text-xs text-zinc-400 font-semibold mb-2 block">
                How are you feeling?
              </label>
              <div className="flex gap-2">
                {MOODS.map((m, i) => (
                  <button
                    key={i}
                    onClick={() => setMood(i)}
                    className="mood-btn flex-1 text-xl transition-all"
                    style={
                      mood === i
                        ? {
                            background: 'rgba(249,115,22,0.15)',
                            border: '2px solid rgba(249,115,22,0.4)',
                            transform: 'scale(1.15)',
                          }
                        : {}
                    }
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* Energy */}
            <div>
              <label className="text-xs text-zinc-400 font-semibold mb-2 block">Energy Level</label>
              <div className="flex gap-1.5">
                {ENERGY.map((e, i) => (
                  <button
                    key={i}
                    onClick={() => setEnergy(i)}
                    className="flex-1 py-2 rounded-xl text-[10px] font-bold transition-all text-center"
                    style={
                      energy === i
                        ? {
                            background: 'rgba(249,115,22,0.15)',
                            border: '1px solid rgba(249,115,22,0.4)',
                            color: '#f97316',
                          }
                        : {
                            background: 'rgba(24,24,27,0.6)',
                            border: '1px solid rgba(63,63,70,0.4)',
                            color: '#71717a',
                          }
                    }
                  >
                    {e.split(' ')[0]}
                  </button>
                ))}
              </div>
              <div className="text-center text-xs text-zinc-500 mt-1">{ENERGY[energy]}</div>
            </div>

            {/* Wins */}
            <div>
              <label className="text-xs text-zinc-400 font-semibold mb-1.5 block">
                🏆 Today's Wins
              </label>
              <textarea
                value={wins}
                onChange={(e) => setWins(e.target.value)}
                placeholder="What went well today? Workouts, meals, habits..."
                className="input-field resize-none text-sm"
                style={{ height: '70px' }}
              />
            </div>

            {/* Notes */}
            <div>
              <label className="text-xs text-zinc-400 font-semibold mb-1.5 block">
                📝 Reflection Notes
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Energy levels, challenges, thoughts, tomorrow's plan..."
                className="input-field resize-none text-sm"
                style={{ height: '70px' }}
              />
            </div>

            <button onClick={save} className="btn-primary w-full">
              💾 Save Entry
            </button>
          </div>
        </motion.div>

        {/* Past entries */}
        <motion.div
          className="glass-panel rounded-2xl p-6"
          variants={itemVariants}
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <h3 className="font-bold text-white mb-5">📚 Past Entries</h3>
          {logs.length === 0 ? (
            <div className="text-center text-zinc-500 text-sm py-8">
              No entries yet. Start reflecting today!
            </div>
          ) : (
            <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
              {logs
                .slice()
                .reverse()
                .map((log, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-xl"
                    style={{
                      background: 'rgba(24,24,27,0.6)',
                      border: '1px solid rgba(63,63,70,0.4)',
                    }}
                  >
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-bold text-zinc-400">{log.date}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{MOODS[log.mood]}</span>
                        <span className="text-sm">{ENERGY[log.energy]?.split(' ')[0]}</span>
                      </div>
                    </div>
                    {log.wins && <p className="text-xs text-emerald-400 mb-1">🏆 {log.wins}</p>}
                    {log.notes && (
                      <p className="text-xs text-zinc-400 leading-relaxed">{log.notes}</p>
                    )}
                  </div>
                ))}
            </div>
          )}
        </motion.div>
      </div>
    </motion.div>
  )
}
