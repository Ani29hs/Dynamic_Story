import React from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import RouteStyles from './components/RouteStyles'
import ProtectedRoute from './components/ProtectedRoute'
import LandingPage from './pages/LandingPage'
import StatusPage from './pages/StatusPage'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import StoriesPage from './pages/StoriesPage'
import PlayPage from './pages/PlayPage'
import ProfilePage from './pages/ProfilePage'
import AdminDashboardPage from './pages/AdminDashboardPage'
import StoryEditorPage from './pages/StoryEditorPage'
import PreviewPage from './pages/PreviewPage'
import NotFoundPage from './pages/NotFoundPage'

const App = () => {
  const { pathname } = useLocation()
  const hideNavbar = pathname === '/login' || pathname === '/signup'

  return (
    <>
      <RouteStyles />
      {!hideNavbar && <Navbar />}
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
    </>
  )
}

export default App
