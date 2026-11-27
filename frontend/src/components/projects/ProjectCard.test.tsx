import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { ProjectSummary } from '@/api'
import { renderWithProviders } from '@/test/utils'

import { ProjectCard } from './ProjectCard'

const project = (overrides: Partial<ProjectSummary> = {}): ProjectSummary => ({
  id: 7,
  order: 0,
  visible: true,
  created_at: '2026-01-01T00:00:00',
  updated_at: '2026-01-01T00:00:00',
  slug: 'resuglow',
  title: 'ResuGlow',
  summary: 'AI resume builder.',
  role: 'Full stack',
  tech_stack: ['React', 'FastAPI'],
  live_url: 'https://resuglow.example.com',
  repo_url: 'https://github.com/example/resuglow',
  images: ['https://res.cloudinary.com/demo/image/upload/v1/resuglow.png'],
  metrics: [],
  featured: true,
  start_date: '2025-01-01',
  end_date: null,
  ...overrides,
})

describe('ProjectCard', () => {
  it('links the title to the case study and shows summary, tags and badge', () => {
    renderWithProviders(<ProjectCard project={project()} />)

    expect(screen.getByRole('article')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'ResuGlow' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'ResuGlow' })).toHaveAttribute(
      'href',
      '/projects/resuglow',
    )
    expect(screen.getByText('AI resume builder.')).toBeInTheDocument()
    expect(screen.getByText('React')).toBeInTheDocument()
    expect(screen.getByText('FastAPI')).toBeInTheDocument()
    expect(screen.getByText('Featured')).toBeInTheDocument()
  })

  it('opens Live and Code in a new tab with descriptive names', () => {
    renderWithProviders(<ProjectCard project={project()} />)

    const live = screen.getByRole('link', { name: 'Live: ResuGlow (opens in a new tab)' })
    expect(live).toHaveAttribute('href', 'https://resuglow.example.com')
    expect(live).toHaveAttribute('target', '_blank')
    expect(live).toHaveAttribute('rel', expect.stringContaining('noopener'))
    expect(
      screen.getByRole('link', { name: 'Code: ResuGlow (opens in a new tab)' }),
    ).toHaveAttribute('href', 'https://github.com/example/resuglow')
  })

  it('serves a responsive, described preview image', () => {
    renderWithProviders(<ProjectCard project={project()} />)
    const img = screen.getByRole('img', { name: 'Preview of ResuGlow' })
    expect(img.getAttribute('srcset')).toContain('w_400')
    expect(img.getAttribute('srcset')).toContain('w_800')
  })

  it('omits optional parts that are missing', () => {
    renderWithProviders(
      <ProjectCard
        project={project({ live_url: null, repo_url: null, featured: false, tech_stack: [] })}
      />,
    )
    expect(screen.queryByRole('link', { name: /Live:/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Code:/ })).not.toBeInTheDocument()
    expect(screen.queryByText('Featured')).not.toBeInTheDocument()
    expect(screen.getAllByRole('link')).toHaveLength(1)
  })
})
