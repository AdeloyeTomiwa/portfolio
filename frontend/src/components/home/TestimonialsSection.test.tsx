import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { Testimonial } from '@/api'
import { json, mockApi, renderWithProviders } from '@/test/utils'

import { TestimonialsSection } from './TestimonialsSection'

const testimonial = (overrides: Partial<Testimonial> = {}): Testimonial => ({
  id: 1,
  order: 0,
  visible: true,
  created_at: '2026-01-01T00:00:00',
  updated_at: '2026-01-01T00:00:00',
  name: 'Ada Example',
  role: 'Engineering Manager',
  company: 'Example Ltd',
  relationship: 'Managed me on the payments team',
  quote: 'Shipped the repayment flow ahead of schedule.',
  photo_url: null,
  profile_url: 'https://www.linkedin.com/in/ada-example',
  given_on: '2026-05-01',
  ...overrides,
})

describe('TestimonialsSection', () => {
  it('renders nothing when there are no testimonials', async () => {
    mockApi({ 'GET /testimonials': () => json([]) })
    const { container } = renderWithProviders(<TestimonialsSection />)
    // Give the query a tick to resolve, then confirm nothing was drawn.
    await new Promise((r) => setTimeout(r, 0))
    expect(container).toBeEmptyDOMElement()
  })

  it('shows the person, their words and a link to verify them', async () => {
    mockApi({ 'GET /testimonials': () => json([testimonial()]) })
    renderWithProviders(<TestimonialsSection />)

    expect(await screen.findByRole('heading', { name: 'Ada Example' })).toBeInTheDocument()
    expect(screen.getByText('Engineering Manager, Example Ltd')).toBeInTheDocument()
    expect(screen.getByText('Managed me on the payments team')).toBeInTheDocument()
    expect(screen.getByText('Shipped the repayment flow ahead of schedule.')).toBeInTheDocument()
    expect(screen.getByText('May 2026')).toBeInTheDocument()
    expect(screen.getByText('AE')).toBeInTheDocument() // initials when there is no photo

    const link = screen.getByRole('link', {
      name: 'View on LinkedIn: Ada Example (opens in a new tab)',
    })
    expect(link).toHaveAttribute('href', 'https://www.linkedin.com/in/ada-example')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('uses the uploaded photo and a generic label for non-LinkedIn profiles', async () => {
    mockApi({
      'GET /testimonials': () =>
        json([
          testimonial({
            photo_url: '/api/v1/media/ada.webp',
            profile_url: 'https://ada.example.com',
            company: null,
            relationship: null,
            given_on: null,
          }),
        ]),
    })
    const { container } = renderWithProviders(<TestimonialsSection />)

    expect(
      await screen.findByRole('link', {
        name: 'View profile: Ada Example (opens in a new tab)',
      }),
    ).toHaveTextContent('View profile')
    expect(container.querySelector('img')).toHaveAttribute('src', '/api/v1/media/ada.webp')
    expect(screen.getByText('Engineering Manager')).toBeInTheDocument()
  })
})
