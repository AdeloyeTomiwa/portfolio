import { LazyMotion, m } from 'framer-motion'
import type { ReactNode } from 'react'

import { useReducedMotion } from '@/hooks/useReducedMotion'
import { isPrerendering } from '@/lib/site'

const loadFeatures = () => import('@/lib/motionFeatures').then((mod) => mod.default)

interface RevealProps {
  /** Seconds to wait, for a light stagger in lists (keep it small). */
  delay?: number
  as?: 'div' | 'li'
  className?: string
  children: ReactNode
}

/**
 * Fade-up on first scroll into view (STYLE.md §10: from +14px and opacity 0 over .5s).
 * Renders a plain element when the visitor prefers reduced motion.
 * LazyMotion + `m`: the DOM animation features load in their own chunk after first paint.
 */
export function Reveal({ delay = 0, as = 'div', className, children }: RevealProps) {
  const reduced = useReducedMotion()
  // Static HTML from the pre-renderer must be fully visible (no JS-driven fade-in).
  if (reduced || isPrerendering()) {
    const Tag = as
    return <Tag className={className}>{children}</Tag>
  }

  const Motion = as === 'li' ? m.li : m.div
  return (
    <LazyMotion features={loadFeatures} strict>
      <Motion
        className={className}
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.5, ease: 'easeOut', delay }}
      >
        {children}
      </Motion>
    </LazyMotion>
  )
}
