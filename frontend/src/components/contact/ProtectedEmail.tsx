import { useRef } from 'react'

import { useInViewOnce } from '@/hooks/useInView'
import { cx } from '@/lib/cx'
import { isPrerendering } from '@/lib/site'

interface ProtectedEmailProps {
  /** Address from the API. It is never written into the HTML until a visitor scrolls to it. */
  email: string
  className?: string
}

/**
 * Bot-resistant email link. The address only enters the DOM once the element has actually
 * been scrolled into view, and it is assembled from its parts in JS, so HTML scrapers and
 * prerenderers that do not scroll never see it.
 */
export function ProtectedEmail({ email, className }: ProtectedEmailProps) {
  const ref = useRef<HTMLSpanElement>(null)
  // Never written into pre-rendered HTML, even though the pre-renderer renders the page.
  // The pre-rendered page data carries an empty email: show nothing until the real one loads.
  const seen = useInViewOnce(ref, 0.5) && !isPrerendering() && email.includes('@')
  const [user = '', domain = ''] = email.split('@')

  return (
    <span ref={ref} className={cx('inline-block min-w-[12ch]', className)}>
      {seen ? (
        <a
          href={['mailto', ':', user, '@', domain].join('')}
          className="font-medium text-accent-ink underline-offset-2 hover:underline"
        >
          {user}
          {'@'}
          {domain}
        </a>
      ) : (
        <span className="text-ink-4">…</span>
      )}
    </span>
  )
}
