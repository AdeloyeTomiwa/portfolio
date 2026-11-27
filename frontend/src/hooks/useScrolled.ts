import { useCallback, useSyncExternalStore } from 'react'

function subscribe(onChange: () => void): () => void {
  window.addEventListener('scroll', onChange, { passive: true })
  return () => window.removeEventListener('scroll', onChange)
}

/**
 * True once the page has scrolled more than `offset` px. Starts false during hydration
 * (matches the pre-rendered header), then follows the real scroll position.
 */
export function useScrolled(offset = 4): boolean {
  const getSnapshot = useCallback(() => window.scrollY > offset, [offset])
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}
