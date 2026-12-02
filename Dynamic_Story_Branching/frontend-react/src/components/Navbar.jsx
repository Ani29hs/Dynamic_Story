import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [])

  const handleLogout = () => {
    setMenuOpen(false)
    logout()
    navigate('/login')
  }

  const isAdmin = user?.role === 'Admin'
  const isImageAvatar =
    user?.avatar &&
    (user.avatar.startsWith('data:image/') ||
      user.avatar.startsWith('http://') ||
      user.avatar.startsWith('https://') ||
      user.avatar.startsWith('/'))

  return (
    <header className="navbar">
      <Link to="/" className="logo">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ display: 'inline-block', verticalAlign: 'sub', marginRight: '6px' }}
        >
          <circle cx="4" cy="12" r="3" fill="currentColor" />
          <path d="M7 12H13" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M7 12C10 12 11 5 14 5H17" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M7 12C10 12 11 19 14 19H17" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="18" cy="5" r="2.5" fill="currentColor" />
          <circle cx="15" cy="12" r="2.5" fill="currentColor" />
          <circle cx="18" cy="19" r="2.5" fill="currentColor" />
        </svg>
        <span>STORY ENGINE</span>
      </Link>

      <ul className="nav-links">
        <li>
          <Link to="/" className="nav-pill">
            Home
          </Link>
        </li>

        {!isAuthenticated ? (
          <>
            <li>
              <Link to="/login" className="nav-pill" style={{ background: 'var(--color-sunburst, #ffd731)' }}>
                🔑 Sign In
              </Link>
            </li>
            <li>
              <Link to="/signup" className="nav-pill" style={{ background: 'var(--color-mint-pop, #55db9c)' }}>
                ✨ Get Started
              </Link>
            </li>
          </>
        ) : (
          <li ref={menuRef} className="user-profile-menu-container">
            <button
              type="button"
              className="profile-menu-btn"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <span
                className="user-avatar"
                style={{
                  overflow: 'hidden',
                  padding: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#ffd731',
                }}
              >
                {isImageAvatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                ) : (
                  user?.avatar || '🧙‍♂️'
                )}
              </span>
              <span className="user-name-label">{isAdmin ? 'ADMIN' : user?.name || 'Reader'}</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" style={{ marginLeft: '2px' }}>
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>

            {menuOpen && (
              <div className="profile-dropdown-menu" style={{ display: 'block' }}>
                <div
                  className="profile-dropdown-header"
                  style={{
                    background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
                    padding: '16px 18px',
                    borderBottom: '3px solid #000',
                    color: '#fff',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '50%',
                        border: '2.5px solid #ffd731',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: '#ffd731',
                        flexShrink: 0,
                        fontSize: '18px',
                      }}
                    >
                      {isImageAvatar ? (
                        <img
                          src={user.avatar}
                          alt={user.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        user?.avatar || '🧙‍♂️'
                      )}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '15px', fontWeight: 900, color: '#ffffff' }}>
                        {isAdmin ? 'Admin' : user?.name || 'User'}
                      </div>
                      {!isAdmin && (
                        <div style={{ fontSize: '11px', fontWeight: 800, color: '#c4b5fd' }}>
                          🏷️ {user?.title || 'Story Explorer'}
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span
                      className="user-role-badge"
                      style={{
                        background: '#ffd731',
                        border: '2px solid #000',
                        borderRadius: '100px',
                        padding: '3px 10px',
                        fontSize: '10px',
                        fontWeight: 900,
                        color: '#000',
                        boxShadow: '2px 2px 0 #000',
                      }}
                    >
                      {isAdmin ? 'ADMIN' : 'READER'}
                    </span>
                    {!isAdmin && (
                      <span
                        className="user-xp-badge"
                        style={{
                          background: '#fef08a',
                          border: '2px solid #000',
                          borderRadius: '100px',
                          padding: '3px 10px',
                          fontSize: '10px',
                          fontWeight: 900,
                          color: '#854d0e',
                          boxShadow: '2px 2px 0 #000',
                        }}
                      >
                        ⭐ {user?.xp ?? 100} XP
                      </span>
                    )}
                  </div>
                </div>

                <div className="profile-dropdown-links">
                  {!isAdmin ? (
                    <>
                      <Link to="/profile" onClick={() => setMenuOpen(false)} className="dropdown-item">
                        👤 My Profile & Badges
                      </Link>
                      <Link to="/stories" onClick={() => setMenuOpen(false)} className="dropdown-item">
                        📚 Story Library
                      </Link>
                    </>
                  ) : (
                    <Link to="/admin" onClick={() => setMenuOpen(false)} className="dropdown-item">
                      🛠️ Admin Dashboard
                    </Link>
                  )}

                  <hr style={{ border: 0, borderTop: '2px solid #000', margin: '6px 0' }} />

                  <button type="button" className="dropdown-item logout-item" onClick={handleLogout}>
                    🚪 Sign Out
                  </button>
                </div>
              </div>
            )}
          </li>
        )}
      </ul>
    </header>
  )
}

export default Navbar
