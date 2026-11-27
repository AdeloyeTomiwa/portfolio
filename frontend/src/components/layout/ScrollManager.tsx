import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Client-side navigation does not scroll by itself:
 * - new page without a hash: scroll to the top
 * - URL with #id (e.g. "Back to projects" -> /#projects): scroll to that section once it renders
 */
export function ScrollManager() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
      return
    }
    const id = decodeURIComponent(hash.slice(1))
    let frame = 0
    let tries = 0
    const attempt = () => {
      const el = document.getElementById(id)
      if (el) {
        el.scrollIntoView({ block: 'start' })
        return
      }
      if (tries++ < 60) frame = requestAnimationFrame(attempt) // wait up to ~1s for the section
    }
    attempt()
    return () => cancelAnimationFrame(frame)
  }, [pathname, hash])

  return null
}
