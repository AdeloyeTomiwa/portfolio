import type { ComponentProps } from 'react'

import { cx } from '@/lib/cx'

import { describedBy, fieldControlClass, useFieldIds } from '@/lib/field'

import { type FieldProps, FieldShell } from './Field'

export interface SelectOption {
  value: string
  label: string
}

type SelectProps = FieldProps &
  Omit<ComponentProps<'select'>, keyof FieldProps> & {
    options: SelectOption[]
    /** Disabled first option shown until a choice is made. */
    placeholder?: string
  }

/** Native select (best keyboard and mobile support) styled like the inputs. */
export function Select({
  label,
  hint,
  error,
  aside,
  className,
  id,
  options,
  placeholder,
  ...props
}: SelectProps) {
  const ids = useFieldIds(id)
  return (
    <FieldShell
      label={label}
      hint={hint}
      error={error}
      aside={aside}
      className={className}
      ids={ids}
    >
      <div className="relative">
        <select
          id={ids.controlId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(ids, Boolean(hint), Boolean(error))}
          className={cx(fieldControlClass, 'cursor-pointer pr-10')}
          defaultValue={props.value === undefined && placeholder ? '' : undefined}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-ink-3"
        >
          <path d="m5 7.5 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </FieldShell>
  )
}
