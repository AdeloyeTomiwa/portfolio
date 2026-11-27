import type { ReactNode } from 'react'
import { Helmet } from 'react-helmet-async'

/** Admin page title row: h1, optional description, optional action button. Sets the tab title. */
export function PageHeader({
  title,
  description,
  action,
}: {
  title: string
  description?: ReactNode
  action?: ReactNode
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <Helmet>
        <title>{`${title} · Admin`}</title>
      </Helmet>
      <div className="min-w-0">
        <h1 className="text-[26px] tracking-[-0.02em]">{title}</h1>
        {description && <p className="mt-1 max-w-[70ch] text-sm text-ink-3">{description}</p>}
      </div>
      {action}
    </header>
  )
}
