import type { CSSProperties } from 'react'

import { cx } from '@/lib/cx'
import { findTechIcon, isTooDarkForDarkMode } from '@/lib/techIcons'

interface TechIconProps {
  /** Simple Icons slug or display name ("python", "REST APIs"). */
  name: string | null | undefined
  className?: string
}

/** Brand-coloured Simple Icons logo. Very dark logos switch to `ink` in dark mode. */
export function TechIcon({ name, className }: TechIconProps) {
  const icon = findTechIcon(name)
  if (!icon) return null

  return (
    <svg
      role="img"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      style={{ '--brand': `#${icon.hex}` } as CSSProperties}
      className={cx(
        'shrink-0 text-[var(--brand)]',
        isTooDarkForDarkMode(icon.hex) && 'dark:text-ink',
        className,
      )}
    >
      <path d={icon.path} />
    </svg>
  )
}
