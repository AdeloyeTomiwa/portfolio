import { useEffect, useState } from 'react'

/** True once the page has scrolled more than `offset` px. Uses a passive, rAF-throttled listener. */
export function useScrolled(offset = 4): boolean {
  const [scrolled, setScrolled] = useState(() => window.scrollY > offset)

  useEffect(() => {
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setScrolled(window.scrollY > offset))
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
    }
  }, [offset])

  return scrolled
}
