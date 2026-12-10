import { type ReactNode, useId } from 'react'

import { cx } from '@/lib/cx'

import { Container } from './Container'

interface SectionProps {
  /** Anchor for the nav (e.g. "projects"); scroll offset clears the sticky header. */
  id?: string
  /** Small accent line above the title. */
  eyebrow?: ReactNode
  title?: ReactNode
  description?: ReactNode
  /** `canvas` = transparent (3D background shows); `soft` = a translucent band (admin, styleguide). */
  tone?: 'canvas' | 'soft'
  align?: 'center' | 'start'
  /** Content under the grid, e.g. an "All projects ›" link. */
  footer?: ReactNode
  /** Skip rendering work until near the viewport (for sections below the first screen). */
  offscreen?: boolean
  className?: string
  children?: ReactNode
}

/** Full-width band with 72px vertical padding (64px at <=1000px) and an optional heading. */
export function Section({
  id,
  eyebrow,
  title,
  description,
  tone = 'canvas',
  align = 'start',
  footer,
  offscreen = false,
  className,
  children,
}: SectionProps) {
  const generatedId = useId()
  // Stable for anchored sections (useId differs between pre-render and hydration).
  const titleId = id ? `${id}-title` : generatedId
  const centered = align === 'center'

  return (
    <section
      id={id}
      aria-labelledby={title ? titleId : undefined}
      className={cx(
        'py-16 lg:py-[72px]',
        tone === 'soft' && 'bg-soft',
        offscreen && 'render-offscreen',
        className,
      )}
    >
      <Container>
        {(title || eyebrow || description) && (
          <header
            className={cx(
              'mb-3.5 max-w-section-head sm:mb-[22px]',
              centered && 'mx-auto text-center',
            )}
          >
            {eyebrow && (
              <span className="mb-2.5 block text-xs font-medium tracking-[0.14em] text-accent-ink uppercase">
                {eyebrow}
              </span>
            )}
            {title && (
              <h2 id={titleId} className="text-2xl font-medium tracking-[-0.02em] sm:text-[28px]">
                {title}
              </h2>
            )}
            {description && <p className="mt-2.5 text-base text-ink-3">{description}</p>}
          </header>
        )}
        {children}
        {footer && (
          <div className={cx('mt-[22px] lg:mt-6', centered && 'text-center')}>{footer}</div>
        )}
      </Container>
    </section>
  )
}
