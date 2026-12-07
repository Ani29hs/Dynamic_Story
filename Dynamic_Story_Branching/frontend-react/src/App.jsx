import React, { Suspense, lazy } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import RouteStyles from './components/RouteStyles'
import ProtectedRoute from './components/ProtectedRoute'

const LandingPage = lazy(() => import('./pages/LandingPage'))
const StatusPage = lazy(() => import('./pages/StatusPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const SignupPage = lazy(() => import('./pages/SignupPage'))
const StoriesPage = lazy(() => import('./pages/StoriesPage'))
const PlayPage = lazy(() => import('./pages/PlayPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'))
const StoryEditorPage = lazy(() => import('./pages/StoryEditorPage'))
const PreviewPage = lazy(() => import('./pages/PreviewPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

const RouteLoadingFallback = () => (
  <div className="min-h-[55vh] flex items-center justify-center p-6">
    <div
      style={{
        background: '#ffffff',
        border: '3px solid #000',
        borderRadius: '20px',
        padding: '18px 28px',
        boxShadow: '5px 5px 0px #000',
        fontWeight: 900,
        fontSize: '15px',
      }}
    >
      ⚡ Loading view...
    </div>
  </div>
)

const App = () => {
  const { pathname } = useLocation()
  const hideNavbar = pathname === '/login' || pathname === '/signup'

  return (
    <>
      <RouteStyles />
      {!hideNavbar && <Navbar />}
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/status" element={<StatusPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route
            path="/stories"
            element={
              <ProtectedRoute requiredRole="Reader">
                <StoriesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/play/:storyId"
            element={
              <ProtectedRoute requiredRole="Reader">
                <PlayPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute requiredRole="Reader">
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="Admin">
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/editor"
            element={
              <ProtectedRoute requiredRole="Admin">
                <StoryEditorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/editor/:storyId"
            element={
              <ProtectedRoute requiredRole="Admin">
                <StoryEditorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/preview"
            element={
              <ProtectedRoute requiredRole="Admin">
                <PreviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/preview/:storyId"
            element={
              <ProtectedRoute requiredRole="Admin">
                <PreviewPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </>
  )
}

export default App
