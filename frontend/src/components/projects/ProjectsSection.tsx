import { useMemo } from 'react'

import { useProjects } from '@/api'
import { ErrorNotice, Reveal, Section, SkeletonCard } from '@/components/ui'

import { ProjectCard } from './ProjectCard'

/**
 * Card grid (STYLE.md §3): 1 / 2 / 3 columns, gap 14px / 20px. From 1001px it is a wrapping
 * flex row so a short last row is centred (a CSS grid can't centre a partial row).
 */
const GRID =
  'grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-5 lg:flex lg:flex-wrap lg:justify-center'
const ITEM = 'flex lg:w-[calc((100%_-_40px)/3)]'

/** "Things I have built" (#projects). Featured first, then the admin's order. */
export function ProjectsSection() {
  const { data, isPending, isError, refetch, isRefetching } = useProjects()

  // Stable sort: featured projects first; inside each group the API's `order` is kept.
  const projects = useMemo(
    () => (data ? [...data].sort((a, b) => Number(b.featured) - Number(a.featured)) : []),
    [data],
  )

  return (
    <Section id="projects" offscreen title="Things I have built">
      {isPending ? (
        <div role="status" aria-label="Loading projects" className={GRID}>
          {[0, 1, 2].map((i) => (
            <div key={i} className={ITEM}>
              <div className="w-full">
                <SkeletonCard />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <ErrorNotice what="the projects" onRetry={() => void refetch()} retrying={isRefetching} />
      ) : projects.length === 0 ? (
        <p className="text-center text-ink-3">Projects are on their way.</p>
      ) : (
        <ul className={GRID}>
          {projects.map((project, i) => (
            <Reveal as="li" key={project.id} delay={Math.min(i, 3) * 0.05} className={ITEM}>
              <ProjectCard project={project} />
            </Reveal>
          ))}
        </ul>
      )}
    </Section>
  )
}
