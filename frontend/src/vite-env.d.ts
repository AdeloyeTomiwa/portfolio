/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API origin without the /api/v1 prefix. Empty in dev (Vite proxy is used). */
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
