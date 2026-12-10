import { useEffect, useRef } from 'react'

import { type Stat, useStats } from '@/api'
import { ErrorNotice, Skeleton } from '@/components/ui'
import { cx } from '@/lib/cx'
import { isPrerendering } from '@/lib/site'

/** The stats panel with its loading and error states (STYLE.md §3). Used in the About band. */
export function StatsPanelBlock() {
  const { data: stats, isPending, isError, refetch, isRefetching } = useStats()

  if (isPending) return <StatsSkeleton />
  if (isError) {
    return (
      <ErrorNotice
        what="the stats"
        onRetry={() => void refetch()}
        retrying={isRefetching}
        className="mx-auto max-w-stats"
      />
    )
  }
  return stats.length > 0 ? <StatsPanel stats={stats} /> : null
}

/** 2 columns on phones, one row from 601px up, with hairline dividers between cells. */
function panelClasses(count: number) {
  return cx(
    'mx-auto grid grid-cols-2 overflow-hidden rounded-card bg-surface shadow-card',
    count >= 4 ? 'max-w-[920px] sm:grid-cols-4' : 'max-w-stats sm:grid-cols-3',
  )
}

function cellClasses(index: number) {
  return cx(
    'relative flex min-w-0 flex-col px-2.5 py-3.5 text-center sm:px-5 sm:py-[18px] sm:text-left',
    // vertical divider: every 2nd cell on phones, every cell after the first from 601px
    'before:absolute before:inset-y-3.5 before:left-0 before:w-px before:bg-hair',
    index % 2 === 0 ? 'before:hidden sm:before:block' : '',
    index === 0 && 'sm:before:hidden',
    // horizontal divider between the two rows on phones
    index >= 2 && 'border-t border-hair sm:border-t-0',
  )
}

function StatsPanel({ stats }: { stats: Stat[] }) {
  return (
    <dl aria-label="Key results" className={panelClasses(stats.length)}>
      {stats.map((stat, i) => (
        <div key={stat.id} className={cellClasses(i)}>
          <dt className="order-2 mt-1 text-[11.5px] leading-[1.3] text-ink-3 sm:text-[13px]">
            {stat.label}
          </dt>
          <dd className="text-2xl leading-[1.1] font-medium tracking-[-0.02em] text-highlight tabular-nums sm:text-[28px]">
            <CountUp value={stat.value} suffix={stat.suffix} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3

/**
 * Renders the final value (same as the pre-rendered HTML, so hydration matches). If the stat
 * starts below the fold, it is reset to 0 and counts up once it scrolls into view (~1.2s).
 * The animation writes to the existing text node, so React's markup never changes.
 */
function CountUp({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const node = ref.current?.firstChild
    const el = ref.current
    if (!el || !node || isPrerendering() || typeof IntersectionObserver === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const show = (n: number) => (node.nodeValue = `${n}${suffix}`)
    let frame = 0
    let first = true
    // First observer callback: on screen at load -> keep the final value (no layout read).
    const io = new IntersectionObserver(
      ([entry]) => {
        const visible = entry?.isIntersecting ?? false
        if (first) {
          first = false
          if (visible) return io.disconnect()
          show(0)
          return
        }
        if (!visible) return
        io.disconnect()
        const t0 = performance.now()
        const tick = (now: number) => {
          const p = Math.min((now - t0) / 1200, 1)
          show(Math.round(easeOutCubic(p) * value))
          if (p < 1) frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)
      },
      { threshold: 0 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(frame)
      show(value)
    }
  }, [value, suffix])

  return (
    <>
      {/* Screen readers get the final value; the animated digits are hidden from them. */}
      <span className="sr-only">{`${value}${suffix}`}</span>
      <span ref={ref} aria-hidden="true">{`${value}${suffix}`}</span>
    </>
  )
}

function StatsSkeleton() {
  return (
    <div role="status" aria-label="Loading stats" className={panelClasses(4)}>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={cx(cellClasses(i), 'items-center gap-2 sm:items-start')}>
          <Skeleton shape="text" className="w-14 text-[28px]" />
          <Skeleton shape="text" className="w-24 text-[13px]" />
        </div>
      ))}
    </div>
  )
}
