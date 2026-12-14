import { Helmet } from 'react-helmet-async'
import { Route, Routes } from 'react-router-dom'

import NotFoundPage from '@/pages/NotFoundPage'

import { AdminLayout } from './AdminLayout'
import { AuthProvider } from './auth/AuthProvider'
import { ToastProvider } from './components/ToastProvider'
import { DashboardPage } from './pages/DashboardPage'
import { EducationPage } from './pages/EducationPage'
import { TestimonialsPage } from './pages/TestimonialsPage'
import { ExperiencePage } from './pages/ExperiencePage'
import { LoginPage } from './pages/LoginPage'
import { MessagesPage } from './pages/MessagesPage'
import { ProfilePage } from './pages/ProfilePage'
import { ProjectsPage } from './pages/ProjectsPage'
import { SkillsPage } from './pages/SkillsPage'
import { StatsPage } from './pages/StatsPage'

/** /admin/* (lazy-loaded from App.tsx, so visitors never download it). */
export default function AdminApp() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Helmet>
          <meta name="robots" content="noindex, nofollow" />
          <title>Admin</title>
        </Helmet>
        <Routes>
          <Route path="login" element={<LoginPage />} />
          <Route element={<AdminLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="stats" element={<StatsPage />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="experience" element={<ExperiencePage />} />
            <Route path="skills" element={<SkillsPage />} />
            <Route path="education" element={<EducationPage />} />
            <Route path="testimonials" element={<TestimonialsPage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </ToastProvider>
    </AuthProvider>
  )
}
