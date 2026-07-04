/* eslint-disable no-console */
import { nativeBridge } from './native.js'

export const DEFAULT_REMINDERS = {
  water: {
    enabled: true,
    interval: 2, // in hours
    startTime: '08:00',
    endTime: '22:00',
    title: '💧 Hydration Prompt',
    body: 'Time to drink some fresh water and log your progress!'
  },
  protein: {
    enabled: true,
    time: '15:00',
    title: '🥩 Protein Check-in',
    body: 'Did you hit your protein goals yet? Log your high-protein meals or supplements!'
  },
  workout: {
    enabled: true,
    time: '08:00',
    title: '🏋️ Workout Coach',
    body: 'Friendly morning alarm detailing your planned exercises of the day.'
  },
  sleep: {
    enabled: false,
    time: '22:00',
    title: '😴 Wind-Down Assist',
    body: 'Reminds you to begin winding down and log sleep timings.'
  },
  weight: {
    enabled: true,
    time: '07:00',
    title: '⚖️ Weight Reminder',
    body: 'Prompts you to step on the scale and log your weight.'
  },
  meal: {
    enabled: true,
    time: '13:00',
    title: '🍽️ Meal Log Reminder',
    body: "Don't forget to track your lunch! Log your food now to stay on course with your macro targets."
  },
  habits: {
    enabled: true,
    time: '20:00',
    title: '✅ Daily Habits Check',
    body: 'Take a quick moment to log your habits for the day. Keep the streak active!'
  },
  steps: {
    enabled: true,
    time: '17:00',
    title: '🚶 Step Progression',
    body: 'Close to your steps goal? Take a brisk 10-minute walk to finish strong today!'
  },
  mindfulness: {
    enabled: false,
    time: '11:00',
    title: '🧘 Mindfulness Break',
    body: 'Time for a 5-minute mental reset. Focus on your breathing and relieve stress.'
  },
  stretch: {
    enabled: false,
    time: '10:00',
    title: '🧍 Stretch & Move',
    body: 'Time to stand up, roll your neck, and stretch. Avoid prolonged sitting!'
  }
}

let activeWebTimeouts = []

function getNextOccurrence(timeStr) {
  const [hour, minute] = timeStr.split(':').map(Number)
  const now = new Date()
  const scheduledTime = new Date()
  scheduledTime.setHours(hour, minute, 0, 0)

  if (scheduledTime.getTime() <= now.getTime()) {
    scheduledTime.setDate(scheduledTime.getDate() + 1)
  }
  return scheduledTime
}

function getWaterTimes(startTimeStr, endTimeStr, intervalHours) {
  const [startH, startM] = startTimeStr.split(':').map(Number)
  const [endH, endM] = endTimeStr.split(':').map(Number)

  const startMins = startH * 60 + startM
  const endMins = endH * 60 + endM
  const intervalMins = intervalHours * 60

  const times = []
  for (let mins = startMins; mins <= endMins; mins += intervalMins) {
    const h = Math.floor(mins / 60) % 24
    const m = mins % 60
    const pad = (n) => String(n).padStart(2, '0')
    times.push(`${pad(h)}:${pad(m)}`)
  }
  return times
}

class NotificationScheduler {
  getSettings() {
    const saved = localStorage.getItem('fitos_reminders_config')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        // Deep merge or restore missing keys
        return {
          water: { ...DEFAULT_REMINDERS.water, ...parsed.water },
          protein: { ...DEFAULT_REMINDERS.protein, ...parsed.protein },
          workout: { ...DEFAULT_REMINDERS.workout, ...parsed.workout },
          sleep: { ...DEFAULT_REMINDERS.sleep, ...parsed.sleep },
          weight: { ...DEFAULT_REMINDERS.weight, ...parsed.weight },
          meal: { ...DEFAULT_REMINDERS.meal, ...parsed.meal },
          habits: { ...DEFAULT_REMINDERS.habits, ...parsed.habits },
          steps: { ...DEFAULT_REMINDERS.steps, ...parsed.steps },
          mindfulness: { ...DEFAULT_REMINDERS.mindfulness, ...parsed.mindfulness },
          stretch: { ...DEFAULT_REMINDERS.stretch, ...parsed.stretch }
        }
      } catch (e) {
        console.error('Failed to parse reminders settings', e)
      }
    }
    return JSON.parse(JSON.stringify(DEFAULT_REMINDERS))
  }

  saveSettings(settings) {
    localStorage.setItem('fitos_reminders_config', JSON.stringify(settings))
    this.scheduleAll(settings)
  }

  async scheduleAll(settings = null) {
    const cfg = settings || this.getSettings()

    // 1. Cancel everything first
    await nativeBridge.cancelAllNotifications()
    activeWebTimeouts.forEach(clearTimeout)
    activeWebTimeouts = []

    console.log('[NotificationScheduler] Rescheduling all notification channels...')

    // Helper to queue a single reminder
    const queueReminder = async (id, title, body, timeStr) => {
      const [hour, minute] = timeStr.split(':').map(Number)

      // Native Capacitor scheduling
      if (nativeBridge.isNative()) {
        await nativeBridge.scheduleNotification({
          id,
          title,
          body,
          schedule: {
            on: { hour, minute },
            repeats: true
          }
        })
      } else {
        // Web Simulation scheduling
        this.scheduleWebTimeout(id, title, body, timeStr)
      }
    }

    // 2. Schedule Drink Water reminders
    if (cfg.water.enabled) {
      const times = getWaterTimes(cfg.water.startTime, cfg.water.endTime, Number(cfg.water.interval))
      for (let i = 0; i < times.length; i++) {
        await queueReminder(100 + i, cfg.water.title, cfg.water.body, times[i])
      }
    }

    // 3. Schedule Protein reminder
    if (cfg.protein.enabled) {
      await queueReminder(201, cfg.protein.title, cfg.protein.body, cfg.protein.time)
    }

    // 4. Schedule Workout reminder
    if (cfg.workout.enabled) {
      await queueReminder(202, cfg.workout.title, cfg.workout.body, cfg.workout.time)
    }

    // 5. Schedule Sleep reminder
    if (cfg.sleep.enabled) {
      await queueReminder(203, cfg.sleep.title, cfg.sleep.body, cfg.sleep.time)
    }

    // 6. Schedule Weight reminder
    if (cfg.weight.enabled) {
      await queueReminder(204, cfg.weight.title, cfg.weight.body, cfg.weight.time)
    }

    // 7. Schedule Meal reminder
    if (cfg.meal.enabled) {
      await queueReminder(205, cfg.meal.title, cfg.meal.body, cfg.meal.time)
    }

    // 8. Schedule Habits reminder
    if (cfg.habits.enabled) {
      await queueReminder(206, cfg.habits.title, cfg.habits.body, cfg.habits.time)
    }

    // 9. Schedule Steps reminder
    if (cfg.steps.enabled) {
      await queueReminder(207, cfg.steps.title, cfg.steps.body, cfg.steps.time)
    }

    // 10. Schedule Mindfulness reminder
    if (cfg.mindfulness.enabled) {
      await queueReminder(208, cfg.mindfulness.title, cfg.mindfulness.body, cfg.mindfulness.time)
    }

    // 11. Schedule Stretch reminder
    if (cfg.stretch.enabled) {
      await queueReminder(209, cfg.stretch.title, cfg.stretch.body, cfg.stretch.time)
    }

    console.log('[NotificationScheduler] Scheduling completed.')
  }

  scheduleWebTimeout(id, title, body, timeStr) {
    const nextTime = getNextOccurrence(timeStr)
    const delay = nextTime.getTime() - Date.now()

    const timeoutId = setTimeout(async () => {
      if ('Notification' in window) {
        if (Notification.permission === 'granted') {
          new Notification(title, { body, icon: '/favicon.ico' })
        } else if (Notification.permission !== 'denied') {
          const permission = await Notification.requestPermission()
          if (permission === 'granted') {
            new Notification(title, { body, icon: '/favicon.ico' })
          }
        }
      } else {
        console.log(`[Notification Sim Web] ID ${id} Triggered: "${title}" - "${body}"`)
      }

      // Schedule the next one for tomorrow (repeating daily)
      this.scheduleWebTimeout(id, title, body, timeStr)
    }, delay)

    activeWebTimeouts.push(timeoutId)
  }
}

export const notificationScheduler = new NotificationScheduler()
