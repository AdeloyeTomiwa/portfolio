import { useRef } from 'react'

import { type Stat, useStats } from '@/api'
import { Container, ErrorNotice, Skeleton } from '@/components/ui'
import { useCountUp } from '@/hooks/useCountUp'
import { useInViewOnce } from '@/hooks/useInView'
import { cx } from '@/lib/cx'

/** Grey band under the hero with the stats panel (STYLE.md §3). */
export function StatsBand() {
  const { data: stats, isPending, isError, refetch, isRefetching } = useStats()

  return (
    <section aria-label="Key results" className="bg-soft py-8 sm:py-10">
      <Container>
        {isPending ? (
          <StatsSkeleton />
        ) : isError ? (
          <ErrorNotice
            what="the stats"
            onRetry={() => void refetch()}
            retrying={isRefetching}
            className="mx-auto max-w-stats"
          />
        ) : stats.length > 0 ? (
          <StatsPanel stats={stats} />
        ) : null}
      </Container>
    </section>
  )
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
  const ref = useRef<HTMLDListElement>(null)
  const inView = useInViewOnce(ref)

  return (
    <dl ref={ref} className={panelClasses(stats.length)}>
      {stats.map((stat, i) => (
        <div key={stat.id} className={cellClasses(i)}>
          <dt className="order-2 mt-1 text-[11.5px] leading-[1.3] text-ink-3 sm:text-[13px]">
            {stat.label}
          </dt>
          <dd className="text-2xl leading-[1.1] font-semibold tracking-[-0.02em] tabular-nums sm:text-[28px]">
            <CountUp value={stat.value} suffix={stat.suffix} start={inView} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

function CountUp({ value, suffix, start }: { value: number; suffix: string; start: boolean }) {
  const shown = useCountUp(value, start)
  return (
    <>
      {/* Screen readers get the final value once; the animated digits are hidden from them. */}
      <span className="sr-only">
        {value}
        {suffix}
      </span>
      <span aria-hidden="true">
        {shown}
        {suffix}
      </span>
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
