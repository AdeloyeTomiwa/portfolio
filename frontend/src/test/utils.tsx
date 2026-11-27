import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, type RenderResult } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'

/** Render inside the app's providers: a fresh QueryClient (no retries) and a router. */
export function renderWithProviders(ui: ReactElement, { route = '/' } = {}): RenderResult {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
}

/** jsdom has no matchMedia. `systemDark` answers `(prefers-color-scheme: dark)`. */
export function stubMatchMedia({ systemDark = false } = {}): void {
  vi.stubGlobal('matchMedia', (query: string): MediaQueryList => ({
    matches: query.includes('prefers-color-scheme: dark') ? systemDark : false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }))
}

export const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

type Handler = (url: string, init: RequestInit | undefined) => Response | Promise<Response>

/**
 * Replace fetch with a router of `"METHOD /path"` handlers (path after /api/v1). Unknown
 * requests get a 404, so a test never reaches a real server. Returns the spy for assertions.
 */
export function mockApi(routes: Record<string, Handler>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const path = new URL(url, 'http://localhost').pathname.replace(/^\/api\/v1/, '')
    const handler = routes[`${init?.method ?? 'GET'} ${path}`]
    return handler ? handler(url, init) : json({ detail: 'Not Found' }, 404)
  })
}
