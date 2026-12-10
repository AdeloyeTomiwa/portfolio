import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

import { Badge, Button, ErrorNotice, Skeleton } from '@/components/ui'
import { cx } from '@/lib/cx'

import { type ContactMessage, type MessageStatus, useMessages, useSetMessageStatus } from '../api'
import { PageHeader } from '../components/PageHeader'
import { useToast } from '../components/toastContext'
import { formatDateTime } from '../format'

/** Inbox (PRD FR-10): list, open, mark read/unread, archive, reply by email. */
export function MessagesPage() {
  const [params, setParams] = useSearchParams()
  const filter = params.get('view') === 'archived' ? 'archived' : 'inbox'
  const selectedId = Number(params.get('id')) || null
  const { data, isPending, isError, refetch, isRefetching } = useMessages(filter)
  const setStatus = useSetMessageStatus()
  const toast = useToast()

  const messages = useMemo(() => data ?? [], [data])
  const selected = messages.find((m) => m.id === selectedId) ?? null
  const unread = messages.filter((m) => m.status === 'new').length

  const select = (id: number | null, view = filter) => {
    const next = new URLSearchParams()
    if (view === 'archived') next.set('view', 'archived')
    if (id) next.set('id', String(id))
    setParams(next)
  }

  // Opening an unread message marks it read.
  const selectedNew = selected?.status === 'new' ? selected.id : null
  useEffect(() => {
    if (selectedNew) setStatus.mutate({ id: selectedNew, status: 'read' })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per opened message
  }, [selectedNew])

  const change = (m: ContactMessage, status: MessageStatus, text: string) =>
    setStatus.mutate(
      { id: m.id, status },
      {
        onSuccess: () => {
          toast('success', text)
          // Archiving, or restoring from the archive, moves the message out of this folder.
          if (status === 'archived' || filter === 'archived') select(null)
        },
        onError: () => toast('error', 'Could not update the message.'),
      },
    )

  return (
    <>
      <PageHeader
        title="Messages"
        description="From the contact form. Messages are deleted automatically after 12 months."
      />

      <div
        role="tablist"
        aria-label="Folder"
        className="mb-4 inline-flex rounded-full bg-fill p-0.5"
      >
        {(['inbox', 'archived'] as const).map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={filter === f}
            onClick={() => select(null, f)}
            className={cx(
              'h-8 cursor-pointer rounded-full px-4 text-sm font-medium capitalize',
              filter === f ? 'bg-surface text-ink shadow-card' : 'text-ink-3 hover:text-ink',
            )}
          >
            {f}
            {f === 'inbox' && filter === 'inbox' && unread > 0 && (
              <span className="ml-1.5 rounded-full bg-accent px-1.5 text-[11px] text-accent-on">
                {unread}
              </span>
            )}
          </button>
        ))}
      </div>

      {isPending ? (
        <Skeleton className="h-80 rounded-card" />
      ) : isError ? (
        <ErrorNotice what="messages" onRetry={() => void refetch()} retrying={isRefetching} />
      ) : messages.length === 0 ? (
        <p className="rounded-card bg-surface p-8 text-center text-ink-3 shadow-card">
          {filter === 'archived' ? 'Nothing archived.' : 'No messages yet.'}
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
          <ul
            aria-label="Messages"
            className={cx(
              'overflow-hidden rounded-card bg-surface shadow-card',
              selected && 'max-lg:hidden',
            )}
          >
            {messages.map((m) => (
              <li key={m.id} className="shadow-[inset_0_-1px_0_var(--hair)] last:shadow-none">
                <button
                  type="button"
                  onClick={() => select(m.id)}
                  aria-current={m.id === selectedId || undefined}
                  className={cx(
                    'flex w-full cursor-pointer items-start gap-2.5 px-4 py-3 text-left hover:bg-fill/60',
                    m.id === selectedId && 'bg-accent-soft',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cx(
                      'mt-1.5 size-2 shrink-0 rounded-full',
                      m.status === 'new' ? 'bg-accent' : 'bg-transparent',
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span
                        className={cx('truncate text-sm', m.status === 'new' && 'font-semibold')}
                      >
                        {m.name}
                      </span>
                      <span className="shrink-0 text-xs text-ink-3">
                        {formatDateTime(m.created_at)}
                      </span>
                    </span>
                    <span className="block truncate text-[13px] text-ink-2">
                      {m.topic ?? 'No topic'}
                    </span>
                    <span className="block truncate text-[13px] text-ink-3">{m.message}</span>
                    {m.status === 'new' && <span className="sr-only">Unread</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {selected ? (
            <MessageView
              message={selected}
              busy={setStatus.isPending}
              onBack={() => select(null)}
              onMarkUnread={() => change(selected, 'new', 'Marked as unread.')}
              onArchive={() => change(selected, 'archived', 'Archived.')}
              onRestore={() => change(selected, 'read', 'Moved back to the inbox.')}
            />
          ) : (
            <p className="hidden items-center justify-center rounded-card bg-surface p-8 text-sm text-ink-3 shadow-card lg:flex">
              Select a message to read it.
            </p>
          )}
        </div>
      )}
    </>
  )
}

function MessageView({
  message: m,
  busy,
  onBack,
  onMarkUnread,
  onArchive,
  onRestore,
}: {
  message: ContactMessage
  busy: boolean
  onBack: () => void
  onMarkUnread: () => void
  onArchive: () => void
  onRestore: () => void
}) {
  const subject = `Re: ${m.topic ?? 'Your message'} (via my portfolio)`
  const mailto = `mailto:${m.email}?subject=${encodeURIComponent(subject)}`

  return (
    <article aria-labelledby="message-title" className="rounded-card bg-surface p-5 shadow-card">
      <button
        type="button"
        onClick={onBack}
        className="mb-3 cursor-pointer text-sm font-medium text-accent-ink lg:hidden"
      >
        ‹ All messages
      </button>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="message-title" className="text-lg tracking-normal">
            {m.name}
          </h2>
          <p className="text-sm text-ink-2">
            <a href={`mailto:${m.email}`} className="text-accent-ink">
              {m.email}
            </a>
            {m.company && <> · {m.company}</>}
          </p>
          <p className="mt-1 text-[13px] text-ink-3">{formatDateTime(m.created_at)}</p>
        </div>
        <Badge tone={m.status === 'archived' ? 'neutral' : 'accent'}>{m.topic ?? 'No topic'}</Badge>
      </header>
      <p className="mt-5 text-[15px] leading-relaxed whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">
        {m.message}
      </p>
      <div className="mt-6 flex flex-wrap gap-2.5 border-t border-hair pt-4">
        <Button href={mailto}>Reply</Button>
        {m.status === 'archived' ? (
          <Button variant="secondary" onClick={onRestore} disabled={busy}>
            Move to inbox
          </Button>
        ) : (
          <>
            <Button
              variant="secondary"
              onClick={onMarkUnread}
              disabled={busy || m.status === 'new'}
            >
              Mark unread
            </Button>
            <Button variant="secondary" onClick={onArchive} disabled={busy}>
              Archive
            </Button>
          </>
        )}
      </div>
    </article>
  )
}
