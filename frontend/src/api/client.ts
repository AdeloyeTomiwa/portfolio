/**
 * Fetch client for the FastAPI backend.
 * VITE_API_URL is the API origin (e.g. https://api.example.com). Empty in dev: Vite proxies /api.
 */
export const API_BASE = `${(import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')}/api/v1`

/** Absolute or site-relative URL for an API path, e.g. apiUrl('/cv'). */
export const apiUrl = (path: string): string => `${API_BASE}${path}`

export class ApiError extends Error {
  readonly status: number
  readonly detail: string | undefined

  constructor(status: number, message: string, detail?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
  }
}

export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  let res: Response
  try {
    res = await fetch(apiUrl(path), { signal, headers: { Accept: 'application/json' } })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new ApiError(0, 'Network error: the API could not be reached')
  }
  if (!res.ok) {
    let detail: string | undefined
    try {
      const body = (await res.json()) as { detail?: unknown }
      if (typeof body.detail === 'string') detail = body.detail
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(res.status, `GET ${path} failed with ${res.status}`, detail)
  }
  return (await res.json()) as T
}
