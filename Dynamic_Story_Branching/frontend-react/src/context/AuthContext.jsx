import React, { createContext, useContext, useEffect, useState } from 'react'
import axiosClient from '../api/axiosClient'
import { clearAllCache } from '../api/queryCache'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [token, setToken] = useState(() => localStorage.getItem('token'))
  // Optimistically avoid blocking initial render when cached user + token already exist
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token') && !localStorage.getItem('user')))

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    clearAllCache()
    setToken(null)
    setUser(null)
  }

  const refreshProfile = async () => {
    const currentToken = localStorage.getItem('token')
    if (!currentToken) {
      setLoading(false)
      return null
    }

    try {
      const res = await axiosClient.get('/profile')
      if (res.data?.user) {
        localStorage.setItem('user', JSON.stringify(res.data.user))
        setUser(res.data.user)
        return res.data.user
      }
      return null
    } catch (err) {
      if (err.response?.status === 401) {
        logout()
      }
      return null
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refreshProfile()

    const handleExpired = () => {
      logout()
    }
    window.addEventListener('auth:expired', handleExpired)
    return () => window.removeEventListener('auth:expired', handleExpired)
  }, [])

  const login = async (email, password) => {
    const res = await axiosClient.post('/login', { email, password })
    const { token: newToken, user: loggedInUser } = res.data

    localStorage.setItem('token', newToken)
    localStorage.setItem('user', JSON.stringify(loggedInUser))
    setToken(newToken)
    setUser(loggedInUser)

    return loggedInUser
  }

  const register = async (name, email, password) => {
    const res = await axiosClient.post('/register', { name, email, password })
    return res.data
  }

  const updateUserState = (updatedUser) => {
    if (!updatedUser) return
    localStorage.setItem('user', JSON.stringify(updatedUser))
    setUser(updatedUser)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        logout,
        refreshProfile,
        updateUserState,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
