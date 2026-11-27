import { Outlet } from 'react-router-dom'

import { ScrollManager } from './ScrollManager'
import { SiteHeader } from './SiteHeader'

/** Shared shell for public pages: header, main landmark (skip-link target), scroll handling. */
export function SiteLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <ScrollManager />
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        <Outlet />
      </main>
    </div>
  )
}
