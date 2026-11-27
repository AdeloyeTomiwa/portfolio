import { useQueryClient } from '@tanstack/react-query'
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { ApiError, apiRequest } from '@/api'

import {
  type AuthContextValue,
  AuthContext,
  type AuthedRequest,
  type AuthStatus,
} from './authContext'

interface TokenResponse {
  access_token: string
  token_type: 'bearer'
  expires_in: number
}

/**
 * Owner session (PRD FR-8). The access token lives only in memory (a ref, never storage).
 * On load and before expiry it is renewed through POST /auth/refresh, which reads the
 * httpOnly refresh cookie. A 401 triggers one refresh and a retry; if that fails the
 * session ends and the admin routes redirect to /admin/login.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<AuthStatus>('checking')
  const token = useRef<string | null>(null)
  const refreshing = useRef<Promise<string | null> | null>(null)
  const timer = useRef<number | undefined>(undefined)
  // The renewal timer calls through this ref, so it always uses the latest refresh().
  const refreshRef = useRef<() => Promise<string | null>>(() => Promise.resolve(null))

  const endSession = useCallback(() => {
    token.current = null
    window.clearTimeout(timer.current)
    queryClient.removeQueries({ queryKey: ['admin'] })
    setStatus('anonymous')
  }, [queryClient])

  const accept = useCallback((res: TokenResponse) => {
    token.current = res.access_token
    window.clearTimeout(timer.current)
    // Renew a minute before the 15-minute access token expires.
    const renewIn = Math.max(res.expires_in - 60, 30) * 1000
    timer.current = window.setTimeout(() => void refreshRef.current(), renewIn)
    setStatus('authenticated')
  }, [])

  /** One refresh at a time: concurrent 401s share the same request. */
  const refresh = useCallback((): Promise<string | null> => {
    refreshing.current ??= apiRequest<TokenResponse>('/auth/refresh', { method: 'POST' })
      .then((res) => {
        accept(res)
        return res.access_token
      })
      .catch(() => {
        endSession()
        return null
      })
      .finally(() => {
        refreshing.current = null
      })
    return refreshing.current
  }, [accept, endSession])

  useEffect(() => {
    refreshRef.current = refresh
  }, [refresh])

  useEffect(() => {
    void refresh()
    return () => window.clearTimeout(timer.current)
  }, [refresh])

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await apiRequest<TokenResponse>('/auth/login', {
        method: 'POST',
        json: { email, password },
      })
      accept(res)
    },
    [accept],
  )

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' })
    } finally {
      endSession()
    }
  }, [endSession])

  const request = useCallback<AuthedRequest>(
    async (path, opts = {}) => {
      const current = token.current ?? (await refresh())
      if (!current) throw new ApiError(401, 'Not signed in')
      try {
        return await apiRequest(path, { ...opts, token: current })
      } catch (err) {
        if (!(err instanceof ApiError) || err.status !== 401) throw err
        const renewed = await refresh()
        if (!renewed) throw err
        return apiRequest(path, { ...opts, token: renewed })
      }
    },
    [refresh],
  )

  const value = useMemo<AuthContextValue>(
    () => ({ status, login, logout, request }),
    [status, login, logout, request],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
