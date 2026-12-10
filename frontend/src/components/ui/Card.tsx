import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { cx } from '@/lib/cx'
import { responsiveImage } from '@/lib/images'

const cardBase =
  'flex min-w-0 flex-col overflow-hidden rounded-card bg-surface text-ink shadow-card no-underline'
const cardInteractive =
  'transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-card-hover'

interface CardProps {
  /** Makes the whole card a link with the hover lift. Internal paths use React Router. */
  href?: string
  /** Hover lift without making the card a link (for cards holding several links). */
  interactive?: boolean
  /** Element for a non-link card, e.g. `article` in a list of projects. */
  as?: 'div' | 'article' | 'li'
  /** Accessible name for a linked card (defaults to its text content). */
  label?: string
  className?: string
  children: ReactNode
}

/** Flat surface with a hairline ring (purple glow on hover). Compose with CardMedia, CardBody… */
export function Card({
  href,
  interactive = false,
  as: Tag = 'div',
  label,
  className,
  children,
}: CardProps) {
  if (!href) {
    return (
      <Tag className={cx(cardBase, interactive && cardInteractive, 'relative', className)}>
        {children}
      </Tag>
    )
  }

  const classes = cx(cardBase, cardInteractive, className)
  if (href.startsWith('/') && !href.startsWith('//')) {
    return (
      <Link to={href} aria-label={label} className={classes}>
        {children}
      </Link>
    )
  }
  return (
    <a href={href} aria-label={label} className={classes} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}

interface CardMediaProps {
  src?: string | null
  alt?: string
  /** Intrinsic size hints so the browser reserves space (no layout shift). */
  width?: number
  height?: number
  className?: string
}

/** 16:9 image (16:8 on phones). Without `src` it shows the placeholder gradient. */
export function CardMedia({ src, alt = '', width = 640, height = 360, className }: CardMediaProps) {
  return (
    <div
      className={cx(
        'relative flex aspect-[16/8] items-center justify-center overflow-hidden sm:aspect-video',
        'bg-[image:var(--media-placeholder)]',
        className,
      )}
    >
      {src && (
        <img
          {...responsiveImage(src, [400, 800])}
          sizes="(min-width: 601px) 380px, 100vw"
          alt={alt}
          width={width}
          height={height}
          loading="lazy"
          decoding="async"
          className="size-full object-cover"
        />
      )}
    </div>
  )
}

export function CardBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('flex flex-1 flex-col gap-2 p-5 sm:p-6', className)}>{children}</div>
}

export function CardTitle({
  as: Tag = 'h3',
  children,
}: {
  as?: 'h2' | 'h3' | 'h4'
  children: ReactNode
}) {
  return (
    <Tag className="text-[15.5px] leading-[1.3] font-medium tracking-[-0.01em] sm:text-base">
      {children}
    </Tag>
  )
}

/** Muted description, clamped to 3 lines. */
export function CardText({ children }: { children: ReactNode }) {
  return (
    <p className="line-clamp-3 text-[13.5px] leading-relaxed text-ink-3 sm:text-sm">{children}</p>
  )
}

export function CardMeta({ children }: { children: ReactNode }) {
  return <p className="truncate text-xs text-ink-3 sm:text-[12.5px]">{children}</p>
}

export function CardTags({ children }: { children: ReactNode }) {
  return <ul className="mt-0.5 flex flex-wrap gap-x-3 gap-y-1.5">{children}</ul>
}

/** Pinned to the bottom: meta on the left, action on the right. */
export function CardFooter({ children }: { children: ReactNode }) {
  return (
    <div className="mt-auto flex items-center justify-between gap-2.5 pt-2.5 sm:pt-3">
      {children}
    </div>
  )
}

/**
 * "Open ›" styled like a text link. Inside a linked Card it is decorative text (a link
 * inside a link is invalid HTML); the whole card is the click target.
 */
export function CardAction({ children }: { children: ReactNode }) {
  return (
    <span className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-accent-ink">
      {children}
      <span aria-hidden="true" className="-mt-px text-base leading-none">
        ›
      </span>
    </span>
  )
}
