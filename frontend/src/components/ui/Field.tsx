import type { ReactNode } from 'react'

import { cx } from '@/lib/cx'

export interface FieldProps {
  label: ReactNode
  /** Helper text under the control. */
  hint?: ReactNode
  /** Error message; marks the control aria-invalid. */
  error?: ReactNode
  /** Right-aligned text on the label row, e.g. "Optional" or a character counter. */
  aside?: ReactNode
  className?: string
}

/** Label + control + hint/error, wired together for screen readers. */
export function FieldShell({
  label,
  hint,
  error,
  aside,
  className,
  ids,
  children,
}: FieldProps & {
  ids: { controlId: string; hintId: string; errorId: string }
  children: ReactNode
}) {
  return (
    <div className={cx('mb-4 flex min-w-0 flex-col', className)}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={ids.controlId} className="text-[13px] text-ink-2">
          {label}
        </label>
        {aside && <span className="text-xs text-ink-3 tabular-nums">{aside}</span>}
      </div>
      {children}
      {error ? (
        <p id={ids.errorId} role="alert" className="mt-1.5 text-[13px] text-danger-ink">
          {error}
        </p>
      ) : (
        hint && (
          <p id={ids.hintId} className="mt-1.5 text-[13px] text-ink-3">
            {hint}
          </p>
        )
      )}
    </div>
  )
}
