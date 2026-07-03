import React from 'react'
import { nativeBridge } from '../services/native.js'

export default function SettingsTheme({
  themeMode,
  setThemeMode,
  accentColor,
  setAccentColor,
  density,
  setDensity,
  elevation,
  setElevation,
  glassEffect,
  setGlassEffect,
  minimalMode,
  setMinimalMode,
  geometry,
  setGeometry,
  highContrast,
  setHighContrast,
  largeText,
  setLargeText,
  reducedMotion,
  setReducedMotion,
  focusIndicators,
  setFocusIndicators,
  hapticsEnabled,
  toggleHapticsSetting,
  gestureSwipeTabs,
  setGestureSwipeTabs,
  gestureSensitivity,
  setGestureSensitivity,
}) {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* 1. Brightness Mode */}
      <div
        className="glass-panel rounded-2xl p-6"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-4 flex items-center gap-2">
          <span>☀️</span> Brightness Mode
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            {
              id: 'light',
              label: 'Light Mode',
              icon: '☀️',
              desc: 'Crisp daytime view',
            },
            { id: 'dark', label: 'Dark Mode', icon: '🌙', desc: 'Sleek dark view' },
            {
              id: 'amoled',
              label: 'AMOLED Black',
              icon: '🕶️',
              desc: 'Battery saver',
            },
            {
              id: 'system',
              label: 'System Default',
              icon: '💻',
              desc: 'Matches device',
            },
            {
              id: 'auto',
              label: 'Automatic Theme',
              icon: '⏰',
              desc: 'Auto sunrise/set',
            },
          ].map((mode) => (
            <button
              key={mode.id}
              onClick={() => {
                setThemeMode(mode.id)
                if (hapticsEnabled) nativeBridge.triggerHaptic('light')
              }}
              className={`flex flex-col items-center justify-between p-4 rounded-xl border text-center transition-all cursor-pointer active:scale-95 ${
                themeMode === mode.id
                  ? 'border-[var(--accent)] bg-[rgba(var(--accent-rgb),0.08)]'
                  : 'border-zinc-800/40 bg-zinc-900/40 hover:border-zinc-700/60'
              }`}
            >
              <span className="text-2xl mb-2">{mode.icon}</span>
              <span className="text-xs font-bold text-white mb-1">{mode.label}</span>
              <span className="text-[10px] text-zinc-400 leading-tight">{mode.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 2. Accent Color */}
      <div
        className="glass-panel rounded-2xl p-6"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-4 flex items-center gap-2">
          <span>🎨</span> Accent Theme Color
        </h3>
        <div className="grid grid-cols-3 sm:grid-cols-7 gap-3">
          {[
            { id: 'orange', label: 'Orange', color: '#f97316' },
            { id: 'blue', label: 'Blue', color: '#3b82f6' },
            { id: 'green', label: 'Green', color: '#10b981' },
            { id: 'purple', label: 'Purple', color: '#8b5cf6' },
            { id: 'red', label: 'Red', color: '#ef4444' },
            { id: 'pink', label: 'Pink', color: '#ec4899' },
            { id: 'cyan', label: 'Cyan', color: '#06b6d4' },
          ].map((colorItem) => (
            <button
              key={colorItem.id}
              onClick={() => {
                setAccentColor(colorItem.id)
                if (hapticsEnabled) nativeBridge.triggerHaptic('light')
              }}
              className={`flex flex-col items-center p-3 rounded-xl border transition-all cursor-pointer active:scale-95 ${
                accentColor === colorItem.id
                  ? 'border-[var(--accent)] bg-[rgba(var(--accent-rgb),0.08)]'
                  : 'border-zinc-800/40 bg-zinc-900/40 hover:border-zinc-700/60'
              }`}
            >
              <div
                className="w-8 h-8 rounded-full mb-2 flex items-center justify-center border-2 border-white/10"
                style={{
                  backgroundColor: colorItem.color,
                  boxShadow:
                    accentColor === colorItem.id ? `0 0 12px ${colorItem.color}` : 'none',
                }}
              >
                {accentColor === colorItem.id && (
                  <span className="text-white text-xs font-bold">✓</span>
                )}
              </div>
              <span className="text-[11px] font-semibold text-zinc-200">{colorItem.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 3. Geometry & Layout Density Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Corner Roundness */}
        <div
          className="glass-panel rounded-2xl p-6"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-1 flex items-center gap-2">
            <span>📐</span> Rounded Corners
          </h3>
          <p className="text-[11px] text-zinc-500 mb-4">
            Set corner roundness for all dashboard card items.
          </p>
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'sharp', label: 'Sharp Corners', radius: '4px', desc: 'Minimalist & flat' },
              {
                id: 'standard',
                label: 'Standard Rounded',
                radius: '16px',
                desc: 'Balanced styling',
              },
              { id: 'pill', label: 'Extra Curved', radius: '28px', desc: 'Soft modern look' },
            ].map((geom) => (
              <button
                key={geom.id}
                onClick={() => {
                  setGeometry(geom.id)
                  if (hapticsEnabled) nativeBridge.triggerHaptic('light')
                }}
                className={`flex flex-col items-center justify-between p-3 rounded-xl border text-center transition-all cursor-pointer active:scale-95 ${
                  geometry === geom.id
                    ? 'border-[var(--accent)] bg-[rgba(var(--accent-rgb),0.08)]'
                    : 'border-zinc-800/40 bg-zinc-900/40 hover:border-zinc-700/60'
                }`}
              >
                <div
                  className="w-12 h-6 border border-dashed border-zinc-650 mb-2 bg-zinc-800/20"
                  style={{ borderRadius: geom.radius }}
                />
                <span className="text-xs font-bold text-white mb-0.5">{geom.label}</span>
                <span className="text-[9px] text-zinc-400 leading-tight">{geom.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Layout Density */}
        <div
          className="glass-panel rounded-2xl p-6"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-1 flex items-center gap-2">
            <span>📏</span> Layout Density
          </h3>
          <p className="text-[11px] text-zinc-500 mb-4">
            Toggle between Compact, Standard, or Spacious views.
          </p>
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'compact', label: 'Compact Mode', icon: '🔍', desc: 'High data density' },
              {
                id: 'standard',
                label: 'Standard Spacing',
                icon: '📏',
                desc: 'Balanced density',
              },
              { id: 'spacious', label: 'Spacious Mode', icon: '📐', desc: 'Relaxed space' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setDensity(item.id)
                  if (hapticsEnabled) nativeBridge.triggerHaptic('light')
                }}
                className={`flex flex-col items-center justify-between p-3 rounded-xl border text-center transition-all cursor-pointer active:scale-95 ${
                  density === item.id
                    ? 'border-[var(--accent)] bg-[rgba(var(--accent-rgb),0.08)]'
                    : 'border-zinc-800/40 bg-zinc-900/40 hover:border-zinc-700/60'
                }`}
              >
                <span className="text-xl mb-1">{item.icon}</span>
                <span className="text-xs font-bold text-white mb-0.5">{item.label}</span>
                <span className="text-[9px] text-zinc-400 leading-tight">{item.desc}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Card Elevation & Glass Effects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card Elevation */}
        <div
          className="glass-panel rounded-2xl p-6"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-1 flex items-center gap-2">
            <span>✨</span> Card Elevation
          </h3>
          <p className="text-[11px] text-zinc-500 mb-4">
            Adjust shadow levels and visual depth.
          </p>
          <div className="grid grid-cols-4 gap-2">
            {[
              { id: 'flat', label: 'Flat', desc: 'No shadows' },
              { id: 'low', label: 'Low', desc: 'Subtle shadow' },
              { id: 'high', label: 'High', desc: 'Deep depth' },
              { id: 'glowing', label: 'Glowing', desc: 'Accent glow' },
            ].map((el) => (
              <button
                key={el.id}
                onClick={() => {
                  setElevation(el.id)
                  if (hapticsEnabled) nativeBridge.triggerHaptic('light')
                }}
                className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all cursor-pointer active:scale-95 ${
                  elevation === el.id
                    ? 'border-[var(--accent)] bg-[rgba(var(--accent-rgb),0.08)]'
                    : 'border-zinc-800/40 bg-zinc-900/40 hover:border-zinc-700/60'
                }`}
              >
                <span className="text-xs font-bold text-white mb-0.5">{el.label}</span>
                <span className="text-[9px] text-zinc-400 leading-tight">{el.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Glass Effect */}
        <div
          className="glass-panel rounded-2xl p-6"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-1 flex items-center gap-2">
            <span>🔮</span> Glass Effect
          </h3>
          <p className="text-[11px] text-zinc-500 mb-4">
            Control panel backdrop opacity and blur levels.
          </p>
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'none', label: 'None (Solid)', desc: 'Flat background' },
              { id: 'subtle', label: 'Subtle Blur', desc: 'Light translucency' },
              { id: 'frosted', label: 'Frosted Glass', desc: 'Frosted premium blur' },
            ].map((gl) => (
              <button
                key={gl.id}
                onClick={() => {
                  setGlassEffect(gl.id)
                  if (hapticsEnabled) nativeBridge.triggerHaptic('light')
                }}
                className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all cursor-pointer active:scale-95 ${
                  glassEffect === gl.id
                    ? 'border-[var(--accent)] bg-[rgba(var(--accent-rgb),0.08)]'
                    : 'border-zinc-800/40 bg-zinc-900/40 hover:border-zinc-700/60'
                }`}
              >
                <span className="text-xs font-bold text-white mb-0.5">{gl.label}</span>
                <span className="text-[9px] text-zinc-400 leading-tight">{gl.desc}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 5. Minimal Mode & Design Specs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Minimal Mode Toggle */}
        <div
          className="glass-panel rounded-2xl p-6 flex flex-col justify-between"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <div>
            <div className="flex justify-between items-center mb-1">
              <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
                <span>🧘</span> Minimal Mode
              </h3>
              <span className="text-[10px] bg-[var(--accent)]/15 text-[var(--accent)] px-2 py-0.5 rounded-full font-bold">
                Zen Focus
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 mb-4">
              Hide sparkles, disable micro-animations, remove glows, and use clean solid designs to stay fully focused.
            </p>
          </div>

          <div className="flex items-center justify-between bg-zinc-950/40 p-4 rounded-xl border border-zinc-800/40">
            <div>
              <div className="text-xs font-bold text-white">Enable Minimal Mode</div>
              <div className="text-[9px] text-zinc-500 mt-0.5">
                Removes gradient accents and glow cards.
              </div>
            </div>
            <button
              onClick={() => {
                setMinimalMode(!minimalMode)
                if (hapticsEnabled) nativeBridge.triggerHaptic('medium')
              }}
              className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer ${
                minimalMode ? 'bg-[var(--accent)]' : 'bg-zinc-800'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  minimalMode ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Design System Preview playground */}
        <div
          className="glass-panel rounded-2xl p-6 relative overflow-hidden"
          style={{ border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-4 flex items-center gap-2">
            <span>⚙️</span> Design System Tokens
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="text-[11px] font-bold text-zinc-400">Active Variables</h4>
              <div className="space-y-1.5 font-mono text-[9px] text-zinc-500">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded"
                    style={{ backgroundColor: 'var(--accent)' }}
                  />
                  <span>--accent ({accentColor})</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-zinc-900" />
                  <span>--density ({density})</span>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded"
                    style={{
                      borderRadius:
                        geometry === 'sharp' ? '4px' : geometry === 'pill' ? '12px' : '8px',
                      border: '1px dashed #555',
                    }}
                  />
                  <span>--radius ({geometry})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px]">✨</span>
                  <span>--elevation ({elevation})</span>
                </div>
              </div>
            </div>

            <div className="p-3 bg-zinc-950/40 border border-zinc-800/60 rounded-xl space-y-1">
              <p className="text-[9px] text-zinc-500 font-mono">Typography Spec:</p>
              <p className="text-sm font-bold font-display text-white">Space Grotesk</p>
              <p className="text-[10px] text-zinc-400 leading-snug">
                Inter for ultra body legibility.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Accessibility Controls */}
      <div
        className="glass-panel rounded-2xl p-6"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="flex justify-between items-center mb-1">
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
            <span>♿</span> Accessibility Controls
          </h3>
          <span className="text-[10px] bg-emerald-500/15 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
            WCAG Compliant
          </span>
        </div>
        <p className="text-[11px] text-zinc-500 mb-6">
          Tailor the system experience to suit your exact reading, animation, and interaction preferences.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* High Contrast */}
          <div className="flex items-center justify-between bg-zinc-950/40 p-4 rounded-xl border border-zinc-800/40">
            <div className="space-y-0.5 pr-2">
              <div className="text-xs font-bold text-white">High Contrast</div>
              <p className="text-[9px] text-zinc-500 leading-snug">
                Boosts text brightness & border contrast ratios.
              </p>
            </div>
            <button
              onClick={() => {
                setHighContrast(!highContrast)
                if (hapticsEnabled) nativeBridge.triggerHaptic('light')
              }}
              className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer flex-shrink-0 ${
                highContrast ? 'bg-[var(--accent)]' : 'bg-zinc-800'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  highContrast ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Large Text */}
          <div className="flex items-center justify-between bg-zinc-950/40 p-4 rounded-xl border border-zinc-800/40">
            <div className="space-y-0.5 pr-2">
              <div className="text-xs font-bold text-white">Large Text</div>
              <p className="text-[9px] text-zinc-500 leading-snug">
                Scales up default font sizes for easier reading.
              </p>
            </div>
            <button
              onClick={() => {
                setLargeText(!largeText)
                if (hapticsEnabled) nativeBridge.triggerHaptic('light')
              }}
              className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer flex-shrink-0 ${
                largeText ? 'bg-[var(--accent)]' : 'bg-zinc-800'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  largeText ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Reduced Motion */}
          <div className="flex items-center justify-between bg-zinc-950/40 p-4 rounded-xl border border-zinc-800/40">
            <div className="space-y-0.5 pr-2">
              <div className="text-xs font-bold text-white">Reduced Motion</div>
              <p className="text-[9px] text-zinc-500 leading-snug">
                Disables screen transition effects & keyframe loops.
              </p>
            </div>
            <button
              onClick={() => {
                setReducedMotion(!reducedMotion)
                if (hapticsEnabled) nativeBridge.triggerHaptic('light')
              }}
              className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer flex-shrink-0 ${
                reducedMotion ? 'bg-[var(--accent)]' : 'bg-zinc-800'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  reducedMotion ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Focus Indicators */}
          <div className="flex items-center justify-between bg-zinc-950/40 p-4 rounded-xl border border-zinc-800/40">
            <div className="space-y-0.5 pr-2">
              <div className="text-xs font-bold text-white">Focus Indicators</div>
              <p className="text-[9px] text-zinc-500 leading-snug">
                Draws outlines around focused elements for keyboard users.
              </p>
            </div>
            <button
              onClick={() => {
                setFocusIndicators(!focusIndicators)
                if (hapticsEnabled) nativeBridge.triggerHaptic('light')
              }}
              className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer flex-shrink-0 ${
                focusIndicators ? 'bg-[var(--accent)]' : 'bg-zinc-800'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  focusIndicators ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* 7. Mobile Gestures & Interaction Preferences */}
      <div
        className="glass-panel rounded-2xl p-6"
        style={{ border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="flex justify-between items-center mb-1">
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
            <span>📱</span> Interaction Preferences
          </h3>
          <span className="text-[10px] bg-orange-500/15 text-orange-400 px-2 py-0.5 rounded-full font-bold">
            Tactile & Fluid
          </span>
        </div>
        <p className="text-[11px] text-zinc-500 mb-6">
          Configure touch gesture sensitivities, tab navigation, and tactile haptic feedback preferences.
        </p>

        <div className="space-y-6">
          {/* Swipe Tab Switch Toggle */}
          <div className="flex items-center justify-between bg-zinc-950/40 p-4 rounded-xl border border-zinc-800/40">
            <div className="space-y-0.5 pr-2">
              <div className="text-xs font-bold text-white">Swipe Between Tabs</div>
              <p className="text-[9px] text-zinc-500 leading-snug">
                Swipe horizontally from left or right to cycle across navigation views.
              </p>
            </div>
            <button
              onClick={() => {
                const nextVal = !gestureSwipeTabs
                setGestureSwipeTabs(nextVal)
                localStorage.setItem('fitos_gesture_swipe_tabs', String(nextVal))
                if (hapticsEnabled) nativeBridge.triggerHaptic('light')
              }}
              className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer flex-shrink-0 ${
                gestureSwipeTabs ? 'bg-[var(--accent)]' : 'bg-zinc-800'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  gestureSwipeTabs ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Gesture Sensitivity Slider */}
          <div className="bg-zinc-950/40 p-4 rounded-xl border border-zinc-800/40 space-y-3">
            <div className="flex justify-between items-center">
              <div>
                <div className="text-xs font-bold text-white">
                  Gesture Detection Sensitivity
                </div>
                <p className="text-[9px] text-zinc-500 leading-snug">
                  Adjust the swipe threshold distance (shorter = more sensitive).
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-[var(--accent)] bg-[var(--accent)]/10 px-2.5 py-1 rounded">
                {gestureSensitivity}px
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-[10px] text-zinc-500 font-bold">Fast (30px)</span>
              <input
                type="range"
                min="30"
                max="150"
                step="5"
                value={gestureSensitivity}
                onChange={(e) => {
                  const val = Number(e.target.value)
                  setGestureSensitivity(val)
                  localStorage.setItem('fitos_gesture_sensitivity', String(val))
                }}
                className="flex-1 accent-[var(--accent)] h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-[10px] text-zinc-500 font-bold">Deliberate (150px)</span>
            </div>
          </div>

          {/* Haptic Toggle */}
          <div className="flex items-center justify-between bg-zinc-950/40 p-4 rounded-xl border border-zinc-800/40">
            <div className="space-y-0.5 pr-2">
              <div className="text-xs font-bold text-white">Global Haptic Feedback</div>
              <p className="text-[9px] text-zinc-500 leading-snug">
                Vibrate on success completions, button clicks, and goal unlocks.
              </p>
            </div>
            <button
              onClick={toggleHapticsSetting}
              className={`w-12 h-6 rounded-full transition-colors relative p-1 cursor-pointer flex-shrink-0 ${
                hapticsEnabled ? 'bg-[var(--accent)]' : 'bg-zinc-800'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  hapticsEnabled ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
