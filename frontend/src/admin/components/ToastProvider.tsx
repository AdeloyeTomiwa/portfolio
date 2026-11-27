import { type ReactNode, useCallback, useMemo, useRef, useState } from 'react'

import { cx } from '@/lib/cx'

import { ToastContext, type ToastKind } from './toastContext'

interface Toast {
  id: number
  kind: ToastKind
  text: string
}

/** Small toast stack, bottom-right. Polite live region; errors stay twice as long. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(0)

  const dismiss = useCallback(
    (id: number) => setToasts((all) => all.filter((t) => t.id !== id)),
    [],
  )

  const toast = useCallback(
    (kind: ToastKind, text: string) => {
      const id = ++nextId.current
      setToasts((all) => [...all.slice(-3), { id, kind, text }])
      window.setTimeout(() => dismiss(id), kind === 'error' ? 8000 : 4000)
    },
    [dismiss],
  )

  const value = useMemo(() => ({ toast }), [toast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-4 z-[400] flex w-[min(360px,calc(100%_-_32px))] flex-col gap-2"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.kind === 'error' ? 'alert' : 'status'}
            className={cx(
              'pointer-events-auto flex animate-menu-drop items-start gap-3 rounded-card bg-surface px-4 py-3 text-sm shadow-float',
              t.kind === 'error' ? 'text-danger-ink' : 'text-ink',
            )}
          >
            <span
              aria-hidden="true"
              className={cx(
                'mt-1.5 size-2 shrink-0 rounded-full',
                t.kind === 'error' ? 'bg-danger' : 'bg-success',
              )}
            />
            <p className="flex-1">{t.text}</p>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss"
              className="-mr-1 cursor-pointer rounded px-1 text-ink-3 hover:text-ink"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
