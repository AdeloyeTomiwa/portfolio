import { Link } from 'react-router-dom'

import type { ProjectSummary } from '@/api'
import { Badge, Card, CardBody, CardMedia, CardText, CardTitle } from '@/components/ui'
import { formatDateRange } from '@/lib/dates'

/**
 * Project card (STYLE.md §6). The title link covers the whole card (stretched link), so the
 * card is one big target for the case study; Live and Code sit above it and stay clickable.
 */
export function ProjectCard({ project }: { project: ProjectSummary }) {
  const caseStudy = `/projects/${project.slug}`
  const dates = formatDateRange(project.start_date, project.end_date)

  return (
    <Card as="article" interactive className="w-full">
      <CardMedia src={project.images[0]} alt={`Preview of ${project.title}`} />
      <CardBody>
        <div className="flex items-start justify-between gap-3">
          <CardTitle>
            <Link
              to={caseStudy}
              className="text-ink no-underline after:absolute after:inset-0 after:rounded-card after:content-['']"
            >
              {project.title}
            </Link>
          </CardTitle>
          {project.featured && <Badge tone="accent">Featured</Badge>}
        </div>
        <CardText>{project.summary}</CardText>
        {project.tech_stack.length > 0 && (
          <ul
            aria-label="Tech stack"
            className="flex flex-wrap gap-y-0.5 pt-1 text-[11.5px] font-medium tracking-[0.08em] text-ink-2 uppercase"
          >
            {project.tech_stack.map((tech) => (
              <li
                key={tech}
                className="not-first:before:mx-1.5 not-first:before:text-ink-4 not-first:before:content-['·']"
              >
                {tech}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-hair pt-3.5">
          {dates && <span className="mr-auto text-xs text-ink-3 sm:text-[12.5px]">{dates}</span>}
          {project.live_url && (
            <ExternalLink href={project.live_url} label="Live" title={project.title} />
          )}
          {project.repo_url && (
            <ExternalLink href={project.repo_url} label="Code" title={project.title} />
          )}
          <span
            aria-hidden="true"
            className="inline-flex items-center gap-1 text-sm font-medium text-accent-ink"
          >
            Case study
            <span className="-mt-px text-base leading-none">›</span>
          </span>
        </div>
      </CardBody>
    </Card>
  )
}

function ExternalLink({ href, label, title }: { href: string; label: string; title: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label}: ${title} (opens in a new tab)`}
      className="relative z-10 inline-flex items-center gap-1 text-sm font-medium text-accent-ink underline-offset-2 hover:underline"
    >
      {label}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M7 17 17 7M9 7h8v8" />
      </svg>
    </a>
  )
}
