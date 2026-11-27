import { type ReactNode, Suspense } from 'react'

import { isPrerendering } from '@/lib/site'

/**
 * Lets React hydrate a below-the-fold block as its own, interruptible task instead of one long
 * task for the whole page (lower Total Blocking Time; React also hydrates first whatever the
 * visitor interacts with).
 *
 * React only splits hydration at <Suspense> boundaries marked in the HTML with <!--$--> and
 * <!--/$--> (what its server renderer writes). While pre-rendering, this renders <template>
 * placeholders that scripts/postbuild.mjs swaps for those markers; in the browser it is a
 * plain <Suspense> boundary that matches them.
 */
export function HydrationBoundary({ children }: { children: ReactNode }) {
  if (isPrerendering()) {
    return (
      <>
        <template data-hydration-start="" />
        {children}
        <template data-hydration-end="" />
      </>
    )
  }
  return <Suspense fallback={null}>{children}</Suspense>
}
