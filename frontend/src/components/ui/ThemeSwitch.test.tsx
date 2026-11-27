import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { stubMatchMedia } from '@/test/utils'

import { ThemeSwitch } from './ThemeSwitch'

const html = document.documentElement

describe('ThemeSwitch', () => {
  it('follows the system theme until clicked', () => {
    stubMatchMedia({ systemDark: true })
    render(<ThemeSwitch />)
    expect(html).toHaveAttribute('data-theme', 'dark')
    expect(localStorage.getItem('theme')).toBeNull()
  })

  it('toggles light <-> dark and remembers the choice', async () => {
    const user = userEvent.setup()
    render(<ThemeSwitch />)
    const button = screen.getByRole('button', { name: 'Toggle dark mode' })
    expect(html).toHaveAttribute('data-theme', 'light')

    await user.click(button)
    expect(html).toHaveAttribute('data-theme', 'dark')
    expect(localStorage.getItem('theme')).toBe('dark')

    await user.click(button)
    expect(html).toHaveAttribute('data-theme', 'light')
    expect(localStorage.getItem('theme')).toBe('light')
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
    expect(html).toHaveAttribute('data-theme', 'dark')
  })
})
