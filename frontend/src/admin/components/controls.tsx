import { type ComponentProps, type KeyboardEvent, useId, useState } from 'react'

import { TechIcon } from '@/components/ui'
import { cx } from '@/lib/cx'
import { findTechIcon } from '@/lib/techIcons'

/** On/off switch (role="switch"), used for "visible on site". */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx(
        'relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:cursor-wait disabled:opacity-60',
        checked ? 'bg-accent' : 'bg-fill-hover',
      )}
    >
      <span
        aria-hidden="true"
        className={cx(
          'absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-card transition-transform',
          checked && 'translate-x-4',
        )}
      />
    </button>
  )
}

/** Labelled checkbox matching the field styles. */
export function Checkbox({
  label,
  hint,
  ...props
}: { label: string; hint?: string } & Omit<ComponentProps<'input'>, 'type'>) {
  const id = useId()
  return (
    <div className="mb-4 flex items-start gap-2.5">
      <input
        id={id}
        type="checkbox"
        className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[var(--accent)]"
        {...props}
      />
      <label htmlFor={id} className="cursor-pointer text-sm text-ink">
        {label}
        {hint && <span className="block text-[13px] text-ink-3">{hint}</span>}
      </label>
    </div>
  )
}

/**
 * Chip input for the project stack: Enter or comma adds, Backspace on an empty box removes the
 * last chip, × removes one. Known technologies show their Simple Icons logo.
 */
export function TagInput({
  label,
  value,
  onChange,
  error,
  placeholder = 'Type and press Enter',
}: {
  label: string
  value: string[]
  onChange: (tags: string[]) => void
  error?: string
  placeholder?: string
}) {
  const id = useId()
  const [draft, setDraft] = useState('')

  const add = (raw: string) => {
    const tag = raw.trim().replace(/,$/, '')
    if (!tag || tag.length > 60) return
    if (!value.some((t) => t.toLowerCase() === tag.toLowerCase())) onChange([...value, tag])
    setDraft('')
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      add(draft)
    } else if (e.key === 'Backspace' && !draft && value.length) {
      onChange(value.slice(0, -1))
    }
  }

  return (
    <div className="mb-4">
      <label htmlFor={id} className="mb-1.5 block text-[13px] text-ink-2">
        {label}
      </label>
      <div
        className={cx(
          'flex min-h-10 flex-wrap items-center gap-1.5 rounded-field bg-fill px-2 py-1.5 focus-within:bg-surface focus-within:shadow-[0_0_0_3px_var(--focus-ring)]',
          error && 'shadow-[0_0_0_1.5px_var(--danger)]',
        )}
      >
        <ul className="contents">
          {value.map((tag) => (
            <li
              key={tag}
              className="inline-flex h-7 items-center gap-1.5 rounded-full bg-surface pr-1 pl-2.5 text-[13px] font-medium shadow-card"
            >
              {findTechIcon(tag) && <TechIcon name={tag} className="size-3.5" />}
              {tag}
              <button
                type="button"
                onClick={() => onChange(value.filter((t) => t !== tag))}
                aria-label={`Remove ${tag}`}
                className="inline-flex size-5 cursor-pointer items-center justify-center rounded-full text-ink-3 hover:bg-fill hover:text-ink"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
        <input
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => add(draft)}
          placeholder={value.length ? '' : placeholder}
          className="min-w-[8ch] flex-1 bg-transparent px-1 text-base outline-none placeholder:text-ink-4 sm:text-[15px]"
        />
      </div>
      {error && <p className="mt-1.5 text-[13px] text-danger-ink">{error}</p>}
    </div>
  )
}
