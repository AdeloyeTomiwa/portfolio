import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'

import HomePage from './pages/HomePage.tsx'

// Internal design-check page; lazy so it never ships in the main bundle.
const StyleguidePage = lazy(() => import('./pages/StyleguidePage.tsx'))

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route
        path="/styleguide"
        element={
          <Suspense fallback={null}>
            <StyleguidePage />
          </Suspense>
        }
      />
    </Routes>
  )
}
