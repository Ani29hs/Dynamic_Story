import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const SignupPage = () => {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const trimmedName = name.trim()
    const trimmedEmail = email.trim()

    if (!trimmedName) {
      setError('Please enter your full or display name.')
      return
    }

    if (!trimmedEmail) {
      setError('Please provide a valid email address.')
      return
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailPattern.test(trimmedEmail)) {
      setError('Please enter a valid email address (e.g. name@example.com).')
      return
    }

    const hasLetter = /[a-zA-Z]/.test(password)
    const hasDigit = /[0-9]/.test(password)
    const hasSpecial = /[^a-zA-Z0-9]/.test(password)

    if (password.length < 8 || !hasLetter || !hasDigit || !hasSpecial) {
      setError(
        'Password must be at least 8 characters long and contain at least one letter, one number, and one special character (e.g. @, #, $, !).'
      )
      return
    }

    if (password !== confirmPassword) {
      setError('Your password confirmation does not match. Please re-enter both carefully.')
      return
    }

    try {
      setSubmitting(true)
      await register(trimmedName, trimmedEmail, password)
      sessionStorage.setItem(
        'signupSuccessMessage',
        'Account created successfully! Please sign in with your email and password.'
      )
      sessionStorage.setItem('registeredEmail', trimmedEmail)
      navigate('/login?registered=true')
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Registration failed. Please try again.'
      setError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-[85vh] flex items-center justify-center px-4 py-12 bg-emerald-50">
      <div className="w-full max-w-md bg-white border-4 border-black rounded-3xl p-8 shadow-[8px_8px_0px_#000]">
        <div className="mb-6">
          <span className="inline-block bg-emerald-300 border-2 border-black rounded-full px-3 py-1 text-xs font-black uppercase">
            Join Story Engine
          </span>
          <h1 className="text-3xl font-black text-black mt-3">Create Reader Account</h1>
          <p className="text-sm font-semibold text-slate-600 mt-1">
            Start with 100 XP and unlock interactive story endings.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border-2 border-black rounded-xl text-sm font-bold text-red-900">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="signup-name" className="block text-xs font-black uppercase text-slate-700 mb-1">
              Display Name
            </label>
            <input
              id="signup-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (error) setError('')
              }}
              placeholder="Your Reader Name"
              className="w-full px-4 py-3 border-2 border-black rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />
          </div>

          <div>
            <label htmlFor="signup-email" className="block text-xs font-black uppercase text-slate-700 mb-1">
              Email Address
            </label>
            <input
              id="signup-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (error) setError('')
              }}
              placeholder="you@example.com"
              className="w-full px-4 py-3 border-2 border-black rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />
          </div>

          <div>
            <label htmlFor="signup-password" className="block text-xs font-black uppercase text-slate-700 mb-1">
              Password
            </label>
            <div className="relative">
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (error) setError('')
                }}
                placeholder="Min 8 chars, letter, number & symbol"
                className="w-full px-4 py-3 pr-12 border-2 border-black rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-400"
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

          <div>
            <label htmlFor="signup-confirm" className="block text-xs font-black uppercase text-slate-700 mb-1">
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="signup-confirm"
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value)
                  if (error) setError('')
                }}
                placeholder="Re-enter your password"
                className="w-full px-4 py-3 pr-12 border-2 border-black rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label="Toggle confirm password visibility"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-lg cursor-pointer"
              >
                {showConfirm ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-emerald-300 hover:bg-emerald-400 disabled:opacity-60 border-2 border-black rounded-xl font-black text-black shadow-[4px_4px_0px_#000] transition cursor-pointer"
          >
            {submitting ? 'REGISTERING...' : 'CREATE ACCOUNT →'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm font-bold text-slate-700">
          Already have an account?{' '}
          <Link to="/login" className="text-indigo-700 underline font-black">
            Sign In
          </Link>
        </p>
      </div>
    </main>
  )
}

export default SignupPage
