import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'

/**
 * Dark is the default. 'system' (follow prefers-color-scheme) applies only when chosen.
 * Keep in sync with the inline script in index.html.
 */
export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'
const DEFAULT: ThemePreference = 'dark'

function readPreference(): ThemePreference {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === 'light' || value === 'dark' || value === 'system' ? value : DEFAULT
  } catch {
    return DEFAULT
  }
}

function subscribeToSystem(onChange: () => void): () => void {
  const media = window.matchMedia(DARK_QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

const systemPrefersDark = () => window.matchMedia(DARK_QUERY).matches

/** Current theme preference plus a setter that persists it and updates <html data-theme>. */
export function useTheme(): {
  preference: ThemePreference
  resolved: ResolvedTheme
  setPreference: (pref: ThemePreference) => void
} {
  const [preference, setPref] = useState<ThemePreference>(readPreference)
  const systemDark = useSyncExternalStore(subscribeToSystem, systemPrefersDark, () => false)
  const resolved: ResolvedTheme =
    preference === 'system' ? (systemDark ? 'dark' : 'light') : preference

  useEffect(() => {
    document.documentElement.dataset.theme = resolved
  }, [resolved])

  const setPreference = useCallback((pref: ThemePreference) => {
    try {
      localStorage.setItem(STORAGE_KEY, pref)
    } catch {
      /* storage blocked: still apply for this page view */
    }
    setPref(pref)
  }, [])

  return { preference, resolved, setPreference }
}
