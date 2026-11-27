import { type ReactNode, useEffect, useId, useRef } from 'react'

import { Button } from '@/components/ui'
import { cx } from '@/lib/cx'

interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  /** `wide` for the project editor. */
  size?: 'sm' | 'md' | 'wide'
  children: ReactNode
}

/**
 * Modal built on the native <dialog>: the browser traps focus, makes the page inert and
 * closes on Escape. Focus returns to the element that opened it.
 */
export function Dialog({ open, onClose, title, size = 'md', children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className={cx(
        'm-auto max-h-[calc(100dvh_-_32px)] w-[calc(100%_-_32px)] overflow-hidden rounded-card bg-surface p-0 text-ink shadow-float backdrop:bg-black/40',
        size === 'sm' && 'max-w-[420px]',
        size === 'md' && 'max-w-[600px]',
        size === 'wide' && 'max-w-[1000px]',
      )}
    >
      {open && (
        <div className="flex max-h-[calc(100dvh_-_32px)] flex-col">
          <header className="flex items-center justify-between gap-4 px-5 pt-4 pb-3 shadow-[inset_0_-1px_0_var(--hair)]">
            <h2 id={titleId} className="text-lg tracking-normal">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-xl text-ink-3 hover:bg-fill hover:text-ink"
            >
              ×
            </button>
          </header>
          <div className="overflow-y-auto px-5 py-4">{children}</div>
        </div>
      )}
    </dialog>
  )
}

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: ReactNode
  confirmLabel?: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onClose={onCancel} title={title} size="sm">
      <p className="text-[15px] text-ink-2">{message}</p>
      <div className="mt-5 flex justify-end gap-2.5">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button onClick={onConfirm} loading={busy} className="bg-danger hover:bg-danger-ink">
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  )
}
