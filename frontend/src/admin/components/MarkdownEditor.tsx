import { useDeferredValue, useId, useState } from 'react'

import { Markdown } from '@/components/projects/Markdown'
import { cx } from '@/lib/cx'

/**
 * Markdown textarea with a live preview rendered by the same component as the public case-study
 * page. Side by side on wide screens; Write / Preview tabs on narrow ones.
 */
export function MarkdownEditor({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (next: string) => void
}) {
  const id = useId()
  const [tab, setTab] = useState<'write' | 'preview'>('write')
  const preview = useDeferredValue(value) // keeps typing smooth on long case studies

  return (
    <div className="mb-4">
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-[13px] text-ink-2">
          {label}
        </label>
        <div
          role="tablist"
          aria-label="Editor view"
          className="inline-flex rounded-full bg-fill p-0.5 lg:hidden"
        >
          {(['write', 'preview'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cx(
                'h-7 cursor-pointer rounded-full px-3 text-[13px] font-medium capitalize',
                tab === t ? 'bg-surface text-ink shadow-card' : 'text-ink-3',
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <textarea
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck
          className={cx(
            'min-h-[360px] w-full resize-y rounded-xl border-0 bg-fill px-[13px] py-[9px] font-mono text-[13px] leading-relaxed text-ink outline-none focus:bg-surface focus:shadow-[0_0_0_3px_var(--focus-ring)]',
            tab === 'preview' && 'max-lg:hidden',
          )}
          placeholder={'## Problem\n\n## My role\n\n## Stack\n\n## What I built\n\n## Results'}
        />
        <div
          aria-label="Preview"
          className={cx(
            'min-h-[360px] overflow-y-auto rounded-xl px-4 py-3 shadow-[inset_0_0_0_1px_var(--hair)] lg:max-h-[60vh]',
            tab === 'write' && 'max-lg:hidden',
          )}
        >
          {preview.trim() ? (
            <Markdown>{preview}</Markdown>
          ) : (
            <p className="text-sm text-ink-4">Nothing to preview yet.</p>
          )}
        </div>
      </div>
      <p className="mt-1.5 text-[13px] text-ink-3">
        Markdown: ## headings, **bold**, - lists, ```python code blocks```. Raw HTML is not shown.
      </p>
    </div>
  )
}
