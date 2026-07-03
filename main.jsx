import { StrictMode } from 'react'

import { createRoot } from 'react-dom/client'

import { BrowserRouter } from 'react-router-dom'

import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'

import './index.css'
import { registerSW } from 'virtual:pwa-register'

import { ThemeProvider } from './hooks/useTheme.jsx'

import App from './app.jsx'

// Sync React Query's onlineManager with the browser's connectivity events
// This makes RQ pause mutations/refetches when offline and resume on reconnect
onlineManager.setEventListener((setOnline) => {
  const onOnline = () => setOnline(true)
  const onOffline = () => setOnline(false)
  window.addEventListener('online', onOnline)
  window.addEventListener('offline', onOffline)
  return () => {
    window.removeEventListener('online', onOnline)
    window.removeEventListener('offline', onOffline)
  }
})

// Offline-first QueryClient:
// - Long staleTime + gcTime: data stays fresh in memory and cache even offline
// - networkMode 'offlineFirst': queries run from cache without waiting for network
// - No refetch on reconnect for non-critical queries (sync engine handles it)
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      refetchOnReconnect: false, // sync engine handles reconnect flush
      retry: 1,
      staleTime: 10 * 60 * 1000, // 10 min — keep data fresh in memory
      gcTime: 60 * 60 * 1000, // 1 hour — keep data in cache after unmount
      networkMode: 'offlineFirst', // serve from cache immediately, then revalidate
    },
    mutations: {
      networkMode: 'offlineFirst', // mutations run immediately, queue for sync
      retry: 0,
    },
  },
})

// Service Worker registration — announce offline-ready state
if ('serviceWorker' in navigator) {
  const updateSW = registerSW({
    onNeedRefresh() {
      if (confirm('A new version of FitOS X is available. Reload now to update?')) {
        updateSW(true)
      }
    },
    onOfflineReady() {
      console.log('[FitOS] App fully cached. Works 100% offline.')
      // Dispatch so OfflineBanner or any listener can react
      window.dispatchEvent(new CustomEvent('fitos-sw-offline-ready'))
    },
  })
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ThemeProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </StrictMode>
)
