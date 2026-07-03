import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { motion, AnimatePresence } from 'framer-motion'
import { syncEngine } from '../services/sync.js'
import { nativeBridge } from '../services/native.js'

// Simple helper to generate a mock token
const generateMockToken = () => {
  return 'fitos_tok_' + Math.random().toString(36).substr(2, 9) + Date.now().toString(36)
}

export default function Auth({ onAuthComplete }) {
  const [view, setView] = useState('login') // 'login', 'signup', 'forgot'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [name, setName] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  // Auto-detect saved session on mount
  useEffect(() => {
    const savedSession = localStorage.getItem('fitos_session')
    if (savedSession) {
      try {
        const session = JSON.parse(savedSession)
        if (session.expiresAt > Date.now()) {
          onAuthComplete(session)
        } else {
          localStorage.removeItem('fitos_session')
          toast.error('Session expired. Please sign in again.')
        }
      } catch (e) {
        localStorage.removeItem('fitos_session')
      }
    }
  }, [onAuthComplete])

  const triggerHapticFeedback = () => {
    const hapticsEnabled = localStorage.getItem('fitos_haptics_enabled') !== 'false'
    if (hapticsEnabled) {
      nativeBridge.triggerHaptic('medium')
    }
  }

  const handleEmailLogin = async (e) => {
    e.preventDefault()
    if (!email || !password) {
      toast.error('Please enter email and password')
      return
    }

    setIsLoading(true)
    triggerHapticFeedback()

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1200))

      // Simple mock authentication lookup
      const registeredUsers = JSON.parse(localStorage.getItem('fitos_registered_users') || '[]')
      const user = registeredUsers.find((u) => u.email.toLowerCase() === email.toLowerCase())

      if (!user || user.password !== password) {
        throw new Error('Invalid email or password')
      }

      // Generate session expiring in 7 days
      const session = {
        token: generateMockToken(),
        expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          provider: 'email',
          avatar: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(user.name)}`,
        },
      }

      localStorage.setItem('fitos_session', JSON.stringify(session))
      // Update Sync Engine credentials for cloud backup
      await syncEngine.setCredentials(email, password)

      toast.success(`Welcome back, ${user.name}!`)
      onAuthComplete(session)
    } catch (err) {
      toast.error(err.message || 'Login failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleEmailSignup = async (e) => {
    e.preventDefault()
    if (!email || !password || !name) {
      toast.error('Please fill in all fields')
      return
    }
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }

    setIsLoading(true)
    triggerHapticFeedback()

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1500))

      const registeredUsers = JSON.parse(localStorage.getItem('fitos_registered_users') || '[]')
      if (registeredUsers.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
        throw new Error('Email is already registered')
      }

      const newUser = {
        id: 'usr_' + Math.random().toString(36).substr(2, 9),
        name,
        email,
        password,
      }

      registeredUsers.push(newUser)
      localStorage.setItem('fitos_registered_users', JSON.stringify(registeredUsers))

      const session = {
        token: generateMockToken(),
        expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
        user: {
          id: newUser.id,
          email: newUser.email,
          name: newUser.name,
          provider: 'email',
          avatar: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(name)}`,
        },
      }

      localStorage.setItem('fitos_session', JSON.stringify(session))
      // Initialize Sync engine with email credentials
      await syncEngine.setCredentials(email, password)

      toast.success('Account created successfully!')
      onAuthComplete(session)
    } catch (err) {
      toast.error(err.message || 'Signup failed')
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    setIsLoading(true)
    triggerHapticFeedback()

    try {
      // Premium mock of OAuth flow popup
      await new Promise((resolve) => setTimeout(resolve, 1800))

      const googleUser = {
        id: 'google_10984820480',
        name: 'Google User',
        email: 'user@gmail.com',
        provider: 'google',
        avatar: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=GoogleUser',
      }

      const session = {
        token: generateMockToken(),
        expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
        user: googleUser,
      }

      localStorage.setItem('fitos_session', JSON.stringify(session))
      // Set dummy/cloud credentials in sync engine
      await syncEngine.setCredentials(googleUser.email, 'google_oauth_auth_token')

      toast.success('Successfully authenticated via Google!')
      onAuthComplete(session)
    } catch (err) {
      toast.error('Google login failed')
    } finally {
      setIsLoading(false)
    }
  }

  const handleGuestMode = () => {
    triggerHapticFeedback()
    const session = {
      token: 'guest_mode_active',
      expiresAt: Date.now() + 365 * 24 * 60 * 60 * 1000, // Long session for guest
      user: {
        id: 'guest',
        name: 'Guest User',
        email: 'guest@fitos.local',
        provider: 'guest',
        avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=Guest',
      },
    }
    localStorage.setItem('fitos_session', JSON.stringify(session))
    toast('Logged in as Guest (offline-only)', { icon: '🔑' })
    onAuthComplete(session)
  }

  const handlePasswordReset = async (e) => {
    e.preventDefault()
    if (!email) {
      toast.error('Please enter your email')
      return
    }

    setIsLoading(true)
    triggerHapticFeedback()

    try {
      await new Promise((resolve) => setTimeout(resolve, 1200))
      toast.success('Password reset link sent to ' + email, { duration: 5000 })
      setView('login')
    } catch (err) {
      toast.error('Failed to send reset link')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 bg-zinc-950 text-white relative overflow-hidden"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      {/* Visual background elements matching FitOS style */}
      <div
        className="fixed -top-20 -left-20 w-96 h-96 rounded-full pointer-events-none glow-breathe"
        style={{ background: 'rgba(249,115,22,0.06)', filter: 'blur(120px)' }}
      />
      <div
        className="fixed -bottom-20 -right-20 w-96 h-96 rounded-full pointer-events-none"
        style={{ background: 'rgba(236,72,153,0.05)', filter: 'blur(120px)' }}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md bg-zinc-900/80 border border-zinc-800/80 backdrop-blur-xl rounded-3xl p-8 relative z-10 shadow-2xl"
      >
        {/* Branding header */}
        <div className="text-center mb-8">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 shadow-[0_0_20px_rgba(249,115,22,0.3)] animate-pulse"
            style={{ background: 'linear-gradient(135deg,#f97316,#ec4899)' }}
          >
            ⚡
          </div>
          <h1
            className="text-2xl font-black tracking-tight"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            FitOS Accounts
          </h1>
          <p className="text-zinc-500 text-xs mt-1.5 font-medium">
            Secure cloud synchronization & personal health engine
          </p>
        </div>

        <AnimatePresence mode="wait">
          {view === 'login' && (
            <motion.form
              key="login"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              onSubmit={handleEmailLogin}
              className="space-y-4"
            >
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm focus:outline-none focus:border-orange-500/50 transition-colors"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setView('forgot')}
                    className="text-[11px] font-semibold text-orange-400 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm focus:outline-none focus:border-orange-500/50 transition-colors"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-500/50 text-white rounded-xl text-sm font-bold shadow-lg shadow-orange-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <span className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                ) : (
                  'Sign In with Email'
                )}
              </button>

              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-zinc-800"></div>
                <span className="flex-shrink mx-4 text-[10px] font-bold uppercase tracking-wider text-zinc-600">
                  Or continue with
                </span>
                <div className="flex-grow border-t border-zinc-800"></div>
              </div>

              {/* Third-party social button & guest */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isLoading}
                  className="flex items-center justify-center gap-2 py-3 bg-zinc-950 border border-zinc-800 hover:bg-zinc-800/50 rounded-xl text-xs font-semibold transition-colors"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#EA4335"
                      d="M12 5.04c1.66 0 3.2.57 4.38 1.69l3.27-3.27C17.67 1.48 14.98 1 12 1 7.35 1 3.37 3.68 1.4 7.6l3.9 3.02C6.27 7.7 8.87 5.04 12 5.04z"
                    />
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.81-.07-1.59-.2-2.36H12v4.51h6.46c-.29 1.48-1.14 2.73-2.4 3.58l3.76 2.91c2.2-2.03 3.67-5.01 3.67-8.64z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.3 14.38c-.24-.71-.38-1.47-.38-2.26s.14-1.55.38-2.26L1.4 6.84C.51 8.62 0 10.61 0 12.72s.51 4.1 1.4 5.88l3.9-3.02C5.02 14.83 5.02 14.5 5.3 14.38z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c3.24 0 5.97-1.07 7.96-2.91l-3.76-2.91c-1.1.74-2.5 1.18-4.2 1.18-3.13 0-5.73-2.66-6.7-6.02l-3.9 3.02C3.37 20.32 7.35 23 12 23z"
                    />
                  </svg>
                  Google
                </button>
                <button
                  type="button"
                  onClick={handleGuestMode}
                  disabled={isLoading}
                  className="flex items-center justify-center gap-2 py-3 bg-zinc-950 border border-zinc-800 hover:bg-zinc-800/50 rounded-xl text-xs font-semibold transition-colors text-zinc-400"
                >
                  👤 Guest Mode
                </button>
              </div>

              <div className="text-center pt-2">
                <span className="text-xs text-zinc-500">Don't have an account? </span>
                <button
                  type="button"
                  onClick={() => setView('signup')}
                  className="text-xs font-bold text-orange-400 hover:underline"
                >
                  Sign Up
                </button>
              </div>
            </motion.form>
          )}

          {view === 'signup' && (
            <motion.form
              key="signup"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              onSubmit={handleEmailSignup}
              className="space-y-4"
            >
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="John Doe"
                  className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm focus:outline-none focus:border-orange-500/50 transition-colors"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm focus:outline-none focus:border-orange-500/50 transition-colors"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                  Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="•••••••• (Min. 6 chars)"
                  className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm focus:outline-none focus:border-orange-500/50 transition-colors"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm focus:outline-none focus:border-orange-500/50 transition-colors"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-500/50 text-white rounded-xl text-sm font-bold shadow-lg shadow-orange-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <span className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                ) : (
                  'Create Account'
                )}
              </button>

              <div className="text-center pt-2">
                <span className="text-xs text-zinc-500">Already have an account? </span>
                <button
                  type="button"
                  onClick={() => setView('login')}
                  className="text-xs font-bold text-orange-400 hover:underline"
                >
                  Sign In
                </button>
              </div>
            </motion.form>
          )}

          {view === 'forgot' && (
            <motion.form
              key="forgot"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              onSubmit={handlePasswordReset}
              className="space-y-4"
            >
              <p className="text-xs text-zinc-400 leading-relaxed">
                Enter your registered email address and we'll send a password recovery request link.
              </p>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm focus:outline-none focus:border-orange-500/50 transition-colors"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-500/50 text-white rounded-xl text-sm font-bold shadow-lg shadow-orange-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <span className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                ) : (
                  'Send Reset Instructions'
                )}
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => setView('login')}
                  className="text-xs font-bold text-zinc-400 hover:text-white transition-colors flex items-center justify-center gap-1 mx-auto"
                >
                  ← Back to Login
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
