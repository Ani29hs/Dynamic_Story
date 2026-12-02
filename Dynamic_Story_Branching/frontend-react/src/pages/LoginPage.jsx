import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const LoginPage = () => {
  const { login, user, token } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (token && user) {
      navigate(user.role === 'Admin' ? '/admin' : '/stories', { replace: true })
    }
  }, [token, user, navigate])

  useEffect(() => {
    const registered = searchParams.get('registered') === 'true'
    const savedMsg = sessionStorage.getItem('signupSuccessMessage')
    if (registered || savedMsg) {
      sessionStorage.removeItem('signupSuccessMessage')
      setSuccessMsg('Account created successfully! Please sign in with your email and password.')
    }
    const savedEmail = sessionStorage.getItem('registeredEmail')
    if (savedEmail) {
      sessionStorage.removeItem('registeredEmail')
      setEmail(savedEmail)
    }
  }, [searchParams])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setError('Please enter your email address to log in.')
      return
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailPattern.test(trimmedEmail)) {
      setError('Please enter a valid email address (e.g. name@example.com).')
      return
    }

    if (!password) {
      setError('Please enter your account password to continue.')
      return
    }

    try {
      setSubmitting(true)
      const loggedInUser = await login(trimmedEmail, password)
      navigate(loggedInUser.role === 'Admin' ? '/admin' : '/stories')
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Login failed. Please check your credentials.'
      setError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-[85vh] flex items-center justify-center px-4 py-12 bg-amber-50">
      <div className="w-full max-w-md bg-white border-4 border-black rounded-3xl p-8 shadow-[8px_8px_0px_#000]">
        <div className="mb-6">
          <span className="inline-block bg-yellow-300 border-2 border-black rounded-full px-3 py-1 text-xs font-black uppercase">
            Reader & Admin Portal
          </span>
          <h1 className="text-3xl font-black text-black mt-3">Welcome Back</h1>
          <p className="text-sm font-semibold text-slate-600 mt-1">
            Sign in to continue your branching adventures.
          </p>
        </div>

        {successMsg && (
          <div className="mb-4 p-3 bg-emerald-100 border-2 border-black rounded-xl text-sm font-bold text-emerald-900">
            🎉 {successMsg}
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-100 border-2 border-black rounded-xl text-sm font-bold text-red-900">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-black uppercase text-slate-700 mb-1">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (error) setError('')
              }}
              placeholder="you@example.com"
              className="w-full px-4 py-3 border-2 border-black rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-yellow-400"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-black uppercase text-slate-700 mb-1">
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (error) setError('')
                }}
                placeholder="Enter your password"
                className="w-full px-4 py-3 pr-12 border-2 border-black rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-yellow-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="Toggle password visibility"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-lg cursor-pointer"
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-yellow-300 hover:bg-yellow-400 disabled:opacity-60 border-2 border-black rounded-xl font-black text-black shadow-[4px_4px_0px_#000] transition cursor-pointer"
          >
            {submitting ? 'SIGNING IN...' : 'SIGN IN →'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm font-bold text-slate-700">
          New to Story Engine?{' '}
          <Link to="/signup" className="text-indigo-700 underline font-black">
            Create an Account
          </Link>
        </p>
      </div>
    </main>
  )
}

export default LoginPage
