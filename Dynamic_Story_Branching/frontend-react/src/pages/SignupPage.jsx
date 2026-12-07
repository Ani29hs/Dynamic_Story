import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { runWithLottie } from '../utils/scriptLoader'

const SignupPage = () => {
  const { register } = useAuth()
  const navigate = useNavigate()
  const lottieRef = useRef(null)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    return runWithLottie((lottie) => {
      if (!lottieRef.current) return null
      const anim = lottie.loadAnimation({
        container: lottieRef.current,
        renderer: 'svg',
        loop: true,
        autoplay: true,
        path: '/lottie/Login.json',
      })
      return () => anim.destroy()
    })
  }, [])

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
    <div className="signup-wrapper" style={{ flexDirection: 'column', gap: '16px' }}>
      <div style={{ width: '100%', maxWidth: '960px', display: 'flex', justifyContent: 'flex-start' }}>
        <Link
          to="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 18px',
            background: '#ffffff',
            color: '#000000',
            border: '2.5px solid #000000',
            borderRadius: '100px',
            fontWeight: 800,
            fontSize: '13px',
            textDecoration: 'none',
            boxShadow: '3px 3px 0px #000000',
          }}
        >
          ← Back to Home
        </Link>
      </div>
      <div className="signup-card">
        <div className="lottie-panel">
          <div id="lottieContainer" ref={lottieRef} />
          <div className="lottie-caption">
            <h3>JOIN THE ADVENTURE!</h3>
            <p>Create your account and start your story journey.</p>
          </div>
        </div>

        <div className="form-panel">
          <h2 className="signup-title">📝 REGISTER</h2>

          {error && (
            <div className="auth-error-banner">
              <span className="banner-icon">⚠️</span>
              <span className="banner-text">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="form-group">
              <label htmlFor="name">Name</label>
              <input
                type="text"
                id="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  if (error) setError('')
                }}
                placeholder="Enter your name"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (error) setError('')
                }}
                placeholder="Enter your email"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Create Password</label>
              <div className="password-container">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (error) setError('')
                  }}
                  placeholder="Min 8 chars (e.g. Pass@123)"
                  required
                />
                <button
                  type="button"
                  className="eye-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
                >
                  <span>{showPassword ? '🙈' : '👁️'}</span>
                </button>
              </div>
              <p style={{ fontSize: '11.5px', fontWeight: 700, color: '#64748b', marginTop: '6px', marginBottom: 0 }}>
                🔒 Min 8 chars with letters, numbers &amp; special character
              </p>
            </div>

            <div className="form-group">
              <label htmlFor="cpassword">Confirm Password</label>
              <div className="password-container">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  id="cpassword"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value)
                    if (error) setError('')
                  }}
                  placeholder="Confirm password"
                  required
                />
                <button
                  type="button"
                  className="eye-toggle"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label="Toggle confirm password visibility"
                >
                  <span>{showConfirm ? '🙈' : '👁️'}</span>
                </button>
              </div>
            </div>

            <input
              type="submit"
              disabled={submitting}
              value={submitting ? 'REGISTERING...' : 'REGISTER →'}
              style={{ marginTop: '6px' }}
            />

            <Link to="/login" className="login-redirect-btn">
              Already registered? Login here
            </Link>
          </form>
        </div>
      </div>
    </div>
  )
}

export default SignupPage
