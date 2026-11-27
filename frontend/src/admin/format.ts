import { formatDateRange } from '@/lib/dates'

const DATE_TIME = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** "27 Nov 2026, 09:14" in the viewer's time zone. */
export const formatDateTime = (iso: string): string => DATE_TIME.format(new Date(iso))

export { formatDateRange }
