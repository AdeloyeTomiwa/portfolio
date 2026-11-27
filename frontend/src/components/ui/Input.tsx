import type { ComponentProps } from 'react'

import { cx } from '@/lib/cx'

import { describedBy, fieldControlClass, useFieldIds } from '@/lib/field'

import { type FieldProps, FieldShell } from './Field'

type InputProps = FieldProps & Omit<ComponentProps<'input'>, keyof FieldProps>

/** Labelled text input. Works with React Hook Form's `register` (ref is forwarded). */
export function Input({ label, hint, error, aside, className, id, ...props }: InputProps) {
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
      <input
        id={ids.controlId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(ids, Boolean(hint), Boolean(error))}
        className={cx(fieldControlClass)}
        {...props}
      />
    </FieldShell>
  )
}
