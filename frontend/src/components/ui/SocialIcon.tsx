import { siGithub } from 'simple-icons'

import { cx } from '@/lib/cx'

export type SocialKind = 'github' | 'linkedin' | 'email'

/**
 * Icons for the socials row and footer. GitHub comes from Simple Icons; LinkedIn is no longer
 * in Simple Icons (brand request), so it is a plain "in" mark; email is a generic envelope.
 */
export function SocialIcon({ kind, className }: { kind: SocialKind; className?: string }) {
  const classes = cx('size-[18px] shrink-0', className)
  if (kind === 'github') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className={classes}>
        <path d={siGithub.path} />
      </svg>
    )
  }
  if (kind === 'linkedin') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className={classes}>
        <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm6.5 0h3.8v1.6h.06c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.77 2.6 4.77 6v5.45h-4v-4.83c0-1.15-.02-2.63-1.6-2.63-1.6 0-1.85 1.25-1.85 2.55v4.91h-4v-11Z" />
      </svg>
    )
  }
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={classes}
    >
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  )
}
