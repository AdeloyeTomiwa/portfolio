import { cx } from '@/lib/cx'

/** Brand name shown next to the logo mark. */
export const BRAND_NAME = 'SpeedLord'

interface LogoMarkProps {
  className?: string
  title?: string
}

/** Round profile photo used as the logo mark (public/avatar-96.webp), 24px default. */
export function LogoMark({ className, title }: LogoMarkProps) {
  return (
    <img
      src="/avatar-96.webp"
      alt={title ?? ''}
      width={96}
      height={96}
      decoding="async"
      className={cx('size-6 shrink-0 rounded-full object-cover', className)}
    />
  )
}

interface LogoProps {
  /** `full` = photo + "SpeedLord"; `mark` = photo only. */
  variant?: 'full' | 'mark'
  className?: string
}

/** Site logo as in the header: 24px photo + 15px/600 wordmark, gap 8px. */
export function Logo({ variant = 'full', className }: LogoProps) {
  if (variant === 'mark') return <LogoMark className={className} title={BRAND_NAME} />
  return (
    <span
      className={cx('inline-flex items-center gap-2 text-[15px] font-semibold text-ink', className)}
    >
      <LogoMark />
      <span>{BRAND_NAME}</span>
    </span>
  )
}
