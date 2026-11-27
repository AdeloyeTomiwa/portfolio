import { cx } from '@/lib/cx'
import { useTheme } from '@/lib/theme'

/**
 * Header sun/moon button (PRD FR-13). Follows the system until clicked; the choice is then
 * saved in localStorage and applied before first paint by the script in index.html.
 * The markup is identical in both themes (CSS shows the right icon), so pre-rendered HTML
 * hydrates cleanly whatever the visitor's theme.
 */
export function ThemeSwitch({ className }: { className?: string }) {
  const { resolved, setPreference } = useTheme()

  return (
    <button
      type="button"
      onClick={() => setPreference(resolved === 'dark' ? 'light' : 'dark')}
      aria-label="Toggle dark mode"
      title="Toggle dark mode"
      className={cx(
        'inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-fill hover:text-ink',
        className,
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-[18px] dark:hidden"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="hidden size-[18px] dark:block"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
  )
}
