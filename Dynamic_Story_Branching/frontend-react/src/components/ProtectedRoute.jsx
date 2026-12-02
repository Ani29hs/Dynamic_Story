import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const ProtectedRoute = ({ children, requiredRole = null }) => {
  const { user, token, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="px-6 py-4 bg-white border-4 border-black rounded-2xl shadow-[4px_4px_0px_#000] font-black">
          Verifying session...
        </div>
      </div>
    )
  }

  if (!token || !user) {
    return <Navigate to="/login" replace />
  }

  if (requiredRole === 'Admin' && user.role !== 'Admin') {
    return <Navigate to="/stories" replace />
  }

  if (requiredRole === 'Reader' && user.role !== 'Reader') {
    return <Navigate to="/admin" replace />
  }

  return children
}

export default ProtectedRoute
