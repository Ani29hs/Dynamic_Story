import React from 'react'
import { Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import { useAuth } from './context/AuthContext'
import LandingPage from './pages/LandingPage'
import StatusPage from './pages/StatusPage'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import StoriesPage from './pages/StoriesPage'
import PlayPage from './pages/PlayPage'
import ProfilePage from './pages/ProfilePage'
import NotFoundPage from './pages/NotFoundPage'

const AdminPlaceholder = () => {
  const { user } = useAuth()
  return (
    <main className="max-w-3xl mx-auto px-6 py-14">
      <div className="bg-white border-4 border-black rounded-3xl p-8 shadow-[6px_6px_0px_#000]">
        <h1 className="text-3xl font-black mb-2">Admin Dashboard</h1>
        <p className="font-semibold text-slate-700">
          Logged in as <strong>{user?.name}</strong> ({user?.role}).
        </p>
        <p className="text-sm text-slate-500 mt-3">
          Admin dashboard & visual graph editor will be migrated in Phase 6.
        </p>
      </div>
    </main>
  )
}

const App = () => {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />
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
              <AdminPlaceholder />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </div>
  )
}

export default App
