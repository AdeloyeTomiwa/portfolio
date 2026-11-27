import { useState } from 'react'

import { type Experience, useExperience } from '@/api'
import { ErrorNotice, Reveal, Section, Skeleton } from '@/components/ui'
import { cx } from '@/lib/cx'
import { formatDateRange } from '@/lib/dates'

/** Bullets shown for non-tech roles before "Show more". */
const COLLAPSED_BULLETS = 2

/** Experience (#experience): vertical timeline, newest first (the API already sorts it). */
export function ExperienceSection() {
  const { data: jobs, isPending, isError, refetch, isRefetching } = useExperience()

  return (
    <Section id="experience" offscreen tone="soft" title="Experience">
      <div className="mx-auto max-w-[760px]">
        {isPending ? (
          <TimelineSkeleton />
        ) : isError ? (
          <ErrorNotice
            what="the experience"
            onRetry={() => void refetch()}
            retrying={isRefetching}
          />
        ) : (
          <ol className="relative before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-px before:bg-hair">
            {jobs.map((job, i) => (
              <Reveal
                as="li"
                key={job.id}
                delay={Math.min(i, 3) * 0.05}
                className="relative pl-8 not-last:pb-5"
              >
                <TimelineDot tech={job.is_tech} />
                <ExperienceCard job={job} />
              </Reveal>
            ))}
          </ol>
        )}
      </div>
    </Section>
  )
}

/** Tech roles: accent dot with a soft halo. Other roles: hollow grey dot. */
function TimelineDot({ tech }: { tech: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        'absolute top-[22px] left-0 size-[15px] rounded-full border-[3px]',
        tech
          ? 'border-canvas bg-accent shadow-[0_0_0_3px_var(--accent-soft)]'
          : 'border-ink-4 bg-soft',
      )}
    />
  )
}

function ExperienceCard({ job }: { job: Experience }) {
  // Stable id: useId() values baked into pre-rendered HTML clash with ids created after hydration.
  const listId = `experience-${job.id}-bullets`
  const collapsible = !job.is_tech && job.bullets.length > COLLAPSED_BULLETS
  const [expanded, setExpanded] = useState(false)
  const visible = collapsible && !expanded ? job.bullets.slice(0, COLLAPSED_BULLETS) : job.bullets
  const hidden = job.bullets.length - COLLAPSED_BULLETS

  return (
    <article className="rounded-card bg-surface px-4 py-4 shadow-card sm:px-5">
      <header className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <h3 className="text-base leading-snug font-semibold tracking-normal">{job.role}</h3>
          <p className="text-sm text-ink-2">{job.company}</p>
        </div>
        <p className="shrink-0 text-[13px] text-ink-3 tabular-nums">
          {formatDateRange(job.start_date, job.end_date)}
        </p>
      </header>

      {job.bullets.length > 0 && (
        <ul
          id={listId}
          className="mt-3 list-disc space-y-1.5 pl-[1.1em] text-[14.5px] leading-[1.55] text-ink-2 marker:text-ink-4"
        >
          {visible.map((bullet) => (
            <li key={bullet}>{bullet}</li>
          ))}
        </ul>
      )}

      {collapsible && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => setExpanded((e) => !e)}
          className="mt-2.5 inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-accent-ink underline-offset-2 hover:underline"
        >
          {expanded ? 'Show less' : `Show ${hidden} more`}
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className={cx('size-4 transition-transform', expanded && 'rotate-180')}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
          >
            <path d="m5 7.5 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}
    </article>
  )
}

function TimelineSkeleton() {
  return (
    <div role="status" aria-label="Loading experience" className="flex flex-col gap-5 pl-8">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex flex-col gap-2.5 rounded-card bg-surface p-5 shadow-card">
          <Skeleton shape="text" className="w-1/2 text-base" />
          <Skeleton shape="text" className="w-1/3 text-sm" />
          <Skeleton shape="text" className="mt-2 w-full text-sm" />
          <Skeleton shape="text" className="w-5/6 text-sm" />
        </div>
      ))}
    </div>
  )
}
