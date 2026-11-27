import { type ChangeEvent, type ComponentProps, useState } from 'react'

import { cx } from '@/lib/cx'

import { describedBy, fieldControlClass, useFieldIds } from '@/lib/field'

import { type FieldProps, FieldShell } from './Field'

type TextareaProps = FieldProps &
  Omit<ComponentProps<'textarea'>, keyof FieldProps> & {
    /** Show "n / maxLength" on the label row (needs maxLength). */
    showCount?: boolean
  }

/** Labelled textarea that grows with its content, with an optional live character counter. */
export function Textarea({
  label,
  hint,
  error,
  aside,
  className,
  id,
  showCount = false,
  maxLength,
  onChange,
  defaultValue,
  value,
  ...props
}: TextareaProps) {
  const ids = useFieldIds(id)
  const counterId = `${ids.controlId}-count`
  const [uncontrolledLength, setLength] = useState(() => String(defaultValue ?? '').length)
  const length = value !== undefined ? String(value).length : uncontrolledLength

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setLength(event.target.value.length)
    onChange?.(event)
  }

  const counter =
    showCount && maxLength ? (
      <span id={counterId} className={cx(length >= maxLength && 'text-danger-ink')}>
        {length.toLocaleString()} / {maxLength.toLocaleString()}
      </span>
    ) : undefined

  return (
    <FieldShell
      label={label}
      hint={hint}
      error={error}
      aside={counter ?? aside}
      className={className}
      ids={ids}
    >
      <textarea
        id={ids.controlId}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(
          ids,
          Boolean(hint),
          Boolean(error),
          counter ? counterId : undefined,
        )}
        className={cx(
          fieldControlClass,
          'min-h-[120px] resize-none rounded-xl [field-sizing:content]',
        )}
        onChange={handleChange}
        defaultValue={defaultValue}
        value={value}
        {...props}
      />
    </FieldShell>
  )
}
