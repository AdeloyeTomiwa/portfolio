import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { json, mockApi, renderWithProviders } from '@/test/utils'

import RecommendPage from './RecommendPage'

const submit = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'Send recommendation' }))

describe('RecommendPage', () => {
  it('requires the essentials, a full profile link and consent before sending', async () => {
    const api = mockApi({})
    const user = userEvent.setup()
    renderWithProviders(<RecommendPage />, { route: '/recommend' })

    await user.type(screen.getByLabelText('LinkedIn profile'), 'linkedin')
    await submit(user)

    const name = screen.getByLabelText('Full name')
    await waitFor(() => expect(name).toHaveFocus())
    expect(name).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('LinkedIn profile')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText(/I agree that my name/)).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Please confirm this can be published.')).toBeInTheDocument()
    expect(api).not.toHaveBeenCalledWith(
      expect.stringContaining('/testimonials'),
      expect.anything(),
    )
  })

  it('sends the recommendation for review and thanks the person', async () => {
    const api = mockApi({
      'GET /profile': () => json({ name: 'Adeloye Oreoluwa Oluwatomiwa' }),
      'POST /testimonials': () => json({ detail: 'ok' }, 201),
    })
    const user = userEvent.setup()
    renderWithProviders(<RecommendPage />, { route: '/recommend' })

    await user.type(screen.getByLabelText('Full name'), 'Ada Example')
    await user.type(screen.getByLabelText('Job title'), 'Engineering Manager')
    await user.type(
      screen.getByLabelText('Your recommendation'),
      'Shipped the repayment flow ahead of schedule.',
    )
    await user.type(
      screen.getByLabelText('LinkedIn profile'),
      'https://www.linkedin.com/in/ada-example',
    )
    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.click(screen.getByLabelText(/I agree that my name/))
    await submit(user)

    expect(await screen.findByRole('status')).toHaveTextContent('Thank you!')
    const call = api.mock.calls.find(([, init]) => init?.method === 'POST')
    expect(call).toBeDefined()
    expect(JSON.parse(String(call?.[1]?.body))).toMatchObject({
      name: 'Ada Example',
      role: 'Engineering Manager',
      company: null,
      relationship: null,
      profile_url: 'https://www.linkedin.com/in/ada-example',
      email: 'ada@example.com',
      consent: true,
      website_url: '',
    })
  })
})
