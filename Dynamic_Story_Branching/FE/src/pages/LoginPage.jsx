import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { runWithLottie } from '../utils/scriptLoader'

const LoginPage = () => {
  const { login, user, token } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const lottieRef = useRef(null)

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
    return runWithLottie((lottie) => {
      if (!lottieRef.current) return null
      const anim = lottie.loadAnimation({
        container: lottieRef.current,
        renderer: 'svg',
        loop: true,
        autoplay: true,
        path: '/lottie/Welcome.json',
      })
      return () => anim.destroy()
    })
  }, [])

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
    <div className="login-wrapper" style={{ flexDirection: 'column', gap: '16px' }}>
      <div style={{ width: '100%', maxWidth: '920px', display: 'flex', justifyContent: 'flex-start' }}>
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
      <div className="login-card">
        <div className="lottie-panel">
          <div id="lottieContainer" ref={lottieRef} />
          <div className="lottie-caption">
            <h3>WELCOME BACK!</h3>
            <p>Step into your next branching adventure.</p>
          </div>
        </div>

        <div className="form-panel">
          <h2 className="login-title">🔐 LOGIN</h2>

          {successMsg && (
            <div className="auth-success-banner">
              <span className="banner-icon">🎉</span>
              <span className="banner-text">{successMsg}</span>
            </div>
          )}

          {error && (
            <div className="auth-error-banner">
              <span className="banner-icon">⚠️</span>
              <span className="banner-text">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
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
              <label htmlFor="password">Password</label>
              <div className="password-container">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (error) setError('')
                  }}
                  placeholder="Enter your password"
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
            </div>

            <input
              type="submit"
              disabled={submitting}
              value={submitting ? 'SIGNING IN...' : 'LOG IN →'}
              style={{ marginTop: '8px' }}
            />

            <Link to="/signup" className="register-redirect-btn">
              New User? Register Here
            </Link>
          </form>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
