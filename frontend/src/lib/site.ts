declare global {
  interface Window {
    /** Set by scripts/prerender.mjs before the app loads. */
    __PRERENDER__?: boolean
  }
}

/** Public site origin for canonical and Open Graph URLs (VITE_SITE_URL, else the current origin). */
export const SITE_URL = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '')

export const SITE_NAME = 'Oluwatomiwa Adeloye'
export const DEFAULT_OG_IMAGE = '/og-image.png'

/** True while the build-time pre-renderer is taking its HTML snapshot. */
export const isPrerendering = (): boolean => window.__PRERENDER__ === true

/**
 * Absolute URL for meta tags. Site paths get SITE_URL; API media paths (/api/...) get the API
 * origin (VITE_API_URL) because in production the API lives on its own host.
 */
export function absoluteUrl(url: string): string {
  if (/^https?:\/\//.test(url)) return url
  if (url.startsWith('/api/')) {
    const api = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
    return `${api || SITE_URL}${url}`
  }
  return `${SITE_URL}${url.startsWith('/') ? '' : '/'}${url}`
}
