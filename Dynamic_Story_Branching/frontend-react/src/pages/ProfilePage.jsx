import React, { useEffect, useMemo, useState } from 'react'
import axiosClient from '../api/axiosClient'
import SkylineCanvas from '../components/SkylineCanvas'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { getLocalDateStr } from '../utils/storyHelpers'
import '../styles/legacy/reader.css'
import '../styles/legacy/profile.css'

const AVATAR_PRESETS = ['🧙‍♂️', '🥷', '🕵️', '🚀', '🐉', '🤖', '🦊', '👑', '⚔️', '⚡', '🧟', '🔮', '🐺', '🎭', '🌌', '🦄']
const PERSONA_PRESETS = [
  'Story Explorer',
  'RPG Fan',
  'Lore Hunter',
  'Ending Hunter',
  'Plot Theorist',
  'Speedrunner',
  'Branch Walker',
  'Grand Chronicler',
]

const ProfilePage = () => {
  const { user, updateUserState } = useAuth()
  const { showToast } = useToast()

  const [displayName, setDisplayName] = useState(user?.name || '')
  const [personaTitle, setPersonaTitle] = useState(user?.title || 'Story Explorer')
  const [bio, setBio] = useState(user?.bio || '')
  const [avatar, setAvatar] = useState(user?.avatar || '🧙‍♂️')
  const [saving, setSaving] = useState(false)

  const [badgeFilter, setBadgeFilter] = useState('all')
  const [activityData, setActivityData] = useState([])

  const todayStr = getLocalDateStr(new Date())

  useEffect(() => {
    if (user) {
      setDisplayName(user.name || '')
      setPersonaTitle(user.title || 'Story Explorer')
      setBio(user.bio || '')
      setAvatar(user.avatar || '🧙‍♂️')
    }
  }, [user])

  useEffect(() => {
    const loadActivity = async () => {
      const uid = user?.id ? String(user.id) : ''
      let log = {}

      try {
        const userLog = uid ? localStorage.getItem(`story_reading_activity_log_${uid}`) : null
        if (userLog) log = JSON.parse(userLog)
      } catch {
        log = {}
      }

      if (uid) {
        try {
          const res = await axiosClient.get(`/StorySessions?userId=${encodeURIComponent(uid)}`)
          const sessions = Array.isArray(res.data) ? res.data : []
          if (sessions.length > 0) {
            const storiesPerDate = {}
            for (const s of sessions) {
              const sDate = getLocalDateStr(s.updatedAt || s.createdAt || Date.now())
              if (!storiesPerDate[sDate]) storiesPerDate[sDate] = new Set()
              if (s.storyId) storiesPerDate[sDate].add(String(s.storyId))
            }
            const nextLog = {}
            for (const [dateKey, setObj] of Object.entries(storiesPerDate)) {
              nextLog[dateKey] = setObj.size
            }
            log = nextLog
          }
        } catch {
          // Keep cached log
        }
      }

      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(todayStr)
      const endMidnightMs = m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : Date.now()

      const list = []
      for (let i = 370; i >= 0; i--) {
        const dateKey = new Date(endMidnightMs - i * 86400000).toISOString().slice(0, 10)
        list.push({ date: dateKey, count: Number(log[dateKey] || 0) })
      }
      setActivityData(list)
    }

    loadActivity()
  }, [user?.id, todayStr])

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file || !file.type.startsWith('image/')) return

    const reader = new FileReader()
    reader.onload = (ev) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const maxDim = 220
        let w = img.width
        let h = img.height
        if (w > h && w > maxDim) {
          h = Math.round((h * maxDim) / w)
          w = maxDim
        } else if (h >= w && h > maxDim) {
          w = Math.round((w * maxDim) / h)
          h = maxDim
        }
        canvas.width = w
        canvas.height = h
        canvas.getContext('2d').drawImage(img, 0, 0, w, h)
        setAvatar(canvas.toDataURL('image/jpeg', 0.85))
      }
      img.src = ev.target.result
    }
    reader.readAsDataURL(file)
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    try {
      setSaving(true)
      const res = await axiosClient.patch('/profile', {
        name: displayName.trim(),
        title: personaTitle.trim(),
        bio: bio.trim(),
        avatar,
      })
      if (res.data?.user) {
        updateUserState(res.data.user)
      }
      showToast('PROFILE UPDATED', 'Your reader identity has been saved to MongoDB Atlas!', '💾')
    } catch (err) {
      showToast('SAVE FAILED', err.response?.data?.message || 'Could not update profile.', '⚠️')
    } finally {
      setSaving(false)
    }
  }

  const totalCompleted = Array.isArray(user?.completedStories) ? user.completedStories.length : 0
  const totalEndings = Object.values(user?.unlockedEndings || {}).reduce(
    (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
    0
  )
  const xp = user?.xp ?? 100

  const badges = useMemo(
    () => [
      { id: 'first_step', icon: '🧭', title: 'First Adventure', desc: 'Join Story Engine', unlocked: true },
      { id: 'story_1', icon: '📖', title: 'Chapter Finisher', desc: 'Complete 1 story', unlocked: totalCompleted >= 1 },
      { id: 'endings_3', icon: '🏆', title: 'Fate Weaver', desc: 'Unlock 3 unique endings', unlocked: totalEndings >= 3 },
      { id: 'xp_200', icon: '⚡', title: 'XP Collector', desc: 'Reach 200+ XP', unlocked: xp >= 200 },
      { id: 'xp_500', icon: '👑', title: 'Grand Chronicler', desc: 'Reach 500+ XP', unlocked: xp >= 500 },
    ],
    [totalCompleted, totalEndings, xp]
  )

  const filteredBadges = badges.filter((b) =>
    badgeFilter === 'all' ? true : badgeFilter === 'unlocked' ? b.unlocked : !b.unlocked
  )

  const unlockedCount = badges.filter((b) => b.unlocked).length

  const isImageAvatar =
    avatar && (avatar.startsWith('data:image/') || avatar.startsWith('http') || avatar.startsWith('/'))

  return (
    <div>
      <div className="marquee-strip">
        <div className="marquee-content">
          ⚡ READER PROFILE &bull; LEETCODE-STYLE MEDALLIONS &bull; UPLOAD AVATAR &bull; 3D READING SKYLINE &bull; UNLOCK FORBIDDEN STORY BRANCHES &bull;&nbsp;
          ⚡ READER PROFILE &bull; LEETCODE-STYLE MEDALLIONS &bull; UPLOAD AVATAR &bull; 3D READING SKYLINE &bull; UNLOCK FORBIDDEN STORY BRANCHES &bull;&nbsp;
        </div>
      </div>

      <main className="profile-container">
        {/* Hero Profile Header Card */}
        <section className="profile-hero-card">
          <div className="profile-user-identity">
            <div className="profile-hero-avatar-wrap">
              {isImageAvatar ? (
                <img src={avatar} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span>{avatar}</span>
              )}
            </div>
            <div className="profile-hero-meta">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h1>{displayName || 'Reader Profile'}</h1>
                <span className="user-role-badge">READER</span>
              </div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#64748b', marginTop: '2px' }}>
                {user?.email || 'reader@storyengine.com'}
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', marginTop: '8px' }}>
                <span className="profile-persona-badge">🏷️ {personaTitle || 'Story Explorer'}</span>
                <span className="profile-rank-badge">🏆 Level {Math.max(1, Math.floor(xp / 100))} Adventurer</span>
              </div>
            </div>
          </div>

          <div className="profile-hero-stats">
            <div className="profile-stat-box">
              <div className="profile-stat-number" style={{ color: '#ca8a04' }}>{xp} XP</div>
              <div className="profile-stat-label">⭐ Total XP</div>
            </div>
            <div className="profile-stat-box">
              <div className="profile-stat-number" style={{ color: '#4f46e5' }}>{totalCompleted}</div>
              <div className="profile-stat-label">📚 Stories Read</div>
            </div>
            <div className="profile-stat-box">
              <div className="profile-stat-number" style={{ color: '#059669' }}>{totalEndings}</div>
              <div className="profile-stat-label">🏆 Endings Discovered</div>
            </div>
            <div className="profile-stat-box">
              <div className="profile-stat-number" style={{ color: '#dc2626' }}>{unlockedCount} / {badges.length}</div>
              <div className="profile-stat-label">🎖️ Badges Earned</div>
            </div>
          </div>
        </section>

        {/* Skyline */}
        <section className="skyline-section-container">
          <SkylineCanvas data={activityData} endDate={todayStr} />
        </section>

        {/* Main 2-Column Grid */}
        <div className="profile-layout-grid">
          {/* Badges Column */}
          <section className="badges-column-container" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="leetcode-authentic-card" style={{ padding: '24px' }}>
              <div className="leetcode-card-header" style={{ marginBottom: '16px' }}>
                <div>
                  <div className="leetcode-card-label">Badges</div>
                  <div className="leetcode-card-count">{unlockedCount}</div>
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {['all', 'unlocked', 'locked'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setBadgeFilter(f)}
                      className={`badge-filter-btn ${badgeFilter === f ? 'active' : ''}`}
                      style={{
                        padding: '4px 12px',
                        borderRadius: '100px',
                        border: '2px solid #000',
                        fontWeight: 800,
                        fontSize: '11px',
                        textTransform: 'uppercase',
                        background: badgeFilter === f ? '#ffd731' : '#fff',
                        color: '#000',
                        cursor: 'pointer',
                      }}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="badges-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
                {filteredBadges.map((b) => (
                  <div
                    key={b.id}
                    className={`badge-card ${b.unlocked ? 'unlocked' : 'locked'}`}
                    style={{
                      padding: '14px',
                      border: '2px solid #000',
                      borderRadius: '16px',
                      background: b.unlocked ? '#dcfce7' : '#f1f5f9',
                      color: '#000',
                      opacity: b.unlocked ? 1 : 0.65,
                    }}
                  >
                    <div style={{ fontSize: '26px', marginBottom: '6px' }}>{b.icon}</div>
                    <div style={{ fontWeight: 900, fontSize: '13px' }}>{b.title}</div>
                    <div style={{ fontWeight: 600, fontSize: '11px', color: '#475569' }}>{b.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Profile Studio Column */}
          <section className="profile-customization-card">
            <h2 style={{ fontSize: '20px', fontWeight: 900, marginBottom: '16px' }}>🎨 Identity &amp; Avatar</h2>

            <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-field-group">
                <label className="form-label">PROFILE PICTURE / AVATAR</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  style={{ fontSize: '12px', fontWeight: 700, marginBottom: '10px' }}
                />
                <div className="avatar-presets-grid" style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {AVATAR_PRESETS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setAvatar(emoji)}
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '10px',
                        border: '2px solid #000',
                        fontSize: '18px',
                        background: avatar === emoji ? '#ffd731' : '#fff',
                        boxShadow: avatar === emoji ? '2px 2px 0 #000' : 'none',
                        cursor: 'pointer',
                      }}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-field-group">
                <label className="form-label">Persona Tag / Title</label>
                <input
                  type="text"
                  value={personaTitle}
                  onChange={(e) => setPersonaTitle(e.target.value)}
                  className="neo-text-input"
                  maxLength={40}
                />
                <div className="persona-chips-container" style={{ marginTop: '8px' }}>
                  {PERSONA_PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPersonaTitle(p)}
                      className="persona-chip"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-field-group">
                <label className="form-label">Display Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="neo-text-input"
                  maxLength={50}
                  required
                />
              </div>

              <div className="form-field-group">
                <label className="form-label">About Myself &amp; Reading Style</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="neo-textarea"
                  maxLength={300}
                />
              </div>

              <button type="submit" disabled={saving} className="save-profile-btn">
                {saving ? 'SAVING...' : '💾 Save Profile Changes'}
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  )
}

export default ProfilePage
