import { cx } from '@/lib/cx'
import { findTechIcon } from '@/lib/techIcons'

interface TechIconProps {
  /** Simple Icons slug or display name ("python", "REST APIs"). */
  name: string | null | undefined
  className?: string
}

/**
 * Simple Icons logo in the current text colour (monochrome), so the palette stays purple and
 * yellow; parents set the colour (e.g. `text-ink-2`, `hover:text-accent-ink`).
 */
export function TechIcon({ name, className }: TechIconProps) {
  const icon = findTechIcon(name)
  if (!icon) return null

  return (
    <svg
      role="img"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={cx('shrink-0', className)}
    >
      <path d={icon.path} />
    </svg>
  )
}
