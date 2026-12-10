import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const ProtectedRoute = ({ children, requiredRole = null }) => {
  const { user, token, loading } = useAuth()

  if (loading) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div
          style={{
            padding: '18px 28px',
            background: '#ffffff',
            border: '3px solid #000000',
            borderRadius: '18px',
            boxShadow: '5px 5px 0px #000000',
            fontWeight: 900,
            fontSize: '15px',
          }}
        >
          ⚡ Verifying session...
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
