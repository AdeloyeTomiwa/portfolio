import { cx } from '@/lib/cx'

import { Button } from './Button'

interface ErrorNoticeProps {
  /** What failed to load, e.g. "your stats". */
  what: string
  onRetry?: () => void
  retrying?: boolean
  className?: string
}

/** Inline, non-blocking error for a failed query, with a retry button. */
export function ErrorNotice({ what, onRetry, retrying = false, className }: ErrorNoticeProps) {
  return (
    <div
      role="alert"
      className={cx(
        'flex flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-card bg-surface px-5 py-4 text-center shadow-card',
        className,
      )}
    >
      <p className="text-sm text-ink-3">Couldn&apos;t load {what}. Check your connection.</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} loading={retrying}>
          Try again
        </Button>
      )}
    </div>
  )
}
