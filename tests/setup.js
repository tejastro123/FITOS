import { vi } from 'vitest'

import 'fake-indexeddb/auto'
import React from 'react'

global.React = React
window.React = React

// Mock LocalStorage
const localStorageMock = (() => {
  let store = {}
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => {
      store[key] = String(value)
    },
    removeItem: (key) => {
      delete store[key]
    },
    clear: () => {
      store = {}
    },
  }
})()

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
})

// Mock matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn().mockImplementation((event, cb) => {
      if (event === 'change') {
        window.mediaQueryListener = cb
      }
    }),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

// Mock ResizeObserver
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// Mock nativeBridge
global.nativeBridge = {
  triggerHaptic: vi.fn(),
  scheduleNotification: vi.fn(),
  takePhoto: vi.fn(),
  share: vi.fn(),
}

// Mock framer-motion to render synchronously in testing environment
vi.mock('framer-motion', () => ({
  motion: {
    div: React.forwardRef(({ children, whileHover, whileTap, ...props }, ref) =>
      React.createElement('div', { ref, ...props }, children)
    ),
    button: React.forwardRef(({ children, whileHover, whileTap, ...props }, ref) =>
      React.createElement('button', { ref, ...props }, children)
    ),
    circle: React.forwardRef(({ children, whileHover, whileTap, ...props }, ref) =>
      React.createElement('circle', { ref, ...props }, children)
    ),
    span: React.forwardRef(({ children, whileHover, whileTap, ...props }, ref) =>
      React.createElement('span', { ref, ...props }, children)
    ),
  },
  AnimatePresence: ({ children }) => React.createElement(React.Fragment, null, children),
}))

// Clean up mocks after each test
afterEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
})
