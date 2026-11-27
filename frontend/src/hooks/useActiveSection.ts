import { useEffect, useState } from 'react'

/**
 * Id of the section currently under the header, for nav highlighting.
 * A section is "active" while it crosses a band from just below the sticky header to 55% down
 * the viewport; if several do, the last in `ids` (page) order wins, because the previous
 * section's bottom edge is often still in the band. Sections that are not in the DOM
 * yet are picked up when they appear (MutationObserver), so lazy content works too.
 */
export function useActiveSection(ids: readonly string[], headerHeight = 56): string | null {
  const [active, setActive] = useState<string | null>(null)
  const key = ids.join(',')

  useEffect(() => {
    const visible = new Set<string>()
    const observed = new Set<Element>()

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id)
          else visible.delete(entry.target.id)
        }
        setActive(ids.findLast((id) => visible.has(id)) ?? null)
      },
      { rootMargin: `-${headerHeight + 1}px 0px -55% 0px` },
    )

    const observeAll = () => {
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && !observed.has(el)) {
          observed.add(el)
          io.observe(el)
        }
      }
    }
    observeAll()

    const mo = new MutationObserver(observeAll)
    mo.observe(document.body, { childList: true, subtree: true })

    return () => {
      io.disconnect()
      mo.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` is the stable form of `ids`
  }, [key, headerHeight])

  return active
}
