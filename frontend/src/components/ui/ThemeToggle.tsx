import { cx } from '@/lib/cx'
import { type ThemePreference, useTheme } from '@/lib/theme'

const OPTIONS: Array<{ value: ThemePreference; label: string }> = [
  { value: 'light', label: 'Light' },
  { value: 'system', label: 'System' },
  { value: 'dark', label: 'Dark' },
]

/** Three-way theme switch (PRD FR-13). */
export function ThemeToggle({ className }: { className?: string }) {
  const { preference, setPreference } = useTheme()
  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      className={cx('inline-flex rounded-full bg-fill p-0.5', className)}
    >
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={preference === o.value}
          onClick={() => setPreference(o.value)}
          className={cx(
            'h-7 cursor-pointer rounded-full px-3 text-[13px] font-medium transition-colors',
            preference === o.value
              ? 'bg-surface text-ink shadow-card'
              : 'text-ink-3 hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
