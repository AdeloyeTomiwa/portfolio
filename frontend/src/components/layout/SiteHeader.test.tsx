import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { json, mockApi, renderWithProviders } from '@/test/utils'

import { SiteHeader } from './SiteHeader'

const profile = (cv_url: string | null) => ({
  id: 1,
  name: 'Ada Lovelace',
  headline: 'Engineer',
  email: '',
  cv_url,
})

function setup(cvUrl: string | null = null) {
  mockApi({ 'GET /profile': () => json(profile(cvUrl)) })
  const user = userEvent.setup()
  renderWithProviders(<SiteHeader />)
  const toggle = screen.getByRole('button', { name: 'Open menu' })
  const menu = document.getElementById('site-menu') as HTMLElement
  return { user, toggle, menu }
}

describe('SiteHeader mobile menu', () => {
  it('starts closed', () => {
    const { toggle, menu } = setup()
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveAttribute('aria-controls', 'site-menu')
    expect(menu).not.toBeVisible()
  })

  it('opens with the section links and locks page scroll', async () => {
    const { user, toggle, menu } = setup()
    await user.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(toggle).toHaveAccessibleName('Close menu')
    expect(menu).toBeVisible()
    const links = within(menu).getAllByRole('link')
    expect(links.map((l) => l.textContent)).toEqual([
      'Projects',
      'Experience',
      'Skills',
      'Contact',
      'Hire me',
    ])
    expect(within(menu).getByRole('link', { name: 'Projects' })).toHaveAttribute(
      'href',
      '/#projects',
    )
    expect(document.body.style.overflow).toBe('hidden')
  })

  it('closes on Escape and returns focus to the toggle', async () => {
    const { user, toggle, menu } = setup()
    await user.click(toggle)
    await user.keyboard('{Escape}')

    expect(menu).not.toBeVisible()
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveFocus()
    expect(document.body.style.overflow).toBe('')
  })

  it('closes when a link is chosen or the toggle is pressed again', async () => {
    const { user, toggle, menu } = setup()
    await user.click(toggle)
    await user.click(within(menu).getByRole('link', { name: 'Skills' }))
    expect(menu).not.toBeVisible()

    await user.click(toggle)
    await user.click(screen.getByRole('button', { name: 'Close menu' }))
    expect(menu).not.toBeVisible()
  })

  it('offers the CV (through the counting API route) only when one is uploaded', async () => {
    const { user, toggle, menu } = setup('https://cdn.example.com/cv.pdf')
    await user.click(toggle)
    const cv = await within(menu).findByRole('link', { name: 'Download CV' })
    expect(cv).toHaveAttribute('href', '/api/v1/cv')
  })

  it('has a skip link to the main content', () => {
    setup()
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main')
  })
})
