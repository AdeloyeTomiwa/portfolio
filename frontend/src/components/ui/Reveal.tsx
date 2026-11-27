import { type ReactNode, useEffect, useRef } from 'react'

import { cx } from '@/lib/cx'
import { isPrerendering } from '@/lib/site'

interface RevealProps {
  /** Seconds to wait, for a light stagger in lists (keep it small). */
  delay?: number
  as?: 'div' | 'li'
  className?: string
  children: ReactNode
}

/**
 * Fade-up on first scroll into view (STYLE.md §10: from +14px and opacity 0 over .5s).
 *
 * Renders a plain element, so pre-rendered HTML is always fully visible and hydration matches.
 * After mount, only elements still below the fold are hidden and then revealed by an
 * IntersectionObserver; anything already on screen is left alone (no flash). Pure CSS
 * transitions: no animation library on the critical path.
 */
export function Reveal({ delay = 0, as: Tag = 'div', className, children }: RevealProps) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || isPrerendering() || typeof IntersectionObserver === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // The observer's first callback tells us whether the element starts on screen, without
    // forcing a layout. On screen: leave it. Below the fold: hide it until it scrolls in.
    let first = true
    const io = new IntersectionObserver(
      ([entry]) => {
        const visible = entry?.isIntersecting ?? false
        if (first) {
          first = false
          if (visible) return io.disconnect()
          el.classList.add('reveal-pending')
          return
        }
        if (!visible) return
        el.style.transitionDelay = `${delay}s`
        el.classList.remove('reveal-pending')
        io.disconnect()
      },
      { threshold: 0 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [delay])

  return (
    <Tag ref={ref as never} className={cx('reveal', className)}>
      {children}
    </Tag>
  )
}
