/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API origin without the /api/v1 prefix. Empty in dev (Vite proxy is used). */
  readonly VITE_API_URL?: string
  /** Cloudflare Turnstile site key (public). Empty = widget hidden, for local dev. */
  readonly VITE_TURNSTILE_SITE_KEY?: string
  /** Public site origin for canonical / Open Graph URLs, e.g. https://oluwatomiwa.dev */
  readonly VITE_SITE_URL?: string
  /** Plausible site domain. Empty = analytics off. */
  readonly VITE_ANALYTICS_DOMAIN?: string
  /** Plausible script URL (default https://plausible.io/js/script.js), for self-hosting. */
  readonly VITE_ANALYTICS_SRC?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
