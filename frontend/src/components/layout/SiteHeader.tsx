import { type KeyboardEvent, useCallback, useEffect, useRef, useState } from 'react'

import { apiUrl, useProfile, useTestimonials } from '@/api'
import { Button, Container, Logo, ThemeSwitch } from '@/components/ui'
import { useActiveSection } from '@/hooks/useActiveSection'
import { useScrolled } from '@/hooks/useScrolled'
import { track } from '@/lib/analytics'
import { cx } from '@/lib/cx'

const BASE_LINKS = [
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'skills', label: 'Skills' },
  { id: 'contact', label: 'Contact' },
]
/** "Testimonials" joins the nav (after Experience, in page order) once there are any. */
const WITH_TESTIMONIALS = [
  ...BASE_LINKS.slice(0, 2),
  { id: 'testimonials', label: 'Testimonials' },
  ...BASE_LINKS.slice(2),
]
const CV_URL = apiUrl('/cv')
const FOCUSABLE = 'a[href], button:not([disabled])'

/**
 * Sticky site header (STYLE.md §8). Transparent at the top of the page, then the blurred
 * surface with a hairline once scrolled. Below 1001px the links collapse into a menu.
 */
export function SiteHeader() {
  const scrolled = useScrolled()
  const { data: testimonials } = useTestimonials()
  const NAV_LINKS = testimonials?.length ? WITH_TESTIMONIALS : BASE_LINKS
  const active = useActiveSection(NAV_LINKS.map((l) => l.id))
  const { data: profile } = useProfile()
  const hasCv = Boolean(profile?.cv_url)

  const [open, setOpen] = useState(false)
  const menuId = 'site-menu' // stable: useId differs between pre-render and hydration
  const headerRef = useRef<HTMLElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)

  const close = useCallback((returnFocus = false) => {
    setOpen(false)
    if (returnFocus) toggleRef.current?.focus()
  }, [])

  // Lock page scroll while the menu is open; close it if the window grows to desktop width.
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const desktop = window.matchMedia('(min-width: 1001px)')
    const onResize = () => desktop.matches && setOpen(false)
    desktop.addEventListener('change', onResize)
    return () => {
      document.body.style.overflow = prev
      desktop.removeEventListener('change', onResize)
    }
  }, [open])

  // Escape closes; Tab is trapped inside the header (toggle + menu) while open.
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!open) return
    if (event.key === 'Escape') {
      event.preventDefault()
      close(true)
      return
    }
    if (event.key !== 'Tab' || !headerRef.current) return
    const items = [...headerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (el) => el.offsetParent !== null,
    )
    const first = items[0]
    const last = items[items.length - 1]
    if (!first || !last) return
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const solid = scrolled || open

  return (
    <>
      <a
        href="#main"
        className="fixed top-2.5 left-2.5 z-[300] -translate-y-[200%] rounded-[10px] bg-ink px-3.5 py-2 text-[13px] font-medium text-canvas no-underline focus:translate-y-0"
      >
        Skip to content
      </a>

      <header
        ref={headerRef}
        onKeyDown={onKeyDown}
        className={cx(
          'sticky top-0 z-[100] transition-[background-color,box-shadow] duration-200',
          solid
            ? 'bg-[var(--header-bg)] shadow-[inset_0_-1px_0_var(--hair)] backdrop-blur-[18px] backdrop-saturate-[1.8]'
            : 'bg-transparent',
        )}
      >
        <Container className="relative flex h-[var(--head-h)] items-center justify-between gap-4">
          <a href="/" className="rounded-nav">
            <Logo />
          </a>

          {/* Desktop navigation */}
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={`/#${link.id}`}
                aria-current={active === link.id ? 'true' : undefined}
                className={cx(
                  'relative inline-flex h-8 items-center px-2.5 text-xs font-medium tracking-[0.12em] whitespace-nowrap uppercase no-underline transition-colors hover:text-ink',
                  'after:absolute after:inset-x-2.5 after:bottom-0.5 after:h-0.5 after:rounded-full after:bg-accent after:transition-opacity',
                  active === link.id ? 'text-ink after:opacity-100' : 'text-ink-3 after:opacity-0',
                )}
              >
                {link.label}
              </a>
            ))}
            {hasCv && (
              <a
                href={CV_URL}
                target="_blank"
                rel="noopener"
                onClick={() => track('cv_download', { location: 'header' })}
                className="inline-flex h-8 items-center gap-1.5 px-2.5 text-xs font-medium tracking-[0.12em] whitespace-nowrap text-ink-3 uppercase no-underline transition-colors hover:text-ink"
              >
                <DownloadIcon />
                Download CV
              </a>
            )}
            <ThemeSwitch className="ml-1" />
            <Button
              href="/#contact"
              size="sm"
              className="ml-1"
              onClick={() => track('hire_me_click', { location: 'header' })}
            >
              Hire me
            </Button>
          </nav>

          <div className="flex items-center gap-1 lg:hidden">
            <ThemeSwitch />

            {/* Mobile menu toggle */}
            <button
              ref={toggleRef}
              type="button"
              aria-expanded={open}
              aria-controls={menuId}
              aria-label={open ? 'Close menu' : 'Open menu'}
              onClick={() => setOpen((o) => !o)}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-ink hover:bg-fill lg:hidden"
            >
              <MenuIcon open={open} />
            </button>
          </div>
        </Container>

        {/* Mobile menu */}
        <div
          id={menuId}
          hidden={!open}
          className="absolute inset-x-0 top-full animate-menu-drop bg-canvas shadow-[var(--elev-float),inset_0_1px_0_var(--hair)] lg:hidden"
        >
          <Container as="nav" aria-label="Main" className="flex flex-col pt-1 pb-5">
            {NAV_LINKS.map((link, i) => (
              <a
                key={link.id}
                href={`/#${link.id}`}
                onClick={() => close()}
                aria-current={active === link.id ? 'true' : undefined}
                className={cx(
                  'relative flex h-12 items-center px-1.5 text-base font-medium text-ink no-underline',
                  i > 0 &&
                    'before:absolute before:inset-x-1.5 before:top-0 before:h-px before:bg-hair',
                  active === link.id && 'text-accent-ink',
                )}
              >
                {link.label}
              </a>
            ))}
            {hasCv && (
              <a
                href={CV_URL}
                target="_blank"
                rel="noopener"
                onClick={() => {
                  track('cv_download', { location: 'menu' })
                  close()
                }}
                className="relative flex h-12 items-center gap-2 px-1.5 text-base font-medium text-ink no-underline before:absolute before:inset-x-1.5 before:top-0 before:h-px before:bg-hair"
              >
                <DownloadIcon />
                Download CV
              </a>
            )}
            <Button
              href="/#contact"
              size="lg"
              fullWidth
              className="mt-3"
              onClick={() => {
                track('hire_me_click', { location: 'menu' })
                close()
              }}
            >
              Hire me
            </Button>
          </Container>
        </div>
      </header>

      {/* Backdrop: tap outside the menu to close it */}
      {open && (
        <div
          aria-hidden="true"
          onClick={() => close()}
          className="fixed inset-0 z-[90] animate-fade-in bg-canvas/60 lg:hidden"
        />
      )}
    </>
  )
}

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
    </svg>
  )
}

function DownloadIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-[15px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14" />
    </svg>
  )
}
