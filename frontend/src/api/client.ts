/**
 * Fetch client for the FastAPI backend.
 * VITE_API_URL is the API origin (e.g. https://api.example.com). Empty in dev: Vite proxies /api.
 */
export const API_BASE = `${(import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')}/api/v1`

/** Absolute or site-relative URL for an API path, e.g. apiUrl('/cv'). */
export const apiUrl = (path: string): string => `${API_BASE}${path}`

/** One FastAPI validation error, e.g. { field: 'email', message: 'value is not a valid email' }. */
export interface FieldError {
  field: string
  message: string
}

export class ApiError extends Error {
  readonly status: number
  readonly detail: string | undefined
  /** Per-field errors from a 422 response. */
  readonly fieldErrors: FieldError[]

  constructor(status: number, message: string, detail?: string, fieldErrors: FieldError[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
    this.fieldErrors = fieldErrors
  }
}

async function readError(res: Response, label: string): Promise<ApiError> {
  let detail: string | undefined
  let fieldErrors: FieldError[] = []
  try {
    const body = (await res.json()) as { detail?: unknown }
    if (typeof body.detail === 'string') detail = body.detail
    else if (Array.isArray(body.detail)) {
      // FastAPI 422: [{ loc: ['body', 'email'], msg: '...' }, ...]
      fieldErrors = body.detail.flatMap((e: { loc?: unknown[]; msg?: unknown }) => {
        const field = Array.isArray(e.loc) ? e.loc[e.loc.length - 1] : undefined
        return typeof field === 'string' && typeof e.msg === 'string'
          ? [{ field, message: e.msg }]
          : []
      })
    }
  } catch {
    /* non-JSON error body */
  }
  return new ApiError(res.status, `${label} failed with ${res.status}`, detail, fieldErrors)
}

async function send(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(apiUrl(path), init)
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new ApiError(0, 'Network error: the API could not be reached')
  }
}

export async function apiPost<TResponse, TBody = unknown>(
  path: string,
  body: TBody,
  signal?: AbortSignal,
): Promise<TResponse> {
  const res = await send(path, {
    method: 'POST',
    signal,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw await readError(res, `POST ${path}`)
  return (await res.json()) as TResponse
}

export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await send(path, { signal, headers: { Accept: 'application/json' } })
  if (!res.ok) throw await readError(res, `GET ${path}`)
  return (await res.json()) as T
}
