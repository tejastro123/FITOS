import React from 'react'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, act, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'

import FAB from '../components/FAB.jsx'

import { ThemeProvider } from '../hooks/useTheme.jsx'

describe('FAB Quick Actions Component', () => {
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

  it('renders initial closed state containing only the toggle trigger button', () => {
    render(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <FAB />
        </ThemeProvider>
      </QueryClientProvider>
    )

    // The main trigger button should display plus icon or emoji ➕
    const triggerBtn = screen.getByText('➕')
    expect(triggerBtn).toBeTruthy()

    // Sub-menu actions should NOT be visible when closed
    expect(screen.queryByTitle('Log 250ml Water')).toBeNull()
    expect(screen.queryByTitle('Log 1,000 Steps')).toBeNull()
  })

  it('expands sub-actions menu when trigger button is clicked', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <FAB />
        </ThemeProvider>
      </QueryClientProvider>
    )

    const triggerBtn = screen.getByText('➕')

    // Click trigger to expand FAB
    await act(async () => {
      triggerBtn.click()
    })

    // Now actions should be rendered on-screen
    expect(screen.getByTitle('Log 250ml Water')).toBeTruthy()
    expect(screen.getByTitle('Log 1,000 Steps')).toBeTruthy()
    expect(screen.getByTitle('Cycle Theme Mode')).toBeTruthy()
    expect(screen.getByTitle('AI Command Palette')).toBeTruthy()
    expect(screen.getByTitle('Export & Share')).toBeTruthy()
  })

  it('dispatches custom event and closes menu when water logging action is triggered', async () => {
    const customEventSpy = vi.fn()
    window.addEventListener('fitos-cmd-log-water', customEventSpy)

    render(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <FAB />
        </ThemeProvider>
      </QueryClientProvider>
    )

    const triggerBtn = screen.getByText('➕')
    await act(async () => {
      triggerBtn.click()
    })

    const waterBtn = screen.getByTitle('Log 250ml Water')
    await act(async () => {
      waterBtn.click()
    })

    // Custom event should have been dispatched
    expect(customEventSpy).toHaveBeenCalled()

    // Menu should be closed
    expect(screen.queryByTitle('Log 250ml Water')).toBeNull()

    // Cleanup listener
    window.removeEventListener('fitos-cmd-log-water', customEventSpy)
  })
})
