import type { ElementType, ReactNode } from 'react'

import { cx } from '@/lib/cx'

interface ContainerProps {
  /** `page`: 1100px content width. `hero`: 1040px with wider side gutters. */
  size?: 'page' | 'hero'
  as?: ElementType
  className?: string
  children: ReactNode
}

/** Horizontal page container: min(1100px, 100% - 40px), 16px gutters on phones. */
export function Container({ size = 'page', as: Tag = 'div', className, children }: ContainerProps) {
  return (
    <Tag className={cx(size === 'hero' ? 'container-hero' : 'container-page', className)}>
      {children}
    </Tag>
  )
}
