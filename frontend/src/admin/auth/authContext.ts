import { createContext, useContext } from 'react'

import type { RequestOptions } from '@/api'

export type AuthStatus = 'checking' | 'authenticated' | 'anonymous'

/** Authenticated request: adds the bearer token, refreshes once on 401, then gives up. */
export type AuthedRequest = <T>(path: string, opts?: Omit<RequestOptions, 'token'>) => Promise<T>

export interface AuthContextValue {
  status: AuthStatus
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  request: AuthedRequest
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
