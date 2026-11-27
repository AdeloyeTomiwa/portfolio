import { createContext, useContext } from 'react'

export type ToastKind = 'success' | 'error'

export interface ToastContextValue {
  toast: (kind: ToastKind, text: string) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)

export function useToast(): ToastContextValue['toast'] {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>')
  return ctx.toast
}
