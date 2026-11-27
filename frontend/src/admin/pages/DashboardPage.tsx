import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { Skeleton } from '@/components/ui'

import { useAdminProfile, useMessages, useResourceList } from '../api'
import { PageHeader } from '../components/PageHeader'
import { formatDateTime } from '../format'

export function DashboardPage() {
  const inbox = useMessages('inbox')
  const profile = useAdminProfile()
  const projects = useResourceList('projects')

  const unread = inbox.data?.filter((m) => m.status === 'new') ?? []
  const visibleProjects = projects.data?.filter((p) => p.visible).length ?? 0

  return (
    <>
      <PageHeader title="Dashboard" description="What's happening on your portfolio." />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="New messages"
          value={inbox.data ? unread.length : undefined}
          error={inbox.isError}
          link={{ to: '/admin/messages', text: 'Open inbox' }}
        />
        <StatCard
          label="CV downloads"
          value={profile.data?.cv_downloads}
          error={profile.isError}
          note={profile.data && !profile.data.cv_url ? 'No CV uploaded yet' : undefined}
          link={{ to: '/admin/profile', text: 'Manage CV' }}
        />
        <StatCard
          label="Projects"
          value={projects.data?.length}
          error={projects.isError}
          note={projects.data ? `${visibleProjects} visible on the site` : undefined}
          link={{ to: '/admin/projects', text: 'Edit projects' }}
        />
      </div>

      <section aria-labelledby="recent-title" className="mt-8">
        <h2 id="recent-title" className="mb-3 text-base tracking-normal">
          Latest messages
        </h2>
        <div className="overflow-hidden rounded-card bg-surface shadow-card">
          {inbox.isPending ? (
            <div className="flex flex-col gap-3 p-4">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
          ) : (inbox.data ?? []).length === 0 ? (
            <p className="p-5 text-sm text-ink-3">
              No messages yet. They appear here when someone uses the contact form.
            </p>
          ) : (
            <ul>
              {(inbox.data ?? []).slice(0, 5).map((m) => (
                <li key={m.id} className="shadow-[inset_0_-1px_0_var(--hair)] last:shadow-none">
                  <Link
                    to={`/admin/messages?id=${m.id}`}
                    className="flex items-center gap-3 px-4 py-3 text-ink no-underline hover:bg-fill/60"
                  >
                    <span
                      aria-hidden="true"
                      className={`size-2 shrink-0 rounded-full ${m.status === 'new' ? 'bg-accent' : 'bg-transparent'}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block truncate text-sm ${m.status === 'new' ? 'font-semibold' : ''}`}
                      >
                        {m.name} · {m.topic ?? 'No topic'}
                        {m.status === 'new' && <span className="sr-only"> (unread)</span>}
                      </span>
                      <span className="block truncate text-[13px] text-ink-3">{m.message}</span>
                    </span>
                    <span className="shrink-0 text-xs text-ink-3">
                      {formatDateTime(m.created_at)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  )
}

function StatCard({
  label,
  value,
  error,
  note,
  link,
}: {
  label: string
  value: number | undefined
  error: boolean
  note?: ReactNode
  link: { to: string; text: string }
}) {
  return (
    <div className="flex flex-col rounded-card bg-surface p-5 shadow-card">
      <p className="text-[13px] text-ink-3">{label}</p>
      <p className="mt-1 text-[32px] leading-none font-semibold tracking-[-0.02em] tabular-nums">
        {error ? (
          '—'
        ) : value === undefined ? (
          <Skeleton shape="text" className="w-12 text-[32px]" />
        ) : (
          value
        )}
      </p>
      {note && <p className="mt-2 text-[13px] text-ink-3">{note}</p>}
      <Link
        to={link.to}
        className="mt-auto pt-3 text-sm font-medium text-accent-ink no-underline hover:underline"
      >
        {link.text} ›
      </Link>
    </div>
  )
}
