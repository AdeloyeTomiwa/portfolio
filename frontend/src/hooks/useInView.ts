import { type RefObject, useEffect, useState } from 'react'

/** True once the element has been at least `threshold` visible. Stays true (fires once). */
export function useInViewOnce(ref: RefObject<Element | null>, threshold = 0.4): boolean {
  // Without IntersectionObserver (very old browsers), treat everything as visible.
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setSeen(true)
          io.disconnect()
        }
      },
      { threshold },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [ref, seen, threshold])

  return seen
}
