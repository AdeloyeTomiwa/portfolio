import { cx } from '@/lib/cx'

interface SkeletonProps {
  className?: string
  /** `text` lines are 0.75em tall with rounded ends; `circle` for avatars. */
  shape?: 'block' | 'text' | 'circle'
}

/** Loading placeholder with a soft shimmer (static when reduced motion is on). */
export function Skeleton({ className, shape = 'block' }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cx(
        'animate-shimmer bg-[linear-gradient(90deg,var(--fill)_25%,var(--fill-hover)_37%,var(--fill)_63%)] bg-size-[400%_100%]',
        shape === 'circle' && 'rounded-full',
        shape === 'text' && 'h-[0.75em] rounded-full',
        shape === 'block' && 'rounded-field',
        className,
      )}
    />
  )
}

/** Placeholder with the shape of a project card. */
export function SkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col overflow-hidden rounded-card bg-surface shadow-card"
    >
      <Skeleton className="aspect-[16/8] rounded-none sm:aspect-video" />
      <div className="flex flex-col gap-2.5 p-4">
        <Skeleton shape="text" className="w-1/2 text-[15px]" />
        <Skeleton shape="text" className="w-full text-[13.5px]" />
        <Skeleton shape="text" className="w-4/5 text-[13.5px]" />
        <div className="mt-1 flex gap-3">
          <Skeleton shape="text" className="w-14 text-xs" />
          <Skeleton shape="text" className="w-16 text-xs" />
        </div>
      </div>
    </div>
  )
}
