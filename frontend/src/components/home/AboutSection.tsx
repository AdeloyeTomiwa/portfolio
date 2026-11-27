import type { ReactNode } from 'react'

import { useProfile } from '@/api'
import { ErrorNotice, Section, Skeleton, TechIcon } from '@/components/ui'

import { StatsPanelBlock } from './StatsPanel'

const HIGHLIGHTS: Array<{ label: string; icon: ReactNode }> = [
  {
    label: 'Python & FastAPI',
    icon: (
      <span className="flex -space-x-1">
        <TechIcon name="python" className="size-4" />
        <TechIcon name="fastapi" className="size-4" />
      </span>
    ),
  },
  { label: 'React', icon: <TechIcon name="react" className="size-4" /> },
  { label: 'ISO 27001 / 9001 background', icon: <ShieldIcon /> },
]

/**
 * About (#about): profile.about, three highlight chips and the stats panel, on the grey band
 * (the reference puts its stats inside a grey "about" section the same way).
 */
export function AboutSection() {
  const { data: profile, isPending, isError, refetch, isRefetching } = useProfile()

  return (
    <Section id="about" tone="soft" title="About me">
      <div className="mx-auto max-w-[640px] text-center">
        {isPending ? (
          <div
            role="status"
            aria-label="Loading about"
            className="flex flex-col items-center gap-2.5"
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

        <ul aria-label="Highlights" className="mt-6 flex flex-wrap justify-center gap-2.5">
          {HIGHLIGHTS.map((h) => (
            <li
              key={h.label}
              className="inline-flex h-[34px] items-center gap-2 rounded-full bg-surface px-3.5 text-sm font-medium text-ink shadow-card"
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
