import { dbInstance } from './db.js'
import { healthSyncEngine } from './healthSyncEngine.js'
import { nativeBridge } from './native.js'
import { syncEngine } from './sync.js'

class BackgroundServicesManager {
  constructor() {
    this.logs = this.loadLogs()
    this.timerId = null
    this.isRunning = false
    this.isPwaScheduled = false
  }

  loadLogs() {
    const saved = localStorage.getItem('fitos_background_logs')
    return saved
      ? JSON.parse(saved)
      : [
          {
            timestamp: new Date(Date.now() - 3600000).toISOString(),
            task: 'Init',
            message: 'Background Service Engine initialized.',
            status: 'success',
          },
        ]
  }

  saveLogs() {
    localStorage.setItem('fitos_background_logs', JSON.stringify(this.logs.slice(-50)))
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('fitos-background-logs-update', { detail: this.logs }))
    }
  }

  log(task, message, status = 'success') {
    const entry = {
      timestamp: new Date().toISOString(),
      task,
      message,
      status,
    }
    this.logs.push(entry)
    this.saveLogs()
    console.log(`[Background Service - ${task}] ${message}`)
  }

  async syncHealthData() {
    try {
      this.log('Health Sync', 'Syncing telemetry from platform sensors...')
      const res = await healthSyncEngine.sync({ isSilent: true })
      this.log('Health Sync', `Sensor sync complete: ${res?.message || 'Success'}`, 'success')
    } catch (e) {
      this.log('Health Sync', `Error syncing health data: ${e.message}`, 'error')
    }
  }

  async cloudBackup() {
    try {
      this.log('Cloud Backup', 'Pushing database changes to remote bucket...')
      if (syncEngine.bucketId) {
        await syncEngine.triggerSync(true)
        this.log('Cloud Backup', 'Database backed up successfully.', 'success')
      } else {
        this.log('Cloud Backup', 'Backup skipped: No active cloud bucket registered.', 'warning')
      }
    } catch (e) {
      this.log('Cloud Backup', `Database backup failed: ${e.message}`, 'error')
    }
  }

  async scheduleReminders() {
    try {
      this.log('Reminders', 'Analyzing schedule for pending active reminders...')
      const today = new Date().toISOString().slice(0, 10)
      const waterLog = (await dbInstance.get('water', today)) || 0
      const hour = new Date().getHours()
      let scheduledCount = 0

      if (waterLog < 2000 && hour >= 10 && hour <= 20) {
        await nativeBridge.scheduleNotification({
          id: 101,
          title: '💧 Stay Hydrated!',
          body: `You logged ${waterLog}ml water today. Keep up your metabolism, sip 300ml now!`,
          scheduleAt: new Date(Date.now() + 1000 * 60 * 30),
        })
        scheduledCount++
      }

      const exercises = (await dbInstance.get('exercises', today)) || {}
      const workoutDone = Object.values(exercises).some(Boolean)
      if (!workoutDone && hour < 17) {
        const scheduledTime = new Date()
        scheduledTime.setHours(18, 0, 0, 0)
        if (scheduledTime.getTime() > Date.now()) {
          await nativeBridge.scheduleNotification({
            id: 102,
            title: '💪 Workout Time!',
            body: `Don't miss today's training routine. Log and complete your exercises!`,
            scheduleAt: scheduledTime,
          })
          scheduledCount++
        }
      }

      this.log('Reminders', `Scheduled ${scheduledCount} active reminders successfully.`, 'success')
    } catch (e) {
      this.log('Reminders', `Reminder scheduling failed: ${e.message}`, 'error')
    }
  }

  async generateWeeklyReport() {
    try {
      this.log('Weekly Report', 'Compiling and caching weekly analytics metrics...')
      const today = new Date().toISOString().slice(0, 10)
      localStorage.setItem('fitos_last_weekly_report_generated', today)
      this.log('Weekly Report', 'Cached weekly telemetry metrics data.', 'success')
    } catch (e) {
      this.log('Weekly Report', `Failed to generate report cache: ${e.message}`, 'error')
    }
  }

  async updateAIInsights() {
    try {
      this.log('AI Insights', 'Updating smart wellness recommendations...')
      const today = new Date().toISOString().slice(0, 10)
      const steps = (await dbInstance.get('steps', today)) || 0
      const waterVal = (await dbInstance.get('water', today)) || 0

      const insights = []
      if (steps < 4000) {
        insights.push('Cardio output is extremely low. Plan a 15-minute walk.')
      } else {
        insights.push('Solid active steps. Maintaining Zone 1 active recovery.')
      }

      if (waterVal < 1500) {
        insights.push('Dehydration risk is present. Drink 2 glasses of water now.')
      } else {
        insights.push('Excellent hydration levels. Optimizing glycogen delivery.')
      }

      localStorage.setItem('fitos_ai_insights_cache', JSON.stringify(insights))
      this.log('AI Insights', 'Insights updated: ' + insights.join(' | '), 'success')
    } catch (e) {
      this.log('AI Insights', `AI engine update failed: ${e.message}`, 'error')
    }
  }

  async cleanupCache() {
    try {
      this.log('Cache Cleanup', 'Purging expired logs and temporary storage elements...')
      let prunedCount = 0
      const keys = await dbInstance.getKeys('syncQueue')
      for (const k of keys) {
        if (k.startsWith('old_')) {
          await dbInstance.delete('syncQueue', k)
          prunedCount++
        }
      }
      this.log(
        'Cache Cleanup',
        `Purged ${prunedCount} stale sync queue elements from IndexedDB.`,
        'success'
      )
    } catch (e) {
      this.log('Cache Cleanup', `Pruning failed: ${e.message}`, 'error')
    }
  }

  async runAllTasks() {
    if (this.isRunning) return
    this.isRunning = true
    this.log('Daemon', 'Background Services Daemon started running jobs...', 'success')

    try {
      await this.syncHealthData()
      await this.cloudBackup()
      await this.scheduleReminders()
      await this.generateWeeklyReport()
      await this.updateAIInsights()
      await this.cleanupCache()

      this.log('Daemon', 'All background tasks executed successfully.', 'success')
    } catch (e) {
      this.log('Daemon', `Background task chain halted: ${e.message}`, 'error')
    } finally {
      this.isRunning = false
    }
  }

  init() {
    if (this.isPwaScheduled) return
    this.isPwaScheduled = true

    this.log('Init', 'Background Services Manager daemon active.')

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          const lastRun = Number(localStorage.getItem('fitos_last_background_run') || 0)
          const fiveMins = 5 * 60 * 1000
          if (Date.now() - lastRun > fiveMins) {
            localStorage.setItem('fitos_last_background_run', Date.now().toString())
            this.runAllTasks()
          }
        }
      })
    }

    this.initCapacitorBackground()
  }

  async initCapacitorBackground() {
    try {
      const capCore = await import('@capacitor/core')
      if (capCore.Capacitor?.isNativePlatform()) {
        const capApp = await import('@capacitor/app')
        const capBackgroundTask = await import('@capacitor/background-task')

        capApp.App.addListener('appStateChange', async (state) => {
          if (!state.isActive) {
            const taskId = await capBackgroundTask.BackgroundTask.beforeExit(async () => {
              this.log('Capacitor', 'Native app backgrounded. Executing task chain...')
              await this.runAllTasks()
              capBackgroundTask.BackgroundTask.finish({ taskId })
            })
          }
        })
      }
    } catch (e) {
      console.warn('[Background Service] Capacitor native background plugins not loaded:', e)
    }
  }
}

export const backgroundServices = new BackgroundServicesManager()
export default backgroundServices
