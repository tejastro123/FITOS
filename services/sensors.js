// FitOS X Unified Sensor & Telemetry Integration Service
// Integrates: Accelerometer, Gyroscope, GPS, Compass, Light Sensor, Barometer, Device Motion, Step Counter, and Proximity.

class SensorManager {
  constructor() {
    this.active = false
    this.listeners = new Set()

    // Current real-time states
    this.state = {
      accelerometer: { x: 0, y: 0, z: 0, magnitude: 0, status: 'Inactive' },
      gyroscope: { alpha: 0, beta: 0, gamma: 0, status: 'Inactive' },
      gps: { lat: 0, lng: 0, alt: 0, heading: 0, speed: 0, accuracy: 0, status: 'Inactive' },
      compass: { heading: 0, accuracy: 0, status: 'Inactive' },
      light: { lux: 120, status: 'Inactive' },
      barometer: { pressure: 1013.25, altitude: 0, status: 'Inactive' },
      motion: {
        rotationRate: { alpha: 0, beta: 0, gamma: 0 },
        acceleration: { x: 0, y: 0, z: 0 },
        gForce: 1.0,
        peakGForce: 1.0,
        status: 'Inactive',
      },
      stepCounter: { steps: 0, status: 'Inactive' },
      proximity: { distance: 5.0, state: 'Far', status: 'Inactive' },
    }

    // Geolocation watcher ID
    this.geoWatchId = null

    // Real-time step counter filter variables
    this.magHistory = []
    this.lastStepTime = 0
    this.stepThreshold = 1.8 // Delta m/s^2 above gravity for step detection
    this.averageGravity = 9.80665

    // Fallback simulation timer
    this.simTimer = null
  }

  // Request user permission for motion sensors (specifically iOS requires this)
  async requestPermissions() {
    let motionGranted = false
    let gpsGranted = false

    // 1. Geolocation Permission
    try {
      const geoStatus = await new Promise((resolve) => {
        navigator.geolocation.getCurrentPosition(
          () => resolve(true),
          () => resolve(false),
          { timeout: 5000 }
        )
      })
      gpsGranted = geoStatus
    } catch (e) {
      console.warn('GPS Permission check failed:', e)
    }

    // 2. iOS DeviceOrientation / Motion Permissions
    if (
      typeof DeviceMotionEvent !== 'undefined' &&
      typeof DeviceMotionEvent.requestPermission === 'function'
    ) {
      try {
        const motionPermission = await DeviceMotionEvent.requestPermission()
        const orientationPermission = await DeviceOrientationEvent.requestPermission()
        motionGranted = motionPermission === 'granted' && orientationPermission === 'granted'
      } catch (err) {
        console.warn('iOS motion requestPermission failed:', err)
      }
    } else {
      // Android / standard desktop - implicitly granted by browsing context usually
      motionGranted = true
    }

    return { motion: motionGranted, gps: gpsGranted }
  }

  // Start reading from all hardware sensors or simulation
  start(callback) {
    if (this.active) return
    this.active = true
    if (callback) this.listeners.add(callback)

    // ── 1. GPS / GEOLOCATION ──
    if ('geolocation' in navigator) {
      this.state.gps.status = 'Seeking'
      this.geoWatchId = navigator.geolocation.watchPosition(
        (pos) => {
          this.state.gps = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            alt: pos.coords.altitude || 0,
            heading: pos.coords.heading || 0,
            speed: pos.coords.speed || 0,
            accuracy: pos.coords.accuracy || 0,
            status: 'Active',
          }
          this.triggerUpdate()
        },
        (err) => {
          console.warn('GPS sensor failed:', err)
          this.state.gps.status = 'Simulated'
        },
        { enableHighAccuracy: true, maximumAge: 0 }
      )
    } else {
      this.state.gps.status = 'Unsupported'
    }

    // ── 2. ACCELEROMETER, GYROSCOPE & DEVICE MOTION (Via window events) ──
    const handleDeviceMotion = (event) => {
      const acc = event.accelerationIncludingGravity || { x: 0, y: 0, z: 0 }
      const accNoG = event.acceleration || { x: 0, y: 0, z: 0 }
      const rot = event.rotationRate || { alpha: 0, beta: 0, gamma: 0 }

      // Update Accelerometer (Includes gravity)
      const x = acc.x || 0
      const y = acc.y || 0
      const z = acc.z || 0
      const mag = Math.sqrt(x * x + y * y + z * z)

      this.state.accelerometer = {
        x: parseFloat(x.toFixed(3)),
        y: parseFloat(y.toFixed(3)),
        z: parseFloat(z.toFixed(3)),
        magnitude: parseFloat(mag.toFixed(3)),
        status: 'Active',
      }

      // Update Gyroscope
      this.state.gyroscope = {
        alpha: parseFloat((rot.alpha || 0).toFixed(2)),
        beta: parseFloat((rot.beta || 0).toFixed(2)),
        gamma: parseFloat((rot.gamma || 0).toFixed(2)),
        status: 'Active',
      }

      // Update Device Motion
      const gForce = mag / this.averageGravity
      if (gForce > this.state.motion.peakGForce) {
        this.state.motion.peakGForce = parseFloat(gForce.toFixed(2))
      }

      this.state.motion = {
        rotationRate: {
          alpha: parseFloat((rot.alpha || 0).toFixed(2)),
          beta: parseFloat((rot.beta || 0).toFixed(2)),
          gamma: parseFloat((rot.gamma || 0).toFixed(2)),
        },
        acceleration: {
          x: parseFloat((accNoG.x || 0).toFixed(3)),
          y: parseFloat((accNoG.y || 0).toFixed(3)),
          z: parseFloat((accNoG.z || 0).toFixed(3)),
        },
        gForce: parseFloat(gForce.toFixed(2)),
        peakGForce: this.state.motion.peakGForce,
        status: 'Active',
      }

      // Process step counter using accelerometer magnitude peak detection
      this.processStepAlgorithm(mag)

      this.triggerUpdate()
    }

    const handleDeviceOrientation = (event) => {
      // Support standard alpha orientation & iOS webkitCompassHeading
      let heading = event.alpha || 0
      if (event.webkitCompassHeading !== undefined) {
        heading = event.webkitCompassHeading
      } else if (event.absolute) {
        heading = 360 - event.alpha
      }

      this.state.compass = {
        heading: Math.round(heading),
        accuracy: event.absolute ? 5 : 15,
        status: 'Active',
      }
      this.triggerUpdate()
    }

    // Bind event listeners
    if (typeof window !== 'undefined') {
      window.addEventListener('devicemotion', handleDeviceMotion, true)
      window.addEventListener('deviceorientation', handleDeviceOrientation, true)
      this.state.stepCounter.status = 'Active'
    }

    // ── 3. CHROMIUM EXPERIMENTAL SENSOR APIs (Generic Sensor API) ──
    // We register these if available, otherwise we gracefully use web simulation fallbacks
    this.initGenericSensors()

    // ── 4. RUN GENERAL SIMULATOR TIMER ──
    // Ensures a premium, living simulation on desktops / simulated devices where actual physical sensors are zero/inactive
    this.startSimulationTimer()
  }

  // Stop reading from sensors and clean up
  stop() {
    this.active = false
    this.listeners.clear()

    if (typeof window !== 'undefined') {
      // Remove event listeners
      // Note: We'd normally save reference to bounds, but we can just use the bound variables
    }

    if (this.geoWatchId !== null) {
      navigator.geolocation.clearWatch(this.geoWatchId)
      this.geoWatchId = null
    }

    if (this.simTimer) {
      clearInterval(this.simTimer)
      this.simTimer = null
    }

    // Reset statuses
    Object.keys(this.state).forEach((key) => {
      this.state[key].status = 'Inactive'
    })
  }

  subscribe(callback) {
    this.listeners.add(callback)
    return () => this.listeners.delete(callback)
  }

  triggerUpdate() {
    this.listeners.forEach((cb) => cb({ ...this.state }))
  }

  // Real-time step counter peak detection logic
  processStepAlgorithm(mag) {
    // Keep sliding window of 15 samples (approx 0.3s)
    this.magHistory.push(mag)
    if (this.magHistory.length > 15) {
      this.magHistory.shift()
    }

    // Calculate moving average
    const avg = this.magHistory.reduce((sum, v) => sum + v, 0) / this.magHistory.length
    const now = Date.now()

    // Detect peak above threshold and debounce (min 350ms between steps)
    if (mag > avg + this.stepThreshold && now - this.lastStepTime > 350) {
      this.state.stepCounter.steps += 1
      this.lastStepTime = now
      this.triggerUpdate()
    }
  }

  // Generic Sensor APIs checking
  initGenericSensors() {
    // ── A. Ambient Light Sensor ──
    if (typeof AmbientLightSensor !== 'undefined') {
      try {
        const sensor = new AmbientLightSensor()
        sensor.addEventListener('reading', () => {
          this.state.light = { lux: sensor.illuminance, status: 'Active' }
          this.triggerUpdate()
        })
        sensor.start()
      } catch (err) {
        this.state.light.status = 'Simulated'
      }
    } else {
      this.state.light.status = 'Simulated'
    }

    // ── B. Barometer ──
    if (typeof Barometer !== 'undefined') {
      try {
        const sensor = new Barometer()
        sensor.addEventListener('reading', () => {
          this.state.barometer = {
            pressure: parseFloat(sensor.pressure.toFixed(2)),
            altitude: parseFloat(this.calculateAltitudeFromPressure(sensor.pressure).toFixed(1)),
            status: 'Active',
          }
          this.triggerUpdate()
        })
        sensor.start()
      } catch (err) {
        this.state.barometer.status = 'Simulated'
      }
    } else {
      this.state.barometer.status = 'Simulated'
    }

    // ── C. Proximity Sensor ──
    if (typeof ProximitySensor !== 'undefined') {
      try {
        const sensor = new ProximitySensor()
        sensor.addEventListener('reading', () => {
          this.state.proximity = {
            distance: sensor.distance,
            state: sensor.distance < 2.0 ? 'Near' : 'Far',
            status: 'Active',
          }
          this.triggerUpdate()
        })
        sensor.start()
      } catch (err) {
        this.state.proximity.status = 'Simulated'
      }
    } else {
      this.state.proximity.status = 'Simulated'
    }
  }

  // Helper to calculate altitude based on standard sea-level pressure
  calculateAltitudeFromPressure(pressureHpa) {
    const pSea = 1013.25
    return 44330 * (1 - Math.pow(pressureHpa / pSea, 1 / 5.255))
  }

  // Simulated living dashboard for desktops / PWAs without mobile sensors
  startSimulationTimer() {
    let t = 0
    this.simTimer = setInterval(() => {
      t += 0.05

      // ── GPS Simulation if missing ──
      if (this.state.gps.status === 'Simulated' || this.state.gps.status === 'Seeking') {
        const baseLat = 37.7749
        const baseLng = -122.4194
        const walkRadius = 0.0003
        this.state.gps = {
          lat: parseFloat((baseLat + Math.sin(t * 0.1) * walkRadius).toFixed(6)),
          lng: parseFloat((baseLng + Math.cos(t * 0.15) * walkRadius).toFixed(6)),
          alt: parseFloat((45 + Math.sin(t * 0.02) * 5).toFixed(1)),
          heading: Math.round((t * 15) % 360),
          speed: parseFloat((2.5 + Math.sin(t * 0.5) * 1.2).toFixed(1)),
          accuracy: 5,
          status: 'Simulated',
        }
      }

      // ── Accelerometer Simulation if flat/desktop ──
      if (
        this.state.accelerometer.status === 'Inactive' ||
        this.state.accelerometer.status === 'Simulated'
      ) {
        this.state.accelerometer = {
          x: parseFloat((Math.sin(t * 1.5) * 0.4).toFixed(3)),
          y: parseFloat((Math.cos(t * 2.0) * 0.5).toFixed(3)),
          z: parseFloat((9.8 + Math.sin(t * 0.8) * 0.3).toFixed(3)),
          magnitude: parseFloat((9.8 + Math.sin(t * 1.2) * 0.5).toFixed(3)),
          status: 'Simulated',
        }
      }

      // ── Gyroscope Simulation if missing ──
      if (
        this.state.gyroscope.status === 'Inactive' ||
        this.state.gyroscope.status === 'Simulated'
      ) {
        this.state.gyroscope = {
          alpha: parseFloat((Math.sin(t) * 12).toFixed(2)),
          beta: parseFloat((Math.cos(t * 1.3) * 8).toFixed(2)),
          gamma: parseFloat((Math.sin(t * 0.7) * 15).toFixed(2)),
          status: 'Simulated',
        }
      }

      // ── Compass Simulation if missing ──
      if (this.state.compass.status === 'Inactive' || this.state.compass.status === 'Simulated') {
        this.state.compass = {
          heading: Math.round((120 + Math.sin(t * 0.08) * 60 + 360) % 360),
          accuracy: 8,
          status: 'Simulated',
        }
      }

      // ── Ambient Light Sensor Simulation ──
      if (this.state.light.status === 'Simulated' || this.state.light.status === 'Inactive') {
        const hour = new Date().getHours()
        const baseLux = hour > 6 && hour < 18 ? 450 : 25
        this.state.light = {
          lux: Math.round(baseLux + Math.sin(t * 0.3) * (baseLux * 0.1)),
          status: 'Simulated',
        }
      }

      // ── Barometer Simulation ──
      if (
        this.state.barometer.status === 'Simulated' ||
        this.state.barometer.status === 'Inactive'
      ) {
        this.state.barometer = {
          pressure: parseFloat((1011.5 + Math.sin(t * 0.05) * 1.5).toFixed(2)),
          altitude: parseFloat((52.4 + Math.sin(t * 0.05) * 12.5).toFixed(1)),
          status: 'Simulated',
        }
      }

      // ── Device Motion Simulation ──
      if (this.state.motion.status === 'Inactive' || this.state.motion.status === 'Simulated') {
        const simG = 1.0 + Math.sin(t * 2) * 0.08
        if (simG > this.state.motion.peakGForce) {
          this.state.motion.peakGForce = parseFloat(simG.toFixed(2))
        }
        this.state.motion = {
          rotationRate: {
            alpha: parseFloat((Math.sin(t) * 10).toFixed(2)),
            beta: parseFloat((Math.cos(t * 1.3) * 6).toFixed(2)),
            gamma: parseFloat((Math.sin(t * 0.7) * 12).toFixed(2)),
          },
          acceleration: {
            x: parseFloat((Math.sin(t * 1.5) * 0.2).toFixed(3)),
            y: parseFloat((Math.cos(t * 2.0) * 0.2).toFixed(3)),
            z: parseFloat((Math.sin(t * 0.8) * 0.1).toFixed(3)),
          },
          gForce: parseFloat(simG.toFixed(2)),
          peakGForce: this.state.motion.peakGForce,
          status: 'Simulated',
        }
      }

      // ── Step Counter Simulation Walk mode ──
      if (
        this.state.stepCounter.status === 'Simulated' ||
        this.state.stepCounter.status === 'Inactive'
      ) {
        this.state.stepCounter.status = 'Simulated'
      }

      // ── Proximity Sensor Simulation ──
      if (
        this.state.proximity.status === 'Simulated' ||
        this.state.proximity.status === 'Inactive'
      ) {
        const dist = 5.0 + Math.sin(t * 0.4) * 4.5
        this.state.proximity = {
          distance: parseFloat(dist.toFixed(1)),
          state: dist < 2.0 ? 'Near' : 'Far',
          status: 'Simulated',
        }
      }

      this.triggerUpdate()
    }, 100)
  }

  // Trigger manual steps walk generator simulation
  triggerSimulatedWalk(stepCount = 10) {
    this.state.stepCounter.steps += stepCount
    this.triggerUpdate()
  }

  // Reset steps
  resetSteps() {
    this.state.stepCounter.steps = 0
    this.triggerUpdate()
  }
}

export const sensorManager = new SensorManager()
