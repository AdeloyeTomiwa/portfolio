import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'

import { Logo, ThemeToggle } from '@/components/ui'
import { cx } from '@/lib/cx'

import { useMessages } from './api'
import { useAuth } from './auth/authContext'

const NAV = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/profile', label: 'Profile' },
  { to: '/admin/stats', label: 'Stats' },
  { to: '/admin/projects', label: 'Projects' },
  { to: '/admin/experience', label: 'Experience' },
  { to: '/admin/skills', label: 'Skills' },
  { to: '/admin/education', label: 'Education' },
  { to: '/admin/testimonials', label: 'Testimonials' },
  { to: '/admin/messages', label: 'Messages' },
] as const

/** Signed-in shell: sidebar on desktop, scrollable top nav on small screens. */
export function AdminLayout() {
  const { status, logout } = useAuth()
  const location = useLocation()

  if (status === 'checking') {
    return (
      <div role="status" className="flex min-h-dvh items-center justify-center text-sm text-ink-3">
        Checking your session…
      </div>
    )
  }
  if (status === 'anonymous') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="sticky top-0 z-20 flex flex-col bg-[var(--header-bg)] shadow-[inset_0_-1px_0_var(--hair)] backdrop-blur-[18px] lg:h-dvh lg:shadow-[inset_-1px_0_0_var(--hair)]">
        <div className="flex h-14 items-center justify-between gap-3 px-4 lg:px-5">
          <span className="inline-flex items-center gap-2">
            <Logo variant="mark" />
            <span className="text-[15px] font-semibold">Admin</span>
          </span>
          <button
            type="button"
            onClick={() => void logout()}
            className="cursor-pointer text-sm text-ink-3 hover:text-ink lg:hidden"
          >
            Log out
          </button>
        </div>
        <nav
          aria-label="Admin"
          // relative: makes the nav the containing block of the sr-only badge text, so the
          // horizontal scroll clips it instead of widening the page on phones.
          className="relative overflow-x-auto px-2 pb-2 lg:flex-1 lg:overflow-visible lg:px-3"
        >
          <ul className="flex gap-1 lg:flex-col">
            {NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={'end' in item}
                  className={({ isActive }) =>
                    cx(
                      'flex h-9 items-center justify-between gap-2 rounded-nav px-3 text-sm font-medium whitespace-nowrap no-underline transition-colors',
                      isActive
                        ? 'bg-accent-soft text-accent-ink shadow-[inset_2px_0_0_var(--accent)]'
                        : 'text-ink-2 hover:bg-fill hover:text-ink',
                    )
                  }
                >
                  {item.label}
                  {item.label === 'Messages' && <UnreadBadge />}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="hidden flex-col gap-3 p-4 shadow-[inset_0_1px_0_var(--hair)] lg:flex">
          <ThemeToggle />
          <div className="flex items-center justify-between text-sm">
            <a
              href="/"
              target="_blank"
              rel="noopener"
              className="text-ink-2 no-underline hover:text-ink"
            >
              View site ↗
            </a>
            <button
              type="button"
              onClick={() => void logout()}
              className="cursor-pointer text-ink-3 hover:text-ink"
            >
              Log out
            </button>
          </div>
        </div>
      </aside>

      <main id="admin-main" className="min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-[1100px]">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

function UnreadBadge() {
  const { data } = useMessages('inbox')
  const unread = data?.filter((m) => m.status === 'new').length ?? 0
  if (!unread) return null
  return (
    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-semibold text-accent-on">
      {unread}
      <span className="sr-only"> unread</span>
    </span>
  )
}
