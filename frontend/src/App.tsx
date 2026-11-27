import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'

import { SiteLayout } from './components/layout/SiteLayout.tsx'
import { Container, Skeleton } from './components/ui'
import HomePage from './pages/HomePage.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'

// Lazy routes: the detail page carries Markdown + code highlighting; the styleguide is internal.
const ProjectDetailPage = lazy(() => import('./pages/ProjectDetailPage.tsx'))
const StyleguidePage = lazy(() => import('./pages/StyleguidePage.tsx'))
// The whole admin panel is one lazy chunk: public visitors never download it.
const AdminApp = lazy(() => import('./admin/AdminApp.tsx'))

function PageFallback() {
  return (
    <Container className="max-w-[760px] pt-12">
      <Skeleton shape="text" className="w-2/3 text-[40px]" />
    </Container>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/projects/:slug"
          element={
            <Suspense fallback={<PageFallback />}>
              <ProjectDetailPage />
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
  )
}
