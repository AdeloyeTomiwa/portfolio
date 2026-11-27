import { useEffect, useState } from 'react'

import { isPrerendering } from '@/lib/site'

import { useReducedMotion } from './useReducedMotion'

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3

/**
 * Animates 0 -> target once `start` becomes true (~1.2s, ease-out).
 * With reduced motion it returns the target immediately.
 */
export function useCountUp(target: number, start: boolean, durationMs = 1200): number {
  // Static HTML shows the real numbers (crawlers and no-JS visitors never see 0).
  const reduced = useReducedMotion() || isPrerendering()
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!start || reduced) return
    let frame = 0
    let t0: number | null = null
    const tick = (now: number) => {
      t0 ??= now
      const progress = Math.min((now - t0) / durationMs, 1)
      setValue(Math.round(easeOutCubic(progress) * target))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [start, reduced, target, durationMs])

  return reduced ? target : value
}
