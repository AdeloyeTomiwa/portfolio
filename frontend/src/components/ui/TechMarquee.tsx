import { cx } from '@/lib/cx'
import { isPrerendering } from '@/lib/site'

import { TechIcon } from './TechIcon'

export interface MarqueeItem {
  name: string
  /** Simple Icons slug; defaults to a lookup by name. */
  icon?: string | null
}

// The list is rendered 8 times and the track moves -12.5% (one copy) per 16s loop, so the
// seam is invisible. Same numbers as the reference.
const COPIES = 8

/** Scrolling strip of tech logos. Pauses on hover; static and wrapped with reduced motion. */
export function TechMarquee({ items, className }: { items: MarqueeItem[]; className?: string }) {
  return (
    <section
      aria-label="Tech stack"
      className={cx(
        'group overflow-hidden bg-canvas py-2.5 lg:py-[18px]',
        'shadow-[inset_0_1px_0_var(--hair),inset_0_-1px_0_var(--hair)]',
        className,
      )}
    >
      <div
        className={cx(
          'flex w-max animate-marquee group-hover:[animation-play-state:paused]',
          'motion-reduce:w-auto motion-reduce:animate-none motion-reduce:justify-center',
        )}
      >
        {/* Static HTML needs one copy; the app renders all 8 for the seamless loop on load. */}
        {Array.from({ length: isPrerendering() ? 1 : COPIES }, (_, copy) => (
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
                className="inline-flex items-center gap-[9px] text-[13px] font-medium whitespace-nowrap text-ink lg:text-sm"
              >
                <TechIcon name={item.icon ?? item.name} className="size-4" />
                {item.name}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  )
}
