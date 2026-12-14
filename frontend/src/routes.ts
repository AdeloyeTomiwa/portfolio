import { createElement, lazy } from 'react'

import { PageFallback } from './components/layout/PageFallback'
import { lazyPage } from './lib/lazyPage'

// Pre-rendered pages are lazy too, so each page only downloads its own code; main.tsx
// preloads the current one before hydrating.
export const HomePage = lazyPage(() => import('./pages/HomePage.tsx'), createElement(PageFallback))

export const ProjectDetailPage = lazyPage(
  () => import('./pages/ProjectDetailPage.tsx'),
  createElement(PageFallback),
)

// Never pre-rendered: plain React.lazy. The admin is one chunk visitors never download.
export const StyleguidePage = lazy(() => import('./pages/StyleguidePage.tsx'))
export const RecommendPage = lazy(() => import('./pages/RecommendPage.tsx'))
export const AdminApp = lazy(() => import('./admin/AdminApp.tsx'))

/** Pre-rendered routes that need a lazy module loaded before hydration. */
export function preloadForPath(pathname: string): Promise<unknown> {
  if (pathname === '/' || pathname === '/index.html') return HomePage.preload()
  if (/^\/projects\/[^/]+\/?$/.test(pathname)) return ProjectDetailPage.preload()
  return Promise.resolve()
}
