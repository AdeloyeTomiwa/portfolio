import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'

import { ApiError, type Project, useProject } from '@/api'
import { CaseStudy } from '@/components/projects/CaseStudy'
import { Seo } from '@/components/Seo'
import { Badge, Button, Container, ErrorNotice, Skeleton, Tag } from '@/components/ui'
import { formatDateRange } from '@/lib/dates'
import { responsiveImage } from '@/lib/images'

import NotFoundPage from './NotFoundPage'

/** /projects/:slug: case study page (its own chunk; Markdown rendering loads only if needed). */
export default function ProjectDetailPage() {
  const { slug = '' } = useParams()
  const { data: project, isPending, isError, error, refetch, isRefetching } = useProject(slug)

  if (isError && error instanceof ApiError && error.status === 404) {
    return (
      <NotFoundPage
        title="Project not found"
        message="This project doesn't exist, or it has been hidden."
      />
    )
  }

  return (
    <article className="pb-16 lg:pb-[72px]">
      <Container className="max-w-[760px] pt-8 lg:pt-12">
        <BackLink />
        {isPending ? (
          <DetailSkeleton />
        ) : isError ? (
          <ErrorNotice
            what="this project"
            onRetry={() => void refetch()}
            retrying={isRefetching}
            className="mt-6"
          />
        ) : (
          <ProjectContent project={project} />
        )}
      </Container>
    </article>
  )
}

function ProjectContent({ project }: { project: Project }) {
  const dates = formatDateRange(project.start_date, project.end_date)
  const [hero, ...gallery] = project.images

  return (
    <>
      <Seo
        title={`${project.title} · Oluwatomiwa Adeloye`}
        description={project.summary}
        path={`/projects/${project.slug}`}
        image={hero}
        type="article"
      />

      <header className="mt-5">
        {project.featured && <Badge tone="accent">Featured project</Badge>}
        <h1 className="mt-3 text-[31px] leading-[1.08] tracking-[-0.02em] text-balance sm:text-[40px]">
          {project.title}
        </h1>
        <p className="mt-3 text-lg text-ink-3">{project.summary}</p>

        <dl className="mt-6 grid grid-cols-1 gap-4 rounded-card bg-surface p-4 shadow-card sm:grid-cols-2 sm:p-5">
          {project.role && <Meta label="My role">{project.role}</Meta>}
          {dates && <Meta label="Dates">{dates}</Meta>}
          {project.tech_stack.length > 0 && (
            <Meta label="Stack" wide>
              <ul className="mt-0.5 flex flex-wrap gap-x-3 gap-y-1.5">
                {project.tech_stack.map((tech) => (
                  <Tag key={tech} label={tech} />
                ))}
              </ul>
            </Meta>
          )}
        </dl>

        <ProjectLinks project={project} />
      </header>

      <figure className="mt-8 overflow-hidden rounded-card shadow-card">
        {hero ? (
          <img
            {...responsiveImage(hero, [640, 960, 1280])}
            sizes="(min-width: 800px) 760px, 100vw"
            alt={`${project.title} screenshot`}
            width={1280}
            height={720}
            fetchPriority="high"
            decoding="async"
            className="aspect-video w-full object-cover"
          />
        ) : (
          <div
            role="img"
            aria-label={`${project.title}: screenshot coming soon`}
            className="flex aspect-video w-full items-center justify-center bg-[image:var(--media-placeholder)] text-sm font-medium text-white/80"
          >
            Screenshot coming soon
          </div>
        )}
      </figure>

      {project.metrics.length > 0 && (
        <section aria-labelledby="results-title" className="mt-8 rounded-card bg-accent-soft p-5">
          <h2 id="results-title" className="text-base font-semibold tracking-normal text-ink">
            Key results
          </h2>
          <ul className="mt-3 space-y-2">
            {project.metrics.map((metric) => (
              <li key={metric} className="flex gap-2.5 text-[15px] text-ink">
                <CheckIcon />
                {metric}
              </li>
            ))}
          </ul>
        </section>
      )}

      {project.body.trim() && (
        <div className="mt-10">
          <CaseStudy slug={project.slug} body={project.body} />
        </div>
      )}

      {gallery.length > 0 && (
        <section aria-labelledby="gallery-title" className="mt-12">
          <h2 id="gallery-title" className="text-[22px] tracking-[-0.02em]">
            Gallery
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {gallery.map((src, i) => (
              <li key={src}>
                <a
                  href={src}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block overflow-hidden rounded-card shadow-card transition-shadow hover:shadow-card-hover"
                >
                  <img
                    src={src}
                    alt={`${project.title} screenshot ${i + 2}`}
                    width={800}
                    height={450}
                    loading="lazy"
                    decoding="async"
                    className="aspect-video w-full object-cover"
                  />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-hair pt-6">
        <BackLink />
        <Button href="/#contact" variant="secondary">
          Work with me
        </Button>
      </footer>
    </>
  )
}

function ProjectLinks({ project }: { project: Project }) {
  if (!project.live_url && !project.repo_url) return null
  return (
    <div className="mt-5 flex flex-wrap gap-2.5">
      {project.live_url && (
        <Button href={project.live_url} target="_blank">
          View live site
        </Button>
      )}
      {project.repo_url && (
        <Button href={project.repo_url} target="_blank" variant="secondary">
          View code
        </Button>
      )}
    </div>
  )
}

function Meta({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? 'sm:col-span-2' : undefined}>
      <dt className="text-[13px] text-ink-3">{label}</dt>
      <dd className="mt-0.5 text-[15px] font-medium text-ink">{children}</dd>
    </div>
  )
}

function BackLink() {
  return (
    <Link
      to="/#projects"
      className="inline-flex items-center gap-1 text-sm font-medium text-accent-ink no-underline hover:underline"
    >
      <span aria-hidden="true" className="-mt-px text-base leading-none">
        ‹
      </span>
      Back to projects
    </Link>
  )
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="mt-[3px] size-4 shrink-0 text-accent-ink"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12.5 10 17 19 7" />
    </svg>
  )
}

function DetailSkeleton() {
  return (
    <div role="status" aria-label="Loading project" className="mt-6 flex flex-col gap-3">
      <Skeleton shape="text" className="w-2/3 text-[40px]" />
      <Skeleton shape="text" className="w-full text-lg" />
      <Skeleton className="mt-4 h-28 w-full rounded-card" />
      <Skeleton className="mt-4 aspect-video w-full rounded-card" />
    </div>
  )
}
