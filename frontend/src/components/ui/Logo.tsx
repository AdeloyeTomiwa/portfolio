import { cx } from '@/lib/cx'

interface LogoMarkProps {
  className?: string
  title?: string
}

/** "AO" monogram: accent rounded square with white initials. Original design, 24px default. */
export function LogoMark({ className, title }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cx('size-6 shrink-0', className)}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <rect width="32" height="32" rx="9" fill="var(--accent)" />
      <text
        x="16"
        y="21.5"
        textAnchor="middle"
        fontFamily="'Inter Variable', Inter, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif"
        fontSize="14"
        fontWeight="700"
        letterSpacing="-0.5"
        fill="#fff"
      >
        AO
      </text>
    </svg>
  )
}

interface LogoProps {
  /** `full` = mark + "Oluwatomiwa"; `mark` = monogram only. */
  variant?: 'full' | 'mark'
  className?: string
}

/** Site logo as in the header: 24px mark + 15px/600 wordmark, gap 8px. */
export function Logo({ variant = 'full', className }: LogoProps) {
  if (variant === 'mark') return <LogoMark className={className} title="Oluwatomiwa Adeloye" />
  return (
    <span
      className={cx('inline-flex items-center gap-2 text-[15px] font-semibold text-ink', className)}
    >
      <LogoMark />
      <span>Oluwatomiwa</span>
    </span>
  )
}
