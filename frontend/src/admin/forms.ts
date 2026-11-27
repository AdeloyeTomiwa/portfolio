/** Shared helpers for admin forms: Zod pieces matching backend rules, date and error mapping. */
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { z } from 'zod'

import { ApiError } from '@/api'
import { formatDateRange } from '@/lib/dates'

/** Absolute http(s) URL or site path like /api/v1/media/x.png (backend UrlStr). Empty allowed. */
export const optionalUrl = z
  .string()
  .trim()
  .max(500, 'Keep URLs under 500 characters.')
  .refine(
    (v) =>
      v === '' ||
      (v.startsWith('/') && !v.startsWith('//')) ||
      /^https?:\/\/[^\s]+\.[^\s]+/.test(v),
    'Use a full https:// URL.',
  )

/** <input type="month"> value ("2024-09") or empty. */
export const monthField = z.string().regex(/^(\d{4}-\d{2})?$/, 'Pick a month.')

/** "2024-09-01" -> "2024-09" for <input type="month">. */
export const toMonth = (iso: string | null | undefined): string => (iso ? iso.slice(0, 7) : '')

/** "2024-09" -> "2024-09-01"; "" -> null. */
export const fromMonth = (month: string): string | null => (month ? `${month}-01` : null)

/** One item per non-empty line (bullets, metrics). */
export const lines = (text: string): string[] =>
  text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

/** Date range for admin tables; "—" when there are no dates. */
export function formatDateRangeSafe(start: string | null, end: string | null): string {
  return formatDateRange(start, end) || '—'
}

/** Puts FastAPI 422 field errors on the matching form fields. Returns a message for a toast. */
export function applyServerErrors<T extends FieldValues>(
  err: unknown,
  setError: UseFormSetError<T>,
  fields: readonly string[],
): string {
  if (err instanceof ApiError) {
    let mapped = false
    for (const fe of err.fieldErrors) {
      if (fields.includes(fe.field)) {
        setError(fe.field as Path<T>, { type: 'server', message: fe.message })
        mapped = true
      }
    }
    if (err.status === 409) return err.detail ?? 'That already exists (duplicate value).'
    if (mapped) return 'Please fix the highlighted fields.'
    if (err.detail) return err.detail
  }
  return 'Could not save. Please try again.'
}

/** "Healthcare & Co" -> "healthcare-and-co" */
export const slugify = (title: string): string =>
  title
    .toLowerCase()
    .replace(/&/g, ' and ')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
