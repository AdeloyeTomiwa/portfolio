import type { ReactNode } from 'react'

import { useProfile } from '@/api'
import { ErrorNotice, Section, Skeleton, TechIcon } from '@/components/ui'

import { StatsPanelBlock } from './StatsPanel'

const HIGHLIGHTS: Array<{ label: string; icon: ReactNode }> = [
  {
    label: 'Python, React & PostgreSQL',
    icon: (
      <span className="flex -space-x-1 text-accent-ink">
        <TechIcon name="python" className="size-4" />
        <TechIcon name="react" className="size-4" />
      </span>
    ),
  },
  { label: 'Fintech: lending, payments, e-invoicing', icon: <BoltIcon /> },
  { label: 'ISO 27001 / 9001 background', icon: <ShieldIcon /> },
]

/**
 * About (#about): profile.about, three highlight chips and the stats panel.
 */
export function AboutSection() {
  const { data: profile, isPending, isError, refetch, isRefetching } = useProfile()

  return (
    <Section id="about" eyebrow="About" title="About me">
      <div className="max-w-[680px]">
        {isPending ? (
          <div
            role="status"
            aria-label="Loading about"
            className="flex flex-col items-start gap-2.5"
          >
            <Skeleton shape="text" className="w-full text-base" />
            <Skeleton shape="text" className="w-11/12 text-base" />
            <Skeleton shape="text" className="w-4/5 text-base" />
          </div>
        ) : isError ? (
          <ErrorNotice
            what="the about text"
            onRetry={() => void refetch()}
            retrying={isRefetching}
          />
        ) : (
          <div className="space-y-3 text-base leading-[1.6] text-ink-2">
            {profile.about
              .split(/\n{2,}/)
              .filter(Boolean)
              .map((para) => (
                <p key={para.slice(0, 32)}>{para}</p>
              ))}
          </div>
        )}

        <ul aria-label="Highlights" className="mt-6 flex flex-wrap gap-2.5">
          {HIGHLIGHTS.map((h) => (
            <li
              key={h.label}
              className="inline-flex h-[34px] items-center gap-2 rounded-nav bg-surface px-3.5 text-[13px] font-medium text-ink-2 shadow-card"
            >
              {h.icon}
              {h.label}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8">
        <StatsPanelBlock />
      </div>
    </Section>
  )
}

function BoltIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 text-accent" fill="currentColor">
      <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
    </svg>
  )
}

function ShieldIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-4 text-accent-ink"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  )
}
