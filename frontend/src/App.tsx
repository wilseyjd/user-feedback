import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Header } from './components/layout/Header'
import { Footer } from './components/layout/Footer'
import { WelcomeModal } from './components/modals/WelcomeModal'
import { ErrorBoundary } from './components/common/ErrorBoundary'

import { HomePage } from './pages/HomePage'
import { AppBoardPage } from './pages/AppBoardPage'
import { FeedbackDetailPage } from './pages/FeedbackDetailPage'
import { SubmitFeedbackPage } from './pages/SubmitFeedbackPage'
import { LoginPage } from './pages/LoginPage'
import { AuthCallbackPage } from './pages/AuthCallbackPage'
import { ProfilePage } from './pages/ProfilePage'
import { PrivacyPage } from './pages/PrivacyPage'
import { TermsPage } from './pages/TermsPage'

import { AdminDashboardPage } from './pages/admin/AdminDashboardPage'
import { AdminFeedbackPage } from './pages/admin/AdminFeedbackPage'
import { AdminFeedbackEditPage } from './pages/admin/AdminFeedbackEditPage'
import { AdminAppsPage } from './pages/admin/AdminAppsPage'
import { AdminUsersPage } from './pages/admin/AdminUsersPage'
import { AdminAuditLogPage } from './pages/admin/AdminAuditLogPage'

export function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <Header />
        <WelcomeModal />
        <ErrorBoundary>
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/apps/:slug" element={<AppBoardPage />} />
              <Route path="/apps/:slug/submit" element={<SubmitFeedbackPage />} />
              <Route path="/apps/:slug/feedback/:id" element={<FeedbackDetailPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/feedback" element={<AdminFeedbackPage />} />
              <Route path="/admin/feedback/:id/edit" element={<AdminFeedbackEditPage />} />
              <Route path="/admin/apps" element={<AdminAppsPage />} />
              <Route path="/admin/users" element={<AdminUsersPage />} />
              <Route path="/admin/audit-log" element={<AdminAuditLogPage />} />
              <Route path="*" element={
                <div className="text-center py-20">
                  <h1 className="text-xl font-bold text-gray-800">Page not found</h1>
                  <a href="/" className="mt-4 text-brand-600 hover:underline text-sm block">← Go home</a>
                </div>
              } />
            </Routes>
          </div>
        </ErrorBoundary>
        <Footer />
      </div>
    </BrowserRouter>
  )
}
