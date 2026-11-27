import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { json, mockApi, renderWithProviders } from '@/test/utils'

import ContactForm from './ContactForm'

const VALID = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  topic: 'Freelance project',
  message: 'I would like to build an analytics dashboard.',
}

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Name'), VALID.name)
  await user.type(screen.getByLabelText('Email'), VALID.email)
  await user.selectOptions(screen.getByLabelText("What's this about?"), VALID.topic)
  await user.type(screen.getByLabelText('Message'), VALID.message)
}

const submit = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'Send message' }))

describe('ContactForm', () => {
  it('shows linked field errors, focuses the first one and sends nothing when invalid', async () => {
    const api = mockApi({})
    const user = userEvent.setup()
    renderWithProviders(<ContactForm />)

    await user.type(screen.getByLabelText('Email'), 'not-an-email')
    await submit(user)

    const name = screen.getByLabelText('Name')
    await waitFor(() => expect(name).toHaveFocus())
    expect(name).toHaveAttribute('aria-invalid', 'true')
    expect(name).toHaveAccessibleDescription('Please enter your name (at least 2 characters).')
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
      'Please enter a valid email address.',
    )
    expect(screen.getByLabelText("What's this about?")).toHaveAccessibleDescription(
      'Please choose what this is about.',
    )
    expect(screen.getByLabelText('Message')).toHaveAccessibleDescription(
      'Please write at least 10 characters.',
    )
    expect(api).not.toHaveBeenCalled()

    // Errors clear live once corrected.
    await user.type(name, 'Ada')
    expect(name).not.toHaveAttribute('aria-invalid')
  })

  it('sends the message, announces success and resets the form', async () => {
    const api = mockApi({ 'POST /contact': () => json({ detail: 'Message received' }, 201) })
    const user = userEvent.setup()
    renderWithProviders(<ContactForm />)

    await fillValid(user)
    await submit(user)

    const status = await screen.findByRole('status')
    expect(status).toHaveTextContent('Thanks! Your message has been sent.')
    await waitFor(() => expect(status).toHaveFocus())
    expect(screen.getByLabelText('Name')).toHaveValue('')
    expect(screen.getByLabelText('Message')).toHaveValue('')

    expect(api).toHaveBeenCalledTimes(1)
    const [url, init] = api.mock.calls[0] ?? []
    expect(url).toBe('/api/v1/contact')
    expect(JSON.parse(String(init?.body))).toEqual({
      name: VALID.name,
      email: VALID.email,
      company_or_website: null,
      topic: VALID.topic,
      message: VALID.message,
      website_url: '',
      turnstile_token: null,
    })
  })

  it('keeps the input and offers a retry when the server fails', async () => {
    let calls = 0
    mockApi({
      'POST /contact': () =>
        ++calls === 1 ? json({ detail: 'boom' }, 500) : json({ detail: 'ok' }, 201),
    })
    const user = userEvent.setup()
    renderWithProviders(<ContactForm />)

    await fillValid(user)
    await submit(user)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("Your message couldn't be sent. Please try again.")
    expect(screen.getByLabelText('Name')).toHaveValue(VALID.name)

    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Thanks!')
    expect(calls).toBe(2)
  })

  it('explains a network failure', async () => {
    mockApi({
      'POST /contact': () => {
        throw new TypeError('Failed to fetch')
      },
    })
    const user = userEvent.setup()
    renderWithProviders(<ContactForm />)
    await fillValid(user)
    await submit(user)
    expect(await screen.findByRole('alert')).toHaveTextContent('Check your connection')
  })

  it('tells the visitor to wait when rate limited (429), without a retry button', async () => {
    mockApi({
      'POST /contact': () => json({ detail: 'Rate limit exceeded: 5 per 1 hour' }, 429),
    })
    const user = userEvent.setup()
    renderWithProviders(<ContactForm />)

    await fillValid(user)
    await submit(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many messages, please try again later.',
    )
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Message')).toHaveValue(VALID.message)
  })

  it('maps server-side validation errors (422) onto the fields', async () => {
    mockApi({
      'POST /contact': () =>
        json(
          { detail: [{ loc: ['body', 'email'], msg: 'Email domain does not accept mail' }] },
          422,
        ),
    })
    const user = userEvent.setup()
    renderWithProviders(<ContactForm />)

    await fillValid(user)
    await submit(user)

    expect(await screen.findByText('Please check the highlighted fields.')).toBeInTheDocument()
    const email = screen.getByLabelText('Email')
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(email).toHaveAccessibleDescription('Email domain does not accept mail')
  })

  it('counts message characters', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ContactForm />)
    await user.type(screen.getByLabelText('Message'), 'Hello')
    expect(screen.getByText('5/5,000')).toBeInTheDocument()
  })
})
