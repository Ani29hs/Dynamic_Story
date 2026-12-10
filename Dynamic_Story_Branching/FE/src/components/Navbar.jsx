import React, { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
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
    navigate('/', { replace: true })
    logout()
  }

  const isAdmin = user?.role === 'Admin'
  const isLanding = pathname === '/'
  const isAdminRoute = pathname.startsWith('/admin')
  const isImageAvatar =
    !isAdmin &&
    user?.avatar &&
    (user.avatar.startsWith('data:image/') ||
      user.avatar.startsWith('http://') ||
      user.avatar.startsWith('https://') ||
      user.avatar.startsWith('/'))

  const renderAvatarContent = () => {
    if (isAdmin) {
      return (
        <span style={{ fontWeight: 900, fontFamily: 'var(--font-display, sans-serif)', color: '#000' }}>
          A
        </span>
      )
    }
    if (isImageAvatar) {
      return (
        <img
          src={user.avatar}
          alt={user.name}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      )
    }
    return user?.avatar || (user?.name ? user.name.charAt(0).toUpperCase() : 'U')
  }

  let logoTitle = 'STORY ENGINE'
  if (pathname.startsWith('/stories') || pathname.startsWith('/play')) {
    logoTitle = 'STORY LIBRARY'
  } else if (pathname.startsWith('/admin/editor')) {
    logoTitle = 'STORY ENGINE EDITOR'
  } else if (pathname.startsWith('/admin/preview')) {
    logoTitle = 'ADMIN PREVIEW'
  } else if (pathname.startsWith('/admin')) {
    logoTitle = 'STORY ENGINE ADMIN'
  }

  let marqueeText =
    '⚡ DYNAMIC STORY ENGINE • CHOOSE YOUR OWN ADVENTURE • DIRECTED GRAPH ENGINE • NO DEAD ENDS • TIME-WARP RETREAT • EARN XP • '
  if (pathname.startsWith('/stories') || pathname.startsWith('/play')) {
    marqueeText =
      '⚡ INTERACTIVE STORY LIBRARY • CHOOSE YOUR DESTINY • TRAVERSE BRANCHING PATHS • UNLOCK ENDINGS • '
  } else if (pathname.startsWith('/profile')) {
    marqueeText =
      '⚡ READER PROFILE • LEETCODE-STYLE MEDALLIONS • UPLOAD AVATAR • 3D READING SKYLINE • UNLOCK FORBIDDEN STORY BRANCHES • '
  } else if (pathname.startsWith('/admin/editor')) {
    marqueeText =
      '✏️ STORY EDITOR • ADD SCENE VERTICES • CONNECT DIRECTED CHOICE EDGES • MARK ENDINGS • '
  } else if (pathname.startsWith('/admin/preview')) {
    marqueeText =
      '👑 ADMIN STORY PREVIEW • TEST BRANCHING PATHS • VALIDATE SCENE EDGES • SIMULATE READER EXPERIENCE • '
  } else if (pathname.startsWith('/admin')) {
    marqueeText =
      '⚡ ADMIN CREATOR STUDIO • MANAGE BRANCHING STORIES • MODERATE READER PITCHES • LIVE MONGODB ATLAS • '
  }

  return (
    <>
      {/* Top Rolling Announcement Ticker */}
      <div className="marquee-strip">
        <div className="marquee-content">
          {marqueeText}
          {marqueeText}
        </div>
      </div>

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
          <span>{logoTitle}</span>
        </Link>

        <ul className="nav-links">
          {isLanding ? (
            <>
              <li>
                <a href="#stories" className="nav-pill">
                  📖 Stories
                </a>
              </li>
              <li>
                <a href="#features" className="nav-pill">
                  ⚡ Features
                </a>
              </li>
              <li>
                <a href="#reviews" className="nav-pill">
                  ⭐ Reviews
                </a>
              </li>
            </>
          ) : isAdminRoute ? (
            pathname === '/admin' ? (
              <>
                <li>
                  <Link to="/" className="nav-pill">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/admin" className="nav-pill active">
                    Dashboard
                  </Link>
                </li>
              </>
            ) : (
              <>
                <li>
                  <Link to="/admin" className="nav-pill">
                    ← Back to Dashboard
                  </Link>
                </li>
                {pathname.startsWith('/admin/preview') && (() => {
                  const previewMatch = /^\/admin\/preview\/([^/]+)/.exec(pathname)
                  const editorTarget = previewMatch ? `/admin/editor/${previewMatch[1]}` : '/admin/editor'
                  return (
                    <li>
                      <Link
                        to={editorTarget}
                        className="nav-pill"
                        style={{ background: 'var(--color-sunburst, #ffd731)', fontWeight: 800 }}
                      >
                        ✏️ Edit in Builder
                      </Link>
                    </li>
                  )
                })()}
              </>
            )
          ) : (
            <>
              <li>
                <Link to="/" className="tab-pill">
                  Home
                </Link>
              </li>
              {!isAdmin && !pathname.startsWith('/stories') && (
                <li>
                  <Link
                    to="/stories"
                    className="tab-pill"
                    style={{ background: '#e0e7ff', color: '#4338ca' }}
                  >
                    📚 Story Library
                  </Link>
                </li>
              )}
            </>
          )}

          {!isAuthenticated ? (
            <li>
              <Link to="/login" className="nav-pill" style={{ background: 'var(--color-sunburst, #ffd731)' }}>
                🔑 Sign In
              </Link>
            </li>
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
                  {renderAvatarContent()}
                </span>
                <span className="user-name-label">{isAdmin ? 'ADMIN' : user?.name || 'Reader'}</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" style={{ marginLeft: '2px' }}>
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>

              {menuOpen && (
                <div className="profile-dropdown-menu" style={{ display: 'block' }}>
                  {isAdmin && isAdminRoute ? (
                    <>
                      <div
                        className="profile-dropdown-header"
                        style={{
                          background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
                          padding: '16px 18px',
                          borderBottom: '3px solid #000',
                          color: '#ffffff',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span
                            className="user-avatar"
                            style={{
                              width: '36px',
                              height: '36px',
                              fontSize: '16px',
                              background: '#ffd731',
                              color: '#000',
                              fontWeight: 900,
                              border: '2.5px solid #ffd731',
                              boxShadow: '0 0 10px rgba(255,215,49,0.35)',
                              flexShrink: 0,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            A
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <strong style={{ color: '#ffffff', display: 'block', fontSize: '15px', fontWeight: 900 }}>
                              Admin
                            </strong>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', marginTop: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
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
                            ADMIN
                          </span>
                        </div>
                      </div>

                      <div className="profile-dropdown-links">
                        <Link to="/admin" onClick={() => setMenuOpen(false)} className="dropdown-item">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4f46e5" strokeWidth="2.5">
                            <rect x="3" y="3" width="7" height="7" />
                            <rect x="14" y="3" width="7" height="7" />
                            <rect x="14" y="14" width="7" height="7" />
                            <rect x="3" y="14" width="7" height="7" />
                          </svg>
                          Admin Dashboard
                        </Link>
                        <Link
                          to="/admin/preview"
                          onClick={() => setMenuOpen(false)}
                          className="dropdown-item"
                          style={pathname.startsWith('/admin/preview') ? { background: 'var(--color-sky-wash)', fontWeight: 800 } : undefined}
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.5">
                            <circle cx="12" cy="12" r="10" />
                            <polygon points="10 8 16 12 10 16 10 8" />
                          </svg>
                          Story Preview
                        </Link>
                        <div style={{ height: '1.5px', background: '#e2e8f0', margin: '4px 6px' }} />
                        <button type="button" className="dropdown-item logout-item" onClick={handleLogout}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                            <polyline points="16 17 21 12 16 7" />
                            <line x1="21" y1="12" x2="9" y2="12" />
                          </svg>
                          Sign Out
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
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
                              boxShadow: '0 0 10px rgba(255,215,49,0.35)',
                              overflow: 'hidden',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              background: '#ffd731',
                              flexShrink: 0,
                              fontSize: '18px',
                            }}
                          >
                            {renderAvatarContent()}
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
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                <circle cx="12" cy="7" r="4" />
                              </svg>
                              My Profile &amp; Badges
                            </Link>
                            <Link to="/stories" onClick={() => setMenuOpen(false)} className="dropdown-item">
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                              </svg>
                              Story Library
                            </Link>
                          </>
                        ) : (
                          <Link to="/admin" onClick={() => setMenuOpen(false)} className="dropdown-item">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <rect x="3" y="3" width="7" height="7" />
                              <rect x="14" y="3" width="7" height="7" />
                              <rect x="14" y="14" width="7" height="7" />
                              <rect x="3" y="14" width="7" height="7" />
                            </svg>
                            Admin Dashboard
                          </Link>
                        )}

                        <hr style={{ border: 0, borderTop: '2px solid #000', margin: '6px 0' }} />

                        <button type="button" className="dropdown-item logout-item" onClick={handleLogout}>
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                            <polyline points="16 17 21 12 16 7" />
                            <line x1="21" y1="12" x2="9" y2="12" />
                          </svg>
                          Sign Out
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </li>
          )}
        </ul>
      </header>
    </>
  )
}

export default Navbar
