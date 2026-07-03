import React, { createContext, useContext, useState, useEffect } from 'react'

const ThemeCtx = createContext(null)

export function useTheme() {
  return useContext(ThemeCtx)
}

export function ThemeProvider({ children }) {
  // Theme state: 'light' | 'dark' | 'system' | 'amoled' | 'auto'
  const [themeMode, setThemeMode] = useState(() => {
    return localStorage.getItem('fitos_theme_mode') || 'system'
  })

  // Accent color state: 'orange' | 'blue' | 'green' | 'purple' | 'red' | 'pink' | 'cyan'
  const [accentColor, setAccentColor] = useState(() => {
    return localStorage.getItem('fitos_accent_color') || 'orange'
  })

  // Advanced Dashboard Appearance States
  const [density, setDensity] = useState(() => localStorage.getItem('fitos_density') || 'standard')
  const [elevation, setElevation] = useState(() => localStorage.getItem('fitos_elevation') || 'low')
  const [glassEffect, setGlassEffect] = useState(
    () => localStorage.getItem('fitos_glass_effect') || 'frosted'
  )
  const [minimalMode, setMinimalMode] = useState(
    () => localStorage.getItem('fitos_minimal_mode') === 'true'
  )
  const [geometry, setGeometry] = useState(
    () => localStorage.getItem('fitos_geometry') || 'standard'
  )

  // Accessibility States
  const [highContrast, setHighContrast] = useState(
    () => localStorage.getItem('fitos_high_contrast') === 'true'
  )
  const [largeText, setLargeText] = useState(
    () => localStorage.getItem('fitos_large_text') === 'true'
  )
  const [reducedMotion, setReducedMotion] = useState(
    () => localStorage.getItem('fitos_reduced_motion') === 'true'
  )
  const [focusIndicators, setFocusIndicators] = useState(
    () => localStorage.getItem('fitos_focus_indicators') === 'true'
  )

  // Unified transition effect to handle smooth theme switches
  useEffect(() => {
    // Check if we are already mounted to skip the initial mount flash
    if (!window.__fitos_mounted) {
      window.__fitos_mounted = true
      return
    }

    // Skip the transition if Reduced Motion is enabled
    if (reducedMotion) return

    const root = document.documentElement
    root.classList.add('theme-transitioning')

    const timer = setTimeout(() => {
      root.classList.remove('theme-transitioning')
    }, 400)

    return () => clearTimeout(timer)
  }, [
    themeMode,
    accentColor,
    density,
    elevation,
    glassEffect,
    geometry,
    highContrast,
    largeText,
    reducedMotion,
    focusIndicators,
  ])

  useEffect(() => {
    localStorage.setItem('fitos_theme_mode', themeMode)
  }, [themeMode])

  useEffect(() => {
    localStorage.setItem('fitos_accent_color', accentColor)
  }, [accentColor])

  useEffect(() => {
    const root = document.documentElement

    // Helper to apply actual active classes
    const applyTheme = (actual) => {
      root.classList.remove('theme-light', 'theme-dark', 'theme-amoled')
      if (actual === 'light') {
        root.classList.add('theme-light')
      } else if (actual === 'amoled') {
        root.classList.add('theme-amoled')
      } else {
        root.classList.add('theme-dark') // Default is dark
      }
    }

    // Determine target theme base on themeMode
    if (themeMode === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      const handleSystemChange = (e) => {
        applyTheme(e.matches ? 'dark' : 'light')
      }
      // Initial apply
      applyTheme(mediaQuery.matches ? 'dark' : 'light')
      mediaQuery.addEventListener('change', handleSystemChange)
      return () => mediaQuery.removeEventListener('change', handleSystemChange)
    } else if (themeMode === 'auto') {
      // Automatic Theme based on time (Light during 7am - 7pm, Dark/AMOLED otherwise)
      const updateAutoTheme = () => {
        const hour = new Date().getHours()
        const isDaytime = hour >= 7 && hour < 19
        applyTheme(isDaytime ? 'light' : 'amoled')
      }
      updateAutoTheme()
      const interval = setInterval(updateAutoTheme, 60000)
      return () => clearInterval(interval)
    } else {
      applyTheme(themeMode)
    }
  }, [themeMode])

  useEffect(() => {
    const root = document.documentElement
    // Remove old accent classes
    root.classList.forEach((cls) => {
      if (cls.startsWith('accent-')) {
        root.classList.remove(cls)
      }
    })
    // Add current accent class
    root.classList.add(`accent-${accentColor}`)
  }, [accentColor])

  // Advanced Appearance effects
  useEffect(() => {
    localStorage.setItem('fitos_density', density)
    const root = document.documentElement
    root.classList.remove('density-compact', 'density-standard', 'density-spacious')
    root.classList.add(`density-${density}`)
  }, [density])

  useEffect(() => {
    localStorage.setItem('fitos_elevation', elevation)
    const root = document.documentElement
    root.classList.remove('elevation-flat', 'elevation-low', 'elevation-high', 'elevation-glowing')
    root.classList.add(`elevation-${elevation}`)
  }, [elevation])

  useEffect(() => {
    localStorage.setItem('fitos_glass_effect', glassEffect)
    const root = document.documentElement
    root.classList.remove('glass-none', 'glass-subtle', 'glass-frosted')
    root.classList.add(`glass-${glassEffect}`)
  }, [glassEffect])

  useEffect(() => {
    localStorage.setItem('fitos_minimal_mode', String(minimalMode))
    const root = document.documentElement
    if (minimalMode) {
      root.classList.add('minimal-mode')
    } else {
      root.classList.remove('minimal-mode')
    }
  }, [minimalMode])

  useEffect(() => {
    localStorage.setItem('fitos_geometry', geometry)
    const root = document.documentElement
    root.classList.remove('geom-sharp', 'geom-standard', 'geom-pill')
    root.classList.add(`geom-${geometry}`)

    const geomRadius =
      {
        sharp: '4px',
        standard: '16px',
        pill: '28px',
      }[geometry] || '16px'
    root.style.setProperty('--border-radius-card', geomRadius)
  }, [geometry])

  // Accessibility effects
  useEffect(() => {
    localStorage.setItem('fitos_high_contrast', String(highContrast))
    const root = document.documentElement
    if (highContrast) {
      root.classList.add('accessibility-high-contrast')
    } else {
      root.classList.remove('accessibility-high-contrast')
    }
  }, [highContrast])

  useEffect(() => {
    localStorage.setItem('fitos_large_text', String(largeText))
    const root = document.documentElement
    if (largeText) {
      root.classList.add('accessibility-large-text')
    } else {
      root.classList.remove('accessibility-large-text')
    }
  }, [largeText])

  useEffect(() => {
    localStorage.setItem('fitos_reduced_motion', String(reducedMotion))
    const root = document.documentElement
    if (reducedMotion) {
      root.classList.add('accessibility-reduced-motion')
    } else {
      root.classList.remove('accessibility-reduced-motion')
    }
  }, [reducedMotion])

  useEffect(() => {
    localStorage.setItem('fitos_focus_indicators', String(focusIndicators))
    const root = document.documentElement
    if (focusIndicators) {
      root.classList.add('accessibility-focus-indicators')
    } else {
      root.classList.remove('accessibility-focus-indicators')
    }
  }, [focusIndicators])

  return (
    <ThemeCtx.Provider
      value={{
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
      }}
    >
      {children}
    </ThemeCtx.Provider>
  )
}
