/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API origin without the /api/v1 prefix. Empty in dev (Vite proxy is used). */
  readonly VITE_API_URL?: string
  /** Cloudflare Turnstile site key (public). Empty = widget hidden, for local dev. */
  readonly VITE_TURNSTILE_SITE_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
