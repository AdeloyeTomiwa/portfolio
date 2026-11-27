import { type Education, useEducation } from '@/api'
import { Badge, ErrorNotice, Reveal, Section, Skeleton } from '@/components/ui'
import { formatDateRange } from '@/lib/dates'

/** Education & certifications (#education): two columns from 601px, one on phones. */
export function EducationSection() {
  const { data: items, isPending, isError, refetch, isRefetching } = useEducation()

  return (
    <Section id="education" offscreen tone="soft" title="Education & certifications">
      {isPending ? (
        <div role="status" aria-label="Loading education" className={GRID}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex gap-3.5 rounded-card bg-surface p-4 shadow-card">
              <Skeleton className="size-10 shrink-0 rounded-[10px]" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton shape="text" className="w-3/4 text-[15px]" />
                <Skeleton shape="text" className="w-1/2 text-sm" />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <ErrorNotice what="education" onRetry={() => void refetch()} retrying={isRefetching} />
      ) : (
        <ul className={GRID}>
          {items.map((item, i) => (
            <Reveal as="li" key={item.id} delay={Math.min(i, 3) * 0.05} className="flex">
              <EducationCard item={item} />
            </Reveal>
          ))}
        </ul>
      )}
    </Section>
  )
}

const GRID = 'mx-auto grid max-w-[920px] grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-5'

function EducationCard({ item }: { item: Education }) {
  const dates = formatDateRange(item.start_date, item.end_date)
  const degree = item.kind === 'degree'

  return (
    <article className="flex w-full gap-3.5 rounded-card bg-surface p-4 shadow-card sm:p-5">
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-accent-soft text-accent-ink"
      >
        {degree ? <CapIcon /> : <AwardIcon />}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-[15px] leading-[1.35] font-semibold tracking-normal">
          {item.qualification}
        </h3>
        <p className="mt-0.5 text-sm text-ink-2">{item.institution}</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <Badge tone={degree ? 'accent' : 'neutral'}>{degree ? 'Degree' : 'Certificate'}</Badge>
          {dates && <span className="text-[13px] text-ink-3 tabular-nums">{dates}</span>}
        </div>
      </div>
    </article>
  )
}

function CapIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m2 9 10-5 10 5-10 5-10-5Z" />
      <path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5M22 9v6" />
    </svg>
  )
}

function AwardIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="9" r="6" />
      <path d="m8.5 14-1.5 7 5-3 5 3-1.5-7" />
    </svg>
  )
}
