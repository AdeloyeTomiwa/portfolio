import { useEffect, useState } from 'react'

import { cx } from '@/lib/cx'
import { isPrerendering } from '@/lib/site'

import { TechIcon } from './TechIcon'

export interface MarqueeItem {
  name: string
  /** Simple Icons slug; defaults to a lookup by name. */
  icon?: string | null
}

// The list is rendered 4 times and the track moves -25% (one copy) per 16s loop, so the
// seam is invisible. Same numbers as the reference.
const COPIES = 4 // enough to stay seamless on screens up to ~3 copies wide

/** Scrolling strip of tech logos. Pauses on hover; static and wrapped with reduced motion. */
export function TechMarquee({ items, className }: { items: MarqueeItem[]; className?: string }) {
  // Static HTML (and hydration) has one copy; the 7 loop copies are added when the browser
  // is idle, so they do not add to the main-thread work of the first load.
  const [copies, setCopies] = useState(1)
  useEffect(() => {
    if (isPrerendering()) return
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 300))
    const cancel = window.cancelIdleCallback ?? window.clearTimeout
    const handle = idle(() => setCopies(COPIES))
    return () => cancel(handle)
  }, [])
  return (
    <section
      aria-label="Tech stack"
      className={cx(
        'group overflow-hidden py-3 lg:py-[18px]',
        '[mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]',
        'shadow-[inset_0_1px_0_var(--hair),inset_0_-1px_0_var(--hair)]',
        className,
      )}
    >
      <div
        className={cx(
          // Animates only once the loop copies exist (after idle); its own GPU layer, no repaints.
          'flex w-max will-change-transform group-hover:[animation-play-state:paused]',
          copies === COPIES && 'animate-marquee',
          'motion-reduce:w-auto motion-reduce:animate-none motion-reduce:justify-center',
        )}
      >
        {Array.from({ length: copies }, (_, copy) => (
          <ul
            key={copy}
            aria-hidden={copy > 0 || undefined}
            className={cx(
              'flex gap-7 pr-7 lg:gap-10 lg:pr-10',
              copy > 0 && 'motion-reduce:hidden',
              copy === 0 &&
                'motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-3 motion-reduce:px-4',
            )}
          >
            {items.map((item) => (
              <li
                key={item.name}
                className="inline-flex items-center gap-[9px] text-xs font-medium tracking-[0.1em] whitespace-nowrap text-ink-2 uppercase"
              >
                <TechIcon name={item.icon ?? item.name} className="size-4 text-accent-ink" />
                {item.name}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  )
}
