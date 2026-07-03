import React from 'react'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, act } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'

import { useProfile, useWater } from '../hooks/useFitQuery.js'
import { useTheme, ThemeProvider } from '../hooks/useTheme.jsx'

import { dbInstance } from '../services/db.js'

// Simple test component to consume useTheme
function ThemeConsumer() {
  const {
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
  } = useTheme()
  return (
    <div>
      <span data-testid="theme-mode">{themeMode}</span>
      <span data-testid="accent-color">{accentColor}</span>
      <span data-testid="density">{density}</span>
      <span data-testid="elevation">{elevation}</span>
      <span data-testid="glass-effect">{String(glassEffect)}</span>
      <span data-testid="minimal-mode">{String(minimalMode)}</span>
      <span data-testid="geometry">{geometry}</span>
      <span data-testid="high-contrast">{String(highContrast)}</span>
      <span data-testid="large-text">{String(largeText)}</span>
      <span data-testid="reduced-motion">{String(reducedMotion)}</span>
      <span data-testid="focus-indicators">{String(focusIndicators)}</span>

      <button onClick={() => setThemeMode('dark')} data-testid="btn-dark">
        Dark
      </button>
      <button onClick={() => setThemeMode('amoled')} data-testid="btn-amoled">
        Amoled
      </button>
      <button onClick={() => setThemeMode('auto')} data-testid="btn-auto">
        Auto
      </button>
      <button onClick={() => setThemeMode('system')} data-testid="btn-system">
        System
      </button>
      <button onClick={() => setAccentColor('blue')} data-testid="btn-blue">
        Blue
      </button>
      <button onClick={() => setDensity('comfortable')} data-testid="btn-density">
        Density
      </button>
      <button onClick={() => setElevation('high')} data-testid="btn-elevation">
        Elevation
      </button>
      <button onClick={() => setGlassEffect('subtle')} data-testid="btn-glass">
        Glass
      </button>
      <button onClick={() => setMinimalMode(!minimalMode)} data-testid="btn-minimal">
        Minimal
      </button>
      <button onClick={() => setGeometry('pill')} data-testid="btn-geometry">
        Geometry
      </button>
      <button onClick={() => setHighContrast(!highContrast)} data-testid="btn-high-contrast">
        HC
      </button>
      <button onClick={() => setLargeText(!largeText)} data-testid="btn-large-text">
        LT
      </button>
      <button onClick={() => setReducedMotion(!reducedMotion)} data-testid="btn-reduced-motion">
        RM
      </button>
      <button
        onClick={() => setFocusIndicators(!focusIndicators)}
        data-testid="btn-focus-indicators"
      >
        FI
      </button>
    </div>
  )
}

// Simple test component to consume useProfile query
function QueryConsumer() {
  const { data, isLoading } = useProfile()
  if (isLoading) return <span data-testid="loading">Loading...</span>
  return <span data-testid="profile-name">{data?.name || 'Empty'}</span>
}

describe('useTheme Custom Hook', () => {
  it('should provide default theme values and update correctly', async () => {
    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    )

    const themeEl = screen.getByTestId('theme-mode')
    const accentEl = screen.getByTestId('accent-color')

    expect(themeEl.textContent).toBe('system')
    expect(accentEl.textContent).toBe('orange')

    // Trigger theme update
    const btnDark = screen.getByTestId('btn-dark')
    await act(async () => {
      btnDark.click()
    })
    expect(themeEl.textContent).toBe('dark')
    expect(localStorage.getItem('fitos_theme_mode')).toBe('dark')

    // Trigger amoled update
    await act(async () => {
      screen.getByTestId('btn-amoled').click()
    })
    expect(themeEl.textContent).toBe('amoled')

    // Trigger auto update
    await act(async () => {
      screen.getByTestId('btn-auto').click()
    })
    expect(themeEl.textContent).toBe('auto')

    // Trigger system update
    await act(async () => {
      screen.getByTestId('btn-system').click()
    })
    expect(themeEl.textContent).toBe('system')

    // Invoke system prefers-color-scheme media listener
    if (window.mediaQueryListener) {
      await act(async () => {
        window.mediaQueryListener({ matches: true })
        window.mediaQueryListener({ matches: false })
      })
    }

    // Trigger accent update
    const btnBlue = screen.getByTestId('btn-blue')
    await act(async () => {
      btnBlue.click()
    })
    expect(accentEl.textContent).toBe('blue')
    expect(localStorage.getItem('fitos_accent_color')).toBe('blue')

    // Trigger all other modifiers for full coverage
    await act(async () => {
      screen.getByTestId('btn-density').click()
    })
    await act(async () => {
      screen.getByTestId('btn-elevation').click()
    })
    await act(async () => {
      screen.getByTestId('btn-glass').click()
    })
    await act(async () => {
      screen.getByTestId('btn-minimal').click()
    })
    await act(async () => {
      screen.getByTestId('btn-geometry').click()
    })
    await act(async () => {
      screen.getByTestId('btn-high-contrast').click()
    })
    await act(async () => {
      screen.getByTestId('btn-large-text').click()
    })
    await act(async () => {
      screen.getByTestId('btn-reduced-motion').click()
    })
    await act(async () => {
      screen.getByTestId('btn-focus-indicators').click()
    })

    // Wait for transition timer to fire
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 450))
    })

    expect(screen.getByTestId('density').textContent).toBe('comfortable')
    expect(screen.getByTestId('elevation').textContent).toBe('high')
    expect(screen.getByTestId('glass-effect').textContent).toBe('subtle')
    expect(screen.getByTestId('minimal-mode').textContent).toBe('true')
    expect(screen.getByTestId('geometry').textContent).toBe('pill')
    expect(screen.getByTestId('high-contrast').textContent).toBe('true')
    expect(screen.getByTestId('large-text').textContent).toBe('true')
    expect(screen.getByTestId('reduced-motion').textContent).toBe('true')
    expect(screen.getByTestId('focus-indicators').textContent).toBe('true')
  })
})

describe('React Query Customs Hooks', () => {
  let queryClient

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    })
  })

  it('should handle profile loading and data fetch state', async () => {
    // Seed in-memory database
    await dbInstance.put('profile', 'main', { name: 'Tejas Profile' })

    render(
      <QueryClientProvider client={queryClient}>
        <QueryConsumer />
      </QueryClientProvider>
    )

    // Initially in loading state
    expect(screen.getByTestId('loading')).toBeTruthy()

    // Wait for the query to resolve
    const nameEl = await screen.findByTestId('profile-name')
    expect(nameEl.textContent).toBe('Tejas Profile')
  })
})
