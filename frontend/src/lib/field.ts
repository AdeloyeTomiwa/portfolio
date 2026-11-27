import { useId } from 'react'

/** Shared classes for Input, Textarea and Select (reference .hf-input). */
export const fieldControlClass =
  'block w-full min-h-10 appearance-none rounded-field border-0 bg-fill px-[13px] py-[9px] ' +
  'text-base leading-[1.4] text-ink caret-accent outline-none sm:text-[15px] ' +
  'transition-[background-color,box-shadow] duration-150 placeholder:text-ink-4 ' +
  'focus:bg-surface focus:shadow-[0_0_0_3px_var(--focus-ring)] focus-visible:outline-none ' +
  'aria-invalid:shadow-[0_0_0_1.5px_var(--danger)] disabled:cursor-not-allowed disabled:opacity-60'

export function useFieldIds(id?: string) {
  const auto = useId()
  const base = id ?? auto
  return { controlId: base, hintId: `${base}-hint`, errorId: `${base}-error` }
}

export function describedBy(
  ids: { hintId: string; errorId: string },
  hasHint: boolean,
  hasError: boolean,
  extra?: string,
): string | undefined {
  const parts = [hasError && ids.errorId, hasHint && ids.hintId, extra].filter(Boolean)
  return parts.length ? parts.join(' ') : undefined
}
