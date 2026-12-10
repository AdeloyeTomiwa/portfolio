import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { cx } from '@/lib/cx'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost'
export type ButtonSize = 'sm' | 'md' | 'lg'

interface CommonProps {
  variant?: ButtonVariant
  size?: ButtonSize
  /** Stretch to the container width (hero grid, form submit). */
  fullWidth?: boolean
  /** Shows a spinner and blocks clicks (buttons only). */
  loading?: boolean
  /** Ghost only: trailing "›" like the reference's text links. Default true for ghost. */
  arrow?: boolean
  children: ReactNode
  className?: string
}

type ButtonAsButton = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof CommonProps> & { href?: undefined }

type ButtonAsLink = CommonProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof CommonProps> & { href: string }

export type ButtonProps = ButtonAsButton | ButtonAsLink

const base =
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-medium leading-none ' +
  'transition-[background-color,color,opacity] duration-150 [&_svg]:size-[15px] [&_svg]:shrink-0 ' +
  'cursor-pointer disabled:cursor-default aria-disabled:pointer-events-none'

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-accent-on hover:bg-accent-hover ' +
    'disabled:bg-fill disabled:text-ink-4 aria-disabled:bg-fill aria-disabled:text-ink-4',
  secondary:
    'bg-fill text-ink shadow-[inset_0_0_0_1px_var(--hair)] hover:bg-fill-hover ' +
    'disabled:text-ink-4 aria-disabled:text-ink-4',
  ghost:
    'p-0 text-sm text-accent-ink underline-offset-2 hover:underline ' +
    'disabled:text-ink-4 aria-disabled:text-ink-4',
}

// Squared corners to match the flat cards: nav CTA 32px, generic 40px, hero 44px (42px <=1000px).
const sizes: Record<ButtonSize, string> = {
  sm: 'h-8 rounded-nav px-3.5 text-[13.5px]',
  md: 'h-10 rounded-nav px-[18px] text-sm',
  lg: 'h-[42px] rounded-nav px-5 text-[14.5px] lg:h-11 lg:px-[22px] lg:text-[15px]',
}

function isInternal(href: string): boolean {
  return href.startsWith('/') && !href.startsWith('//') && !href.startsWith('/api/')
}

/**
 * Primary / secondary / ghost button. Renders a <button>, or a link when `href` is set:
 * internal paths use React Router, `#anchors`, `/api/...` and external URLs use <a>.
 */
export function Button(props: ButtonProps) {
  const {
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    loading = false,
    arrow,
    children,
    className,
    ...rest
  } = props
  const isGhost = variant === 'ghost'
  const classes = cx(
    base,
    variants[variant],
    !isGhost && sizes[size],
    fullWidth && 'w-full',
    className,
  )
  const showArrow = isGhost && (arrow ?? true)

  const content = (
    <>
      {loading && <Spinner />}
      {children}
      {showArrow && (
        <span aria-hidden="true" className="-mt-px text-base leading-none">
          ›
        </span>
      )}
    </>
  )

  if (rest.href !== undefined) {
    const { href, target, rel, ...anchorProps } = rest as ButtonAsLink
    if (isInternal(href) && !target) {
      return (
        <Link to={href} className={classes} {...anchorProps}>
          {content}
        </Link>
      )
    }
    const external = /^https?:\/\//.test(href)
    return (
      <a
        href={href}
        target={target}
        rel={rel ?? (external && target === '_blank' ? 'noopener noreferrer' : undefined)}
        className={classes}
        {...anchorProps}
      >
        {content}
      </a>
    )
  }

  const { type = 'button', disabled, ...buttonProps } = rest as ButtonAsButton
  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...buttonProps}
    >
      {content}
    </button>
  )
}

function Spinner() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="animate-spin [animation-duration:0.8s]"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
    >
      <circle cx="12" cy="12" r="9" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" strokeLinecap="round" />
    </svg>
  )
}
