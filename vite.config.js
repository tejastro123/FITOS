import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const capacitorFallbackPlugin = () => {
  return {
    name: 'capacitor-fallback-plugin',
    async resolveId(source, importer, options) {
      if (source.startsWith('@capacitor/') || source.startsWith('@capgo/')) {
        if (source === '\0capacitor-mock') return source
        const resolved = await this.resolve(source, importer, { skipSelf: true })
        if (!resolved) {
          return '\0capacitor-mock'
        }
        return resolved
      }
      return null
    },
    load(id) {
      if (id === '\0capacitor-mock') {
        return `
          export const Camera = {
            getPhoto: async () => ({ webPath: '' })
          };
          export const Haptics = {
            notification: async () => {},
            impact: async () => {},
            selectionChanged: async () => {}
          };
          export const LocalNotifications = {
            checkPermissions: async () => ({ display: 'granted' }),
            requestPermissions: async () => ({ display: 'granted' }),
            schedule: async () => {}
          };
          export const Health = {
            isAvailable: async () => ({ value: false })
          };
          export const App = {
            addListener: () => ({ remove: () => {} })
          };
          export const BackgroundTask = {
            beforeExit: async () => 'mock-task-id',
            finish: () => {}
          };
          export const Capacitor = {
            isNativePlatform: () => false
          };
          export default {
            Camera, Haptics, LocalNotifications, Health, App, BackgroundTask, Capacitor
          };
        `
      }
      return null
    },
  }
}

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('.', import.meta.url)),
      '@components': fileURLToPath(new URL('./components', import.meta.url)),
      '@hooks': fileURLToPath(new URL('./hooks', import.meta.url)),
      '@services': fileURLToPath(new URL('./services', import.meta.url)),
      '@store': fileURLToPath(new URL('./store', import.meta.url)),
      '@utils': fileURLToPath(new URL('./utils', import.meta.url)),
      '@data': fileURLToPath(new URL('./data.js', import.meta.url)),
    },
  },
  plugins: [
    capacitorFallbackPlugin(),
    tailwindcss(),
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'masked-icon.svg'],
      manifest: {
        name: 'FitOS X Health System',
        short_name: 'FitOS X',
        description: 'FitOS X - Personal Health and Weight Loss Operating System',
        theme_color: '#09090b',
        background_color: '#09090b',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
        shortcuts: [
          {
            name: 'Log Meal',
            short_name: 'Meal',
            description: 'Log a new meal intake',
            url: '/nutrition?action=log-meal',
            icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }],
          },
          {
            name: 'Add Water',
            short_name: 'Water',
            description: 'Log water hydration',
            url: '/water?action=add-water',
            icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }],
          },
          {
            name: 'Log Weight',
            short_name: 'Weight',
            description: 'Track daily body weight',
            url: '/progress?action=log-weight',
            icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }],
          },
          {
            name: 'Add Steps',
            short_name: 'Steps',
            description: 'Update walking steps today',
            url: '/steps?action=add-steps',
            icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }],
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff,woff2,ttf}'],
        // Precache offline fallback page
        additionalManifestEntries: [{ url: '/offline.html', revision: '1' }],
        // Navigation fallback: serve app shell for all nav requests, offline page if even that fails
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/(api|_capacitor)/],
        runtimeCaching: [
          // Google Fonts — CacheFirst, 1yr TTL
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'fitos-google-fonts-styles',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'fitos-google-fonts-webfonts',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          // CDN images/assets — StaleWhileRevalidate
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|ico)$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'fitos-images',
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          // JS/CSS bundles — StaleWhileRevalidate with 30d expiry
          {
            urlPattern: /\.(?:js|css)$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'fitos-static-assets',
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
        ],
      },
    }),
  ],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './tests/setup.js',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      all: true,
      include: ['utils/calculations.js', 'hooks/useTheme.jsx', 'services/db.js'],
      exclude: ['node_modules', 'dist', 'tests'],
      thresholds: {
        statements: 95,
        functions: 75,
        branches: 90,
        lines: 95,
      },
    },
  },
})
