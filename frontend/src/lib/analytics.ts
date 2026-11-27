/**
 * Privacy-friendly analytics with Plausible (PRD FR-14): no cookies, no personal data.
 * Off unless VITE_ANALYTICS_DOMAIN is set. VITE_ANALYTICS_SRC points at a self-hosted script.
 * Custom events must also be added as goals in the Plausible dashboard to show up there.
 */
import { isPrerendering } from './site'

export type AnalyticsEvent = 'cv_download' | 'hire_me_click' | 'contact_submit'

type Plausible = ((event: string, options?: { props?: Record<string, string> }) => void) & {
  q?: unknown[][]
}

declare global {
  interface Window {
    plausible?: Plausible
  }
}

const DOMAIN = import.meta.env.VITE_ANALYTICS_DOMAIN ?? ''
const SRC = import.meta.env.VITE_ANALYTICS_SRC || 'https://plausible.io/js/script.js'

export const analyticsEnabled = (): boolean =>
  Boolean(DOMAIN) && !isPrerendering() && !window.location.pathname.startsWith('/admin')

/** Load the script once. Page views (including SPA navigation) are tracked by Plausible itself. */
export function initAnalytics(): void {
  if (!analyticsEnabled() || document.querySelector('script[data-analytics]')) return
  // Queue events fired before the script has loaded.
  if (!window.plausible) {
    const queue: unknown[][] = []
    const stub = ((...args: unknown[]) => void queue.push(args)) as Plausible
    stub.q = queue // Plausible replays this queue once its script loads
    window.plausible = stub
  }
  const script = document.createElement('script')
  script.defer = true
  script.src = SRC
  script.dataset.domain = DOMAIN
  script.dataset.analytics = 'plausible'
  document.head.appendChild(script)
}

/** Fire a custom event. A no-op when analytics is off. */
export function track(event: AnalyticsEvent, props?: Record<string, string>): void {
  if (!analyticsEnabled()) return
  window.plausible?.(event, props ? { props } : undefined)
}
