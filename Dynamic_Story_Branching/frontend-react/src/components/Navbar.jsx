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
    <header className="sticky top-0 z-40 w-full bg-white border-b-4 border-black px-4 md:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
      <Link to="/" className="flex items-center gap-2 font-black text-lg md:text-xl tracking-tight text-black">
        <span className="bg-yellow-300 border-2 border-black px-3.5 py-1 rounded-full shadow-[3px_3px_0px_#000] flex items-center gap-2">
          <span>🔀</span>
          <span>STORY ENGINE</span>
        </span>
      </Link>

      <nav className="flex flex-wrap items-center gap-2.5 md:gap-3">
        <Link
          to="/"
          className="px-3.5 py-1.5 font-bold text-sm border-2 border-black rounded-full bg-white hover:bg-yellow-200 transition"
        >
          Home
        </Link>

        {!isAuthenticated ? (
          <>
            <Link
              to="/login"
              className="px-4 py-1.5 font-bold text-sm border-2 border-black rounded-full bg-yellow-300 hover:bg-yellow-400 shadow-[2px_2px_0px_#000] transition"
            >
              🔑 Sign In
            </Link>
            <Link
              to="/signup"
              className="px-4 py-1.5 font-bold text-sm border-2 border-black rounded-full bg-emerald-300 hover:bg-emerald-400 shadow-[2px_2px_0px_#000] transition"
            >
              Get Started
            </Link>
          </>
        ) : (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex items-center gap-2 px-3 py-1.5 bg-white border-2 border-black rounded-full shadow-[2px_2px_0px_#000] hover:bg-amber-50 transition cursor-pointer"
            >
              <span className="w-7 h-7 rounded-full border-2 border-black bg-yellow-300 flex items-center justify-center overflow-hidden text-sm font-black">
                {isImageAvatar ? (
                  <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  user?.avatar || '🧙‍♂️'
                )}
              </span>
              <span className="font-black text-xs md:text-sm uppercase">
                {isAdmin ? 'ADMIN' : user?.name || 'Reader'}
              </span>
              <span className="text-xs">▼</span>
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white border-3 border-black rounded-2xl shadow-[6px_6px_0px_#000] overflow-hidden z-50">
                <div className="bg-slate-900 text-white p-4 border-b-3 border-black">
                  <div className="font-black text-sm truncate">{user?.name || 'User'}</div>
                  {!isAdmin && (
                    <div className="text-xs font-bold text-violet-300 mt-0.5">
                      🏷️ {user?.title || 'Story Explorer'}
                    </div>
                  )}
                  <div className="flex items-center gap-2 mt-2.5">
                    <span className="bg-yellow-300 text-black border-2 border-black rounded-full px-2.5 py-0.5 text-[10px] font-black">
                      {isAdmin ? 'ADMIN' : 'READER'}
                    </span>
                    {!isAdmin && (
                      <span className="bg-amber-200 text-amber-950 border-2 border-black rounded-full px-2.5 py-0.5 text-[10px] font-black">
                        ⭐ {user?.xp ?? 100} XP
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-2 flex flex-col gap-1">
                  {!isAdmin ? (
                    <>
                      <Link
                        to="/profile"
                        onClick={() => setMenuOpen(false)}
                        className="px-3 py-2 rounded-xl font-bold text-sm hover:bg-yellow-100 transition"
                      >
                        👤 My Profile & Badges
                      </Link>
                      <Link
                        to="/stories"
                        onClick={() => setMenuOpen(false)}
                        className="px-3 py-2 rounded-xl font-bold text-sm hover:bg-indigo-100 transition"
                      >
                        📚 Story Library
                      </Link>
                    </>
                  ) : (
                    <Link
                      to="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="px-3 py-2 rounded-xl font-bold text-sm hover:bg-purple-100 transition"
                    >
                      🛠️ Admin Dashboard
                    </Link>
                  )}

                  <hr className="border-t-2 border-black my-1" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="text-left px-3 py-2 rounded-xl font-black text-sm text-red-700 hover:bg-red-100 transition cursor-pointer"
                  >
                    🚪 Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </nav>
    </header>
  )
}

export default Navbar
