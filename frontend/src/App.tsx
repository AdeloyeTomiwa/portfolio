import { Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'

import { SiteLayout } from './components/layout/SiteLayout.tsx'
import { Background3D } from './components/ui/Background3D.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'
import { PageFallback } from './components/layout/PageFallback'
import { AdminApp, HomePage, ProjectDetailPage, RecommendPage, StyleguidePage } from './routes.ts'

export default function App() {
  return (
    <>
      <Background3D />
      <Routes>
        <Route element={<SiteLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/projects/:slug" element={<ProjectDetailPage />} />
          <Route
            path="/recommend"
            element={
              <Suspense fallback={<PageFallback />}>
                <RecommendPage />
              </Suspense>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={null}>
              <AdminApp />
            </Suspense>
          }
        />
        <Route
          path="/styleguide"
          element={
            <Suspense fallback={null}>
              <StyleguidePage />
            </Suspense>
          }
        />
      </Routes>
    </>
  )
}
