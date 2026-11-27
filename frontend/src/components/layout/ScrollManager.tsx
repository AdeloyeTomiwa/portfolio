import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

/**
 * Scroll an element to the top (respecting its scroll-margin), then keep correcting until it
 * stays there. Sections below the fold use `content-visibility: auto`, so their real heights
 * are only known once rendered; a single scroll can land short or long.
 */
function settleScroll(el: HTMLElement, smooth: boolean): () => void {
  let timer = 0
  let tries = 0
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const go = (behavior: ScrollBehavior) => {
    el.scrollIntoView({ block: 'start', behavior })
    timer = window.setTimeout(check, behavior === 'smooth' ? 800 : 120)
  }
  const check = () => {
    const target = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
    const delta = el.getBoundingClientRect().top - target
    const atBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
    // Below the target at the very bottom of the page: it cannot scroll further, that's fine.
    // Above the target (overshot): always correct.
    const unreachable = delta > 0 && atBottom
    if (Math.abs(delta) > 3 && !unreachable && tries++ < 4) go('instant')
  }
  go(smooth && !reduced ? 'smooth' : 'instant')
  return () => window.clearTimeout(timer)
}

/**
 * Client-side navigation does not scroll by itself:
 * - new page without a hash: scroll to the top
 * - URL with #id (nav links, "Back to projects" -> /#projects): scroll to that section once
 *   it renders, and settle there even if sections above change height on the way.
 * Same-page "#section" links are routed through here instead of the browser's native jump.
 */
export function ScrollManager() {
  const { pathname, hash, key } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = (event.target as Element | null)?.closest?.('a[href*="#"]')
      if (!(link instanceof HTMLAnchorElement) || link.target === '_blank') return
      const url = new URL(link.href)
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname) return
      if (!url.hash || !document.getElementById(decodeURIComponent(url.hash.slice(1)))) return
      event.preventDefault()
      void navigate({ pathname: url.pathname, hash: url.hash })
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [navigate])

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
      return
    }
    const id = decodeURIComponent(hash.slice(1))
    let frame = 0
    let tries = 0
    let stop: (() => void) | undefined
    const attempt = () => {
      const el = document.getElementById(id)
      if (el) {
        stop = settleScroll(el, true)
        return
      }
      if (tries++ < 60) frame = requestAnimationFrame(attempt) // wait up to ~1s for the section
    }
    attempt()
    return () => {
      cancelAnimationFrame(frame)
      stop?.()
    }
    // `key` re-runs this when the same #hash link is clicked again
  }, [pathname, hash, key])

  return null
}
