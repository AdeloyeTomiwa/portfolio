const MONTH_YEAR = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' }) // "Sep 2024"

/** "2024-09-01" -> "Sep 2024". Parsed as a calendar date, so time zones cannot shift it. */
export function formatMonthYear(iso: string): string {
  const [y, m] = iso.split('-').map(Number)
  return MONTH_YEAR.format(new Date(y ?? 1970, (m ?? 1) - 1, 1))
}

/** "Sep 2024 – Jul 2025", "Aug 2025 – Present", or "" when there is no start date. */
export function formatDateRange(start: string | null, end: string | null): string {
  if (!start) return end ? formatMonthYear(end) : ''
  const from = formatMonthYear(start)
  if (!end) return `${from} – Present`
  const to = formatMonthYear(end)
  return from === to ? from : `${from} – ${to}`
}
