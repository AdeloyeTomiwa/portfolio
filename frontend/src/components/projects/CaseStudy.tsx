import 'highlight.js/styles/github.css'
import './markdown.css'

import { lazy, Suspense, useState } from 'react'

import { Skeleton } from '@/components/ui'
import { isPrerendering } from '@/lib/site'

// react-markdown + GFM + highlighting is ~70 KB gzipped. Pre-rendered pages already contain
// the rendered case study, so this chunk only loads when the HTML has to be produced in the
// browser (client-side navigation, or content edited after the last build).
const Markdown = lazy(() => import('./Markdown').then((m) => ({ default: m.Markdown })))

/**
 * The project's Markdown case study. On a pre-rendered page the existing HTML is adopted as-is
 * (React hydrates it without re-parsing any Markdown); it switches to live rendering only if
 * the Markdown differs from what was pre-rendered.
 */
export function CaseStudy({ slug, body }: { slug: string; body: string }) {
  const id = `case-study-${slug}`
  // Read once, during the first (hydration) render, before React touches the DOM.
  const [snapshot] = useState(() => {
    const el = isPrerendering() ? null : document.getElementById(id)
    return el ? { html: el.innerHTML, body } : null
  })

  if (snapshot && snapshot.body === body) {
    return <div id={id} dangerouslySetInnerHTML={{ __html: snapshot.html }} />
  }
  return (
    <div id={id}>
      <Suspense fallback={<CaseStudySkeleton />}>
        <Markdown>{body}</Markdown>
      </Suspense>
    </div>
  )
}

function CaseStudySkeleton() {
  return (
    <div role="status" aria-label="Loading case study" className="flex flex-col gap-3">
      <Skeleton shape="text" className="w-40 text-[22px]" />
      <Skeleton shape="text" className="w-full" />
      <Skeleton shape="text" className="w-5/6" />
      <Skeleton shape="text" className="w-2/3" />
    </div>
  )
}
