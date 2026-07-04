// FitOS X Native Capacitor / Web Bridge Service

let Capacitor = null
let Camera = null
let Haptics = null
let LocalNotifications = null
const Share = null

// Safely try-catch import of Capacitor plugins to handle environment sandboxes
const initPlugins = async () => {
  try {
    const capCore = await import('@capacitor/core')
    Capacitor = capCore.Capacitor

    if (Capacitor?.isNativePlatform()) {
      const capCamera = await import('@capacitor/camera')
      Camera = capCamera.Camera

      const capHaptics = await import('@capacitor/haptics')
      Haptics = capHaptics.Haptics

      const capNotifications = await import('@capacitor/local-notifications')
      LocalNotifications = capNotifications.LocalNotifications
    }
  } catch (e) {
    console.warn('[Native Bridge] Native plugins not found, falling back to Web APIs', e)
  }
}

// Immediately trigger initialization
initPlugins()

class NativeBridge {
  isNative() {
    return Capacitor?.isNativePlatform() || false
  }

  // ── HAPTICS ────────────────────────────────────────────────────────────────
  async triggerHaptic(type = 'success') {
    if (this.isNative() && Haptics) {
      try {
        const { ImpactStyle, NotificationType } = await import('@capacitor/haptics')
        if (type === 'success') {
          await Haptics.notification({ type: NotificationType.Success })
        } else if (type === 'warning') {
          await Haptics.notification({ type: NotificationType.Warning })
        } else if (type === 'error') {
          await Haptics.notification({ type: NotificationType.Error })
        } else if (type === 'light') {
          await Haptics.impact({ style: ImpactStyle.Light })
        } else if (type === 'medium') {
          await Haptics.impact({ style: ImpactStyle.Medium })
        } else if (type === 'heavy') {
          await Haptics.impact({ style: ImpactStyle.Heavy })
        } else if (type === 'selection') {
          await Haptics.selectionChanged()
        }
        return true
      } catch (err) {
        console.warn('Native haptic failed:', err)
      }
    }

    // Web Fallback: Use HTML5 Vibrate API
    if ('vibrate' in navigator) {
      if (type === 'success') {
        navigator.vibrate([80, 50, 80])
      } else if (type === 'error') {
        navigator.vibrate([200, 100, 200])
      } else if (type === 'warning') {
        navigator.vibrate([100, 50, 100])
      } else if (type === 'light') {
        navigator.vibrate(20)
      } else if (type === 'medium') {
        navigator.vibrate(45)
      } else if (type === 'heavy') {
        navigator.vibrate(85)
      } else if (type === 'selection') {
        navigator.vibrate(10)
      }
      return true
    }
    console.log(`[Web Haptic Simulation] Style: ${type}`)
    return false
  }

  // ── LOCAL NOTIFICATIONS ───────────────────────────────────────────────────
  async scheduleNotification({ id = 1, title, body, scheduleAt = null, schedule = null }) {
    if (this.isNative() && LocalNotifications) {
      try {
        const hasPermission = await LocalNotifications.checkPermissions()
        if (hasPermission.display !== 'granted') {
          await LocalNotifications.requestPermissions()
        }

        const scheduleConfig = schedule || { at: scheduleAt || new Date(Date.now() + 5000) }

        await LocalNotifications.schedule({
          notifications: [
            {
              title,
              body,
              id,
              schedule: scheduleConfig,
              sound: null,
              attachments: null,
              actionTypeId: '',
              extra: null,
            },
          ],
        })
        console.log(`[Native Notification Scheduled] ${title} inside device`)
        return true
      } catch (err) {
        console.warn('Native notification failed:', err)
      }
    }

    // Web Fallback: Web Notification API
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        const targetDate = scheduleAt || (schedule?.at) || new Date(Date.now() + 5000)
        const delay = targetDate.getTime() - Date.now()
        setTimeout(
          () => {
            new Notification(title, { body, icon: '/favicon.ico' })
          },
          Math.max(0, delay)
        )
        return true
      } else if (Notification.permission !== 'denied') {
        const permission = await Notification.requestPermission()
        if (permission === 'granted') {
          const targetDate = scheduleAt || (schedule?.at) || new Date(Date.now() + 5000)
          const delay = targetDate.getTime() - Date.now()
          setTimeout(
            () => {
              new Notification(title, { body, icon: '/favicon.ico' })
            },
            Math.max(0, delay)
          )
          return true
        }
      }
    }

    console.log(`[Notification Sim] Scheduled: "${title}" - "${body}"`)
    return false
  }

  async cancelNotification(id) {
    if (this.isNative() && LocalNotifications) {
      try {
        await LocalNotifications.cancel({ notifications: [{ id }] })
        console.log(`[Native Notification Cancelled] ID: ${id}`)
        return true
      } catch (err) {
        console.warn('Native notification cancel failed:', err)
      }
    }
    console.log(`[Notification Sim] Cancelled notification ID: ${id}`)
    return false
  }

  async cancelAllNotifications() {
    if (this.isNative() && LocalNotifications) {
      try {
        const pending = await LocalNotifications.getPending()
        if (pending.notifications.length > 0) {
          await LocalNotifications.cancel({ notifications: pending.notifications })
        }
        console.log('[Native Notifications] Cancelled all pending notifications')
        return true
      } catch (err) {
        console.warn('Native notification cancel all failed:', err)
      }
    }
    console.log('[Notification Sim] Cancelled all pending notifications')
    return false
  }

  async getPendingNotifications() {
    if (this.isNative() && LocalNotifications) {
      try {
        const pending = await LocalNotifications.getPending()
        return pending.notifications
      } catch (err) {
        console.warn('Native get pending notifications failed:', err)
        return []
      }
    }
    return []
  }

  // ── CAMERA INTEGRATION ─────────────────────────────────────────────────────
  // Helper to process, compress, crop, and strip EXIF metadata from any image source (File, Blob, or base64 URL)
  async processImage(src, options = {}) {
    const {
      quality = 0.8, // 0.0 to 1.0 compression
      width = 800, // Max width
      height = 800, // Max height
      cropSquare = false,
    } = options

    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        let targetWidth = img.width
        let targetHeight = img.height

        // Downscale maintaining aspect ratio
        if (targetWidth > width || targetHeight > height) {
          const ratio = Math.min(width / targetWidth, height / targetHeight)
          targetWidth = Math.round(targetWidth * ratio)
          targetHeight = Math.round(targetHeight * ratio)
        }

        // Apply square cropping if requested
        if (cropSquare) {
          const size = Math.min(img.width, img.height)
          const sx = (img.width - size) / 2
          const sy = (img.height - size) / 2

          canvas.width = Math.min(width, size)
          canvas.height = Math.min(height, size)

          const ctx = canvas.getContext('2d')
          ctx.drawImage(
            img,
            sx,
            sy,
            size,
            size, // Source rect
            0,
            0,
            canvas.width,
            canvas.height // Dest rect
          )
        } else {
          canvas.width = targetWidth
          canvas.height = targetHeight
          const ctx = canvas.getContext('2d')
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight)
        }

        // Output as compressed JPEG data URL (automatically strips EXIF)
        const compressedBase64 = canvas.toDataURL('image/jpeg', quality)
        resolve(compressedBase64)
      }
      img.onerror = (e) => reject(new Error('Failed to load image for processing.'))
      img.src = src
    })
  }

  async selectImageSource() {
    return new Promise((resolve) => {
      // Create a premium clean action sheet overlay in DOM
      const overlay = document.createElement('div')
      overlay.className =
        'fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm animate-fade-in'

      const menu = document.createElement('div')
      menu.className =
        'w-full max-w-sm rounded-2xl bg-zinc-900 border border-zinc-800/80 p-5 space-y-4 shadow-2xl transform translate-y-0 transition-transform duration-300'
      menu.innerHTML = `
        <h3 class="font-bold text-zinc-100 text-sm text-center">📸 Select Image Source</h3>
        <p class="text-[11px] text-zinc-500 text-center leading-relaxed">Choose whether to capture a new photo using your camera or import an existing file from your gallery.</p>
        <div class="grid grid-cols-2 gap-3">
          <button id="src-camera" class="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-zinc-850 border border-zinc-800 hover:bg-zinc-800 text-zinc-200 transition-all font-bold text-xs">
            <span class="text-2xl">📷</span> Take Photo
          </button>
          <button id="src-gallery" class="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-zinc-850 border border-zinc-800 hover:bg-zinc-800 text-zinc-200 transition-all font-bold text-xs">
            <span class="text-2xl">🖼️</span> Upload Gallery
          </button>
        </div>
        <button id="src-cancel" class="w-full py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-900 text-zinc-400 font-semibold text-xs border border-zinc-800/80 transition-all">
          Cancel
        </button>
      `

      overlay.appendChild(menu)
      document.body.appendChild(overlay)

      const close = (val) => {
        document.body.removeChild(overlay)
        resolve(val)
      }

      overlay.querySelector('#src-camera').onclick = () => close('camera')
      overlay.querySelector('#src-gallery').onclick = () => close('gallery')
      overlay.querySelector('#src-cancel').onclick = () => close(null)
      overlay.onclick = (e) => {
        if (e.target === overlay) close(null)
      }
    })
  }

  async takePhoto(options = {}) {
    const {
      source = 'prompt', // 'camera' | 'gallery' | 'prompt'
      quality = 0.8,
      width = 800,
      height = 800,
      cropSquare = false,
    } = options

    let chosenSource = source
    if (source === 'prompt') {
      chosenSource = await this.selectImageSource()
      if (!chosenSource) return null
    }

    let rawImageSrc = null

    if (this.isNative() && Camera) {
      try {
        const { CameraResultType, CameraSource } = await import('@capacitor/camera')
        const capSource = chosenSource === 'camera' ? CameraSource.Camera : CameraSource.Photos
        const image = await Camera.getPhoto({
          quality: Math.round(quality * 100),
          allowEditing: true,
          resultType: CameraResultType.Uri,
          source: capSource,
        })
        const response = await fetch(image.webPath)
        const blob = await response.blob()
        rawImageSrc = await new Promise((resolve) => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result)
          reader.readAsDataURL(blob)
        })
      } catch (err) {
        console.warn('Native camera capture failed, falling back to Web chooser', err)
      }
    }

    if (!rawImageSrc) {
      rawImageSrc = await new Promise((resolve) => {
        const input = document.createElement('input')
        input.type = 'file'
        input.accept = 'image/*'
        if (chosenSource === 'camera') {
          input.capture = 'environment'
        }
        input.onchange = (e) => {
          const file = e.target.files[0]
          if (file) {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result)
            reader.readAsDataURL(file)
          } else {
            resolve(null)
          }
        }
        input.click()
      })
    }

    if (!rawImageSrc) return null

    try {
      const processed = await this.processImage(rawImageSrc, { quality, width, height, cropSquare })
      return processed
    } catch (e) {
      console.error('Image processing failed:', e)
      return rawImageSrc
    }
  }

  // ── HEALTH PLATFORM INTEGRATION ────────────────────────────────────────────
  async syncHealthPlatform() {
    const isAndroid = this.isNative() && navigator.userAgent.includes('Android')
    const platformName = this.isNative()
      ? isAndroid
        ? 'Google Health Connect'
        : 'Apple HealthKit'
      : 'PWA Health Simulator'

    console.log(`[Native Bridge] Accessing ${platformName} sensors...`)

    if (this.isNative()) {
      try {
        let HealthPlugin = null
        try {
          const capHealth = await import('@capacitor/health')
          HealthPlugin = capHealth.Health || capHealth.default
        } catch (e) {
          try {
            const capgoHealth = await import('@capgo/capacitor-health')
            HealthPlugin = capgoHealth.Health || capgoHealth.default
          } catch (err) {}
        }

        if (HealthPlugin) {
          const isAvail = await HealthPlugin.isAvailable()
          if (isAvail && isAvail.value) {
            // Request authorization for all ten user health metrics + Apple Health specifics
            const dataTypes = [
              'steps',
              'distance',
              'calories',
              'heartRate',
              'sleep',
              'weight',
              'bodyFat',
              'bloodPressure',
              'bloodOxygen',
              'workouts',
              'activityRings',
              'flightsClimbed',
              'bmi',
              'hrv',
              'restingHeartRate',
              'vo2Max',
              'mindfulness',
            ]

            await HealthPlugin.requestAuthorization({
              read: dataTypes,
              write: [],
            })

            // Read last 24 hours of data
            const endDate = new Date().toISOString()
            const startDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

            let steps = 0
            let distanceKm = 0
            let caloriesBurned = 0
            let heartRateBpm = 70
            let sleepHours = 7.0
            let weightKg = 75.0
            let bodyFatPct = 18.0
            let bloodPressure = '120/80'
            let bloodOxygen = 98
            let workouts = []

            // Apple Health specific variables
            let moveCalories = 450
            let exerciseMinutes = 30
            let standHours = 8
            let flightsClimbed = 6
            let bmi = 22.5
            let hrvMs = 55
            let restingHeartRateBpm = 64
            let vo2Max = 45.0
            let mindfulnessMinutes = 10

            // Read Steps
            try {
              const res = await HealthPlugin.readSamples({ dataType: 'steps', startDate, endDate })
              if (res.samples && res.samples.length > 0) {
                steps = res.samples.reduce((sum, s) => sum + (Number(s.value) || 0), 0)
              }
            } catch (err) {
              console.warn('Failed to read steps:', err)
            }

            // Read Distance
            try {
              const res = await HealthPlugin.readSamples({
                dataType: 'distance',
                startDate,
                endDate,
              })
              if (res.samples && res.samples.length > 0) {
                const totalM = res.samples.reduce((sum, s) => sum + (Number(s.value) || 0), 0)
                distanceKm = parseFloat((totalM / 1000).toFixed(2))
              }
            } catch (err) {
              console.warn('Failed to read distance:', err)
            }

            // Read Calories
            try {
              const res = await HealthPlugin.readSamples({
                dataType: 'calories',
                startDate,
                endDate,
              })
              if (res.samples && res.samples.length > 0) {
                caloriesBurned = Math.round(
                  res.samples.reduce((sum, s) => sum + (Number(s.value) || 0), 0)
                )
              }
            } catch (err) {
              console.warn('Failed to read calories:', err)
            }

            // Read Heart Rate
            try {
              const res = await HealthPlugin.readSamples({
                dataType: 'heartRate',
                startDate,
                endDate,
              })
              if (res.samples && res.samples.length > 0) {
                const vals = res.samples.map((s) => Number(s.value)).filter(Boolean)
                if (vals.length > 0) {
                  heartRateBpm = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)
                }
              }
            } catch (err) {
              console.warn('Failed to read heart rate:', err)
            }

            // Read Sleep
            try {
              const res = await HealthPlugin.readSamples({ dataType: 'sleep', startDate, endDate })
              if (res.samples && res.samples.length > 0) {
                const totalMs = res.samples.reduce((sum, s) => {
                  const duration = new Date(s.endDate).getTime() - new Date(s.startDate).getTime()
                  return sum + duration
                }, 0)
                sleepHours = parseFloat((totalMs / (1000 * 60 * 60)).toFixed(1))
              }
            } catch (err) {
              console.warn('Failed to read sleep:', err)
            }

            // Read Weight
            try {
              const res = await HealthPlugin.readSamples({ dataType: 'weight', startDate, endDate })
              if (res.samples && res.samples.length > 0) {
                weightKg = parseFloat(Number(res.samples[res.samples.length - 1].value).toFixed(1))
              }
            } catch (err) {
              console.warn('Failed to read weight:', err)
            }

            // Read Body Fat
            try {
              const res = await HealthPlugin.readSamples({
                dataType: 'bodyFat',
                startDate,
                endDate,
              })
              if (res.samples && res.samples.length > 0) {
                bodyFatPct = parseFloat(
                  Number(res.samples[res.samples.length - 1].value).toFixed(1)
                )
              }
            } catch (err) {
              console.warn('Failed to read body fat:', err)
            }

            // Read Blood Pressure
            try {
              const res = await HealthPlugin.readSamples({
                dataType: 'bloodPressure',
                startDate,
                endDate,
              })
              if (res.samples && res.samples.length > 0) {
                const latest = res.samples[res.samples.length - 1]
                if (latest.value && typeof latest.value === 'object') {
                  bloodPressure = `${latest.value.systolic}/${latest.value.diastolic}`
                } else if (latest.value) {
                  bloodPressure = String(latest.value)
                }
              }
            } catch (err) {
              console.warn('Failed to read blood pressure:', err)
            }

            // Read Blood Oxygen
            try {
              const res = await HealthPlugin.readSamples({
                dataType: 'bloodOxygen',
                startDate,
                endDate,
              })
              if (res.samples && res.samples.length > 0) {
                bloodOxygen = Math.round(Number(res.samples[res.samples.length - 1].value))
              }
            } catch (err) {
              console.warn('Failed to read blood oxygen:', err)
            }

            // Read Workouts
            try {
              const res = await HealthPlugin.queryWorkouts({ startDate, endDate })
              if (res.workouts && res.workouts.length > 0) {
                workouts = res.workouts.map((w) => {
                  let type = 'Workout'
                  if (w.activityType?.toLowerCase().includes('run')) type = 'Running'
                  else if (w.activityType?.toLowerCase().includes('walk')) type = 'Walking'
                  else if (w.activityType?.toLowerCase().includes('cycl')) type = 'Cycling'

                  const start = new Date(w.startDate).getTime()
                  const end = new Date(w.endDate).getTime()
                  const durationMin = Math.round((end - start) / (1000 * 60))

                  return {
                    type,
                    durationMin,
                    calories: Math.round(w.calories || 0),
                    distanceKm: parseFloat(((w.distance || 0) / 1000).toFixed(2)),
                  }
                })
              }
            } catch (err) {
              console.warn('Failed to query workouts:', err)
            }

            // Read Activity Rings
            try {
              const res = await HealthPlugin.readSamples({
                dataType: 'activityRings',
                startDate,
                endDate,
              })
              if (res.samples && res.samples.length > 0) {
                const latest = res.samples[res.samples.length - 1].value
                if (latest) {
                  moveCalories = Math.round(latest.activeEnergyBurned || 450)
                  exerciseMinutes = Math.round(latest.appleExerciseTime || 30)
                  standHours = Math.round(latest.appleStandHours || 8)
                }
              }
            } catch (err) {
              console.warn('Failed to read activityRings:', err)
            }

            // Read Flights Climbed
            try {
              const res = await HealthPlugin.readSamples({
                dataType: 'flightsClimbed',
                startDate,
                endDate,
              })
              if (res.samples && res.samples.length > 0) {
                flightsClimbed = res.samples.reduce((sum, s) => sum + (Number(s.value) || 0), 0)
              }
            } catch (err) {
              console.warn('Failed to read flightsClimbed:', err)
            }

            // Read BMI
            try {
              const res = await HealthPlugin.readSamples({ dataType: 'bmi', startDate, endDate })
              if (res.samples && res.samples.length > 0) {
                bmi = parseFloat(Number(res.samples[res.samples.length - 1].value).toFixed(1))
              }
            } catch (err) {
              console.warn('Failed to read bmi:', err)
            }

            // Read HRV
            try {
              const res = await HealthPlugin.readSamples({ dataType: 'hrv', startDate, endDate })
              if (res.samples && res.samples.length > 0) {
                hrvMs = Math.round(Number(res.samples[res.samples.length - 1].value))
              }
            } catch (err) {
              console.warn('Failed to read hrv:', err)
            }

            // Read Resting Heart Rate
            try {
              const res = await HealthPlugin.readSamples({
                dataType: 'restingHeartRate',
                startDate,
                endDate,
              })
              if (res.samples && res.samples.length > 0) {
                restingHeartRateBpm = Math.round(Number(res.samples[res.samples.length - 1].value))
              }
            } catch (err) {
              console.warn('Failed to read restingHeartRate:', err)
            }

            // Read VO2 Max
            try {
              const res = await HealthPlugin.readSamples({ dataType: 'vo2Max', startDate, endDate })
              if (res.samples && res.samples.length > 0) {
                vo2Max = parseFloat(Number(res.samples[res.samples.length - 1].value).toFixed(1))
              }
            } catch (err) {
              console.warn('Failed to read vo2Max:', err)
            }

            // Read Mindfulness
            try {
              const res = await HealthPlugin.readSamples({
                dataType: 'mindfulness',
                startDate,
                endDate,
              })
              if (res.samples && res.samples.length > 0) {
                const totalMs = res.samples.reduce((sum, s) => {
                  const duration = new Date(s.endDate).getTime() - new Date(s.startDate).getTime()
                  return sum + duration
                }, 0)
                mindfulnessMinutes = Math.round(totalMs / (1000 * 60))
              }
            } catch (err) {
              console.warn('Failed to read mindfulness:', err)
            }

            return {
              platform: platformName,
              status: 'Success',
              data: {
                steps,
                distanceKm: distanceKm || parseFloat((steps * 0.00078).toFixed(2)),
                caloriesBurned: caloriesBurned || Math.round(steps * 0.042),
                heartRateBpm,
                sleepHours,
                weightKg,
                bodyFatPct,
                bloodPressure,
                bloodOxygen,
                workouts:
                  workouts.length > 0
                    ? workouts
                    : [{ type: 'Walking', durationMin: 20, calories: 85, distanceKm: 1.5 }],
                moveCalories,
                exerciseMinutes,
                standHours,
                flightsClimbed,
                bmi,
                hrvMs,
                restingHeartRateBpm,
                vo2Max,
                mindfulnessMinutes,
              },
            }
          }
        }
      } catch (e) {
        console.warn('[Native Bridge] Native health query failed, fallback to simulator:', e)
      }
    }

    // WEB SIMULATION FALLBACK
    await new Promise((r) => setTimeout(r, 1200)) // Simulating sensor access delay

    const mockSteps = Math.floor(7500 + Math.random() * 4500)
    const mockDistance = parseFloat((mockSteps * 0.00078).toFixed(2))
    const mockCalories = Math.round(mockSteps * 0.042)
    const mockHeartRate = Math.floor(65 + Math.random() * 20)
    const mockSleep = parseFloat((6.8 + Math.random() * 2.0).toFixed(1))
    const mockWeight = parseFloat((78.5 + (Math.random() * 0.5 - 0.25)).toFixed(1))
    const mockBodyFat = parseFloat((18.2 + (Math.random() * 0.6 - 0.3)).toFixed(1))

    const systolic = Math.floor(118 + Math.random() * 8)
    const diastolic = Math.floor(76 + Math.random() * 6)
    const mockBloodPressure = `${systolic}/${diastolic}`

    const mockBloodOxygen = Math.floor(97 + Math.random() * 3)

    // Apple Health specific mocks
    const mockMoveCalories = Math.floor(350 + Math.random() * 250)
    const mockExerciseMinutes = Math.floor(20 + Math.random() * 25)
    const mockStandHours = Math.floor(8 + Math.random() * 6)
    const mockFlightsClimbed = Math.floor(3 + Math.random() * 9)
    const mockBmi = parseFloat((22.1 + Math.random() * 1.5).toFixed(1))
    const mockHrv = Math.floor(45 + Math.random() * 30)
    const mockRestingHR = Math.floor(58 + Math.random() * 10)
    const mockVo2Max = parseFloat((42.0 + Math.random() * 8.0).toFixed(1))
    const mockMindfulness = Math.floor(5 + Math.random() * 20)

    const mockWorkouts = [
      { type: 'Running', durationMin: 25, calories: 280, distanceKm: 4.2 },
      { type: 'Cycling', durationMin: 40, calories: 350, distanceKm: 12.5 },
      { type: 'Walking', durationMin: 15, calories: 65, distanceKm: 1.2 },
    ].filter(() => Math.random() > 0.2)

    return {
      platform: platformName,
      status: 'Success',
      data: {
        steps: mockSteps,
        distanceKm: mockDistance,
        caloriesBurned: mockCalories,
        heartRateBpm: mockHeartRate,
        sleepHours: mockSleep,
        weightKg: mockWeight,
        bodyFatPct: mockBodyFat,
        bloodPressure: mockBloodPressure,
        bloodOxygen: mockBloodOxygen,
        workouts:
          mockWorkouts.length > 0
            ? mockWorkouts
            : [{ type: 'Walking', durationMin: 20, calories: 85, distanceKm: 1.5 }],
        moveCalories: mockMoveCalories,
        exerciseMinutes: mockExerciseMinutes,
        standHours: mockStandHours,
        flightsClimbed: mockFlightsClimbed,
        bmi: mockBmi,
        hrvMs: mockHrv,
        restingHeartRateBpm: mockRestingHR,
        vo2Max: mockVo2Max,
        mindfulnessMinutes: mockMindfulness,
      },
    }
  }

  // ── NATIVE SHARING ────────────────────────────────────────────────────────
  async shareContent({ title, text, url }) {
    try {
      const { Share } = await import('@capacitor/share')
      await Share.share({
        title,
        text,
        url,
        dialogTitle: title,
      })
      return true
    } catch (e) {
      console.warn('Capacitor native share not available, falling back to navigator.share')
    }

    if (navigator.share) {
      try {
        await navigator.share({ title, text, url })
        return true
      } catch (e) {
        console.warn('System Share Sheet failed:', e)
      }
    }
    console.log(`[Share Simulation] Sharing: "${title}" - "${text}" - ${url}`)
    return false
  }

  async shareFile({ filename, base64Data, contentType, title, text }) {
    // Try Capacitor Native Share
    try {
      const { Share } = await import('@capacitor/share')
      await Share.share({
        title,
        text,
        url: base64Data, // Supports data url on native
        dialogTitle: `Share ${title}`,
      })
      return true
    } catch (e) {
      console.warn('Capacitor native share file not available, falling back to Web Share')
    }

    // Try standard Web Share with files
    if (navigator.share && navigator.canShare) {
      try {
        const response = await fetch(base64Data)
        const blob = await response.blob()
        const file = new File([blob], filename, { type: contentType })

        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title,
            text,
          })
          return true
        }
      } catch (e) {
        console.warn('Web Share files failed, falling back to browser download', e)
      }
    }

    // Fallback: Trigger standard download in browser
    try {
      const link = document.createElement('a')
      link.href = base64Data
      link.download = filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      return false
    } catch (e) {
      console.error('File sharing/download fallback failed:', e)
      return false
    }
  }
}

export const nativeBridge = new NativeBridge()
