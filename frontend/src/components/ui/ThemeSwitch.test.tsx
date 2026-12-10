import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { stubMatchMedia } from '@/test/utils'

import { ThemeSwitch } from './ThemeSwitch'

const html = document.documentElement

describe('ThemeSwitch', () => {
  it('is dark by default, even on a light system, until clicked', () => {
    stubMatchMedia({ systemDark: false })
    render(<ThemeSwitch />)
    expect(html).toHaveAttribute('data-theme', 'dark')
    expect(localStorage.getItem('theme')).toBeNull()
  })

  it('follows the system theme when "system" was chosen', () => {
    stubMatchMedia({ systemDark: false })
    localStorage.setItem('theme', 'system')
    render(<ThemeSwitch />)
    expect(html).toHaveAttribute('data-theme', 'light')
  })

  it('toggles light <-> dark and remembers the choice', async () => {
    const user = userEvent.setup()
    render(<ThemeSwitch />)
    const button = screen.getByRole('button', { name: 'Toggle dark mode' })
    expect(html).toHaveAttribute('data-theme', 'dark')

    await user.click(button)
    expect(html).toHaveAttribute('data-theme', 'light')
    expect(localStorage.getItem('theme')).toBe('light')

    await user.click(button)
    expect(html).toHaveAttribute('data-theme', 'dark')
    expect(localStorage.getItem('theme')).toBe('dark')
  })

  it('starts from a saved choice over the system theme', () => {
    stubMatchMedia({ systemDark: true })
    localStorage.setItem('theme', 'light')
    render(<ThemeSwitch />)
    expect(html).toHaveAttribute('data-theme', 'light')
  })

  it('works from the keyboard', async () => {
    const user = userEvent.setup()
    render(<ThemeSwitch />)
    await user.tab()
    expect(screen.getByRole('button', { name: 'Toggle dark mode' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(html).toHaveAttribute('data-theme', 'light')
  })
})
