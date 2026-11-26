/**
 * Thin fetch wrapper for the FastAPI backend.
 * In dev, VITE_API_URL is empty and Vite proxies /api to the backend.
 * In production, set VITE_API_URL to the API origin (e.g. https://api.example.com).
 */
const API_BASE = `${import.meta.env.VITE_API_URL ?? ''}/api/v1`

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiGet<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { Accept: 'application/json', ...init?.headers },
  })
  if (!res.ok) {
    throw new ApiError(res.status, `GET ${path} failed with ${res.status}`)
  }
  return (await res.json()) as T
}

export interface HealthResponse {
  status: 'ok' | 'degraded'
  version: string
  database: 'ok' | 'error'
}

export const getHealth = () => apiGet<HealthResponse>('/health')
