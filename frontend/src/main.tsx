import { dehydrate, hydrate, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import { BrowserRouter } from 'react-router-dom'

import { ApiError } from './api'
import App from './App.tsx'
import { preloadForPath } from './routes.ts'
import './index.css'
import { initAnalytics } from './lib/analytics'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
      // Retry network and server errors once; a 4xx (e.g. unknown project slug) won't change.
      retry: (failureCount, error) =>
        failureCount < 1 &&
        !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
})

declare global {
  interface Window {
    /** API data embedded in pre-rendered HTML, so the page starts with it (no skeleton flash). */
    __QUERY_STATE__?: unknown
    /** Called by scripts/prerender.mjs to read the data behind the snapshot. */
    __getQueryState?: () => unknown
  }
}

if (window.__QUERY_STATE__) hydrate(queryClient, window.__QUERY_STATE__)
window.__getQueryState = () => dehydrate(queryClient)
initAnalytics()

const root = document.getElementById('root')
if (!root) throw new Error('Root element #root not found')

const app = (
  <StrictMode>
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </QueryClientProvider>
    </HelmetProvider>
  </StrictMode>
)

if (root.firstElementChild && window.__QUERY_STATE__) {
  // Pre-rendered page: hand the SEO tags over to Helmet (otherwise they would linger after
  // client-side navigation), then hydrate the existing HTML instead of re-rendering it.
  document.head
    .querySelectorAll(
      'meta[name="description"], meta[name="robots"], meta[property^="og:"], meta[name^="twitter:"], link[rel="canonical"], script[type="application/ld+json"]',
    )
    .forEach((el) => el.remove())
  // A lazy route must be loaded first so it hydrates without a Suspense boundary.
  // The pre-rendered page is already complete: let the browser paint it first, then hydrate
  // (otherwise the hydration task can delay the first paint and Largest Contentful Paint).
  const afterFirstPaint = new Promise<void>((resolve) =>
    requestAnimationFrame(() => setTimeout(resolve, 0)),
  )
  void Promise.all([preloadForPath(window.location.pathname), afterFirstPaint]).then(() =>
    hydrateRoot(root, app),
  )
} else {
  createRoot(root).render(app)
}
