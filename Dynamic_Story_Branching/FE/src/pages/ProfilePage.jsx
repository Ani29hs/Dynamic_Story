import React, { useEffect, useMemo, useState } from 'react'
import axiosClient from '../api/axiosClient'
import { cachedGet } from '../api/queryCache'
import SkylineCanvas from '../components/SkylineCanvas'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { getLocalDateStr } from '../utils/storyHelpers'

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

const BADGE_TIER_CONFIGS = {
  bronze: { frame1: '#d97706', frame2: '#78350f', accent1: '#fbbf24', accent2: '#f59e0b', accent3: '#b45309', sub: '1st', sub2: 'STORY' },
  silver: { frame1: '#94a3b8', frame2: '#334155', accent1: '#38bdf8', accent2: '#0284c7', accent3: '#0369a1', sub: '6', sub2: 'FATES' },
  gold: { frame1: '#fde047', frame2: '#854d0e', accent1: '#facc15', accent2: '#eab308', accent3: '#a16207', sub: '5', sub2: 'STORIES' },
  guardian: { frame1: '#6ee7b7', frame2: '#064e3b', accent1: '#34d399', accent2: '#059669', accent3: '#047857', sub: 'TIME', sub2: 'WARP' },
  knight: { frame1: '#c4b5fd', frame2: '#4c1d95', accent1: '#a855f7', accent2: '#7c3aed', accent3: '#6d28d9', sub: 'LORE', sub2: 'KNIGHT' },
  diamond: { frame1: '#bae6fd', frame2: '#0369a1', accent1: '#38bdf8', accent2: '#0ea5e9', accent3: '#0284c7', sub: '500', sub2: 'XP' },
  legend: { frame1: '#fbcfe8', frame2: '#831843', accent1: '#f43f5e', accent2: '#be185d', accent3: '#9d174d', sub: 'CROWN', sub2: 'PITCH' },
  annual: { frame1: '#fecdd3', frame2: '#9f1239', accent1: '#fb7185', accent2: '#e11d48', accent3: '#be123c', sub: '7', sub2: 'DAYS' },
  mythic: { frame1: '#94a3b8', frame2: '#1e293b', accent1: '#84cc16', accent2: '#22c55e', accent3: '#15803d', sub: '50', sub2: 'DAYS' },
  omni: { frame1: '#c084fc', frame2: '#7c3aed', accent1: '#e879f9', accent2: '#a855f7', accent3: '#6b21a8', sub: 'ALL', sub2: 'FATES' },
}

const LeetCodeHexagonSvg = ({ badge, size = 140 }) => {
  if (!badge) return null
  const cfg = BADGE_TIER_CONFIGS[badge.tier] || BADGE_TIER_CONFIGS.silver
  const uid = badge.id
  return (
    <svg
      width={size}
      height={Math.round(size * 1.07)}
      viewBox="0 0 140 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="leetcode-hexagon-svg"
    >
      <defs>
        <linearGradient id={`hexFrame_${uid}`} x1="0" y1="0" x2="140" y2="150" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={cfg.frame1} />
          <stop offset="50%" stopColor={cfg.frame2} />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id={`hexAccent_${uid}`} x1="70" y1="20" x2="130" y2="130" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={cfg.accent1} />
          <stop offset="50%" stopColor={cfg.accent2} />
          <stop offset="100%" stopColor={cfg.accent3} />
        </linearGradient>
      </defs>
      <path d="M70 12 L124 43 L124 105 L70 136 L16 105 L16 43 Z" fill="#1a1e26" stroke={`url(#hexFrame_${uid})`} strokeWidth="5" strokeLinejoin="round" />
      <path d="M70 20 L116 47 L116 101 L70 128 L24 101 L24 47 Z" fill="#12151c" stroke={cfg.frame2} strokeWidth="2" strokeLinejoin="round" />
      <g transform="translate(30, 56)">
        <text x="0" y="24" fill="#ffffff" fontFamily="'JetBrains Mono', monospace" fontSize="24" fontWeight="900" letterSpacing="-1">
          {cfg.sub}
        </text>
        <text x="2" y="38" fill="#94a3b8" fontFamily="'Outfit', sans-serif" fontSize="9" fontWeight="900" letterSpacing="1.5">
          {cfg.sub2}
        </text>
      </g>
      <path d="M70 26 C95 26 112 45 112 74 C112 103 95 122 70 122 C84 112 94 94 94 74 C94 54 84 36 70 26 Z" fill={`url(#hexAccent_${uid})`} stroke={cfg.accent1} strokeWidth="1.5" />
    </svg>
  )
}

const ProfilePage = () => {
  const { user, updateUserState } = useAuth()
  const { showToast } = useToast()

  const [displayName, setDisplayName] = useState(user?.name || '')
  const [personaTitle, setPersonaTitle] = useState(user?.title || 'Story Explorer')
  const [bio, setBio] = useState(user?.bio || '')
  const [avatar, setAvatar] = useState(user?.avatar || '🧙‍♂️')
  const [saving, setSaving] = useState(false)

  const [badgeFilter, setBadgeFilter] = useState('all')
  const [allBadgesOpen, setAllBadgesOpen] = useState(false)
  const [inspectBadge, setInspectBadge] = useState(null)
  const [celebrationBadge, setCelebrationBadge] = useState(null)
  const [reviewsCount, setReviewsCount] = useState(0)
  const [commentsCount, setCommentsCount] = useState(0)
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
    const uid = user?.id ? String(user.id) : ''
    let cancelled = false

    const loadAllProfileStats = async () => {
      let log = {}
      try {
        const userLog = uid ? localStorage.getItem(`story_reading_activity_log_${uid}`) : null
        if (userLog) log = JSON.parse(userLog)
      } catch {
        log = {}
      }

      if (uid) {
        const [sessRes, revRes, comRes] = await Promise.allSettled([
          cachedGet(`/StorySessions?userId=${encodeURIComponent(uid)}&fields=activity`, { ttlMs: 30000 }),
          cachedGet(`/Reviews?userId=${encodeURIComponent(uid)}&countOnly=true`, { ttlMs: 30000 }),
          cachedGet(`/Comments?userId=${encodeURIComponent(uid)}&countOnly=true`, { ttlMs: 30000 }),
        ])

        if (cancelled) return

        if (sessRes.status === 'fulfilled' && Array.isArray(sessRes.value) && sessRes.value.length > 0) {
          const storiesPerDate = {}
          for (const s of sessRes.value) {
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

        if (revRes.status === 'fulfilled' && typeof revRes.value?.count === 'number') {
          setReviewsCount(revRes.value.count)
        }
        if (comRes.status === 'fulfilled' && typeof comRes.value?.count === 'number') {
          setCommentsCount(comRes.value.count)
        }
      }

      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(todayStr)
      const endMidnightMs = m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : Date.now()

      const list = []
      for (let i = 370; i >= 0; i--) {
        const dateKey = new Date(endMidnightMs - i * 86400000).toISOString().slice(0, 10)
        list.push({ date: dateKey, count: Number(log[dateKey] || 0) })
      }
      if (!cancelled) setActivityData(list)
    }

    loadAllProfileStats()
    return () => {
      cancelled = true
    }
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

  const usedRetreatCount = Array.isArray(user?.usedFreeRetreatStories) ? user.usedFreeRetreatStories.length : 0
  const hasPitchedApproved = Boolean(user?.lastPitchMonth && user?.pitchApproved)

  const badges = useMemo(
    () => [
      {
        id: 'badge_first_chronicle',
        tier: 'bronze',
        tierLabel: 'BRONZE TIER',
        bgGradient: 'linear-gradient(135deg, #78350f 0%, #b45309 50%, #f59e0b 100%)',
        icon: '📜',
        title: 'First Chronicle',
        desc: 'Complete 1 full interactive branching story from beginning to a verified ending.',
        unlocked: totalCompleted >= 1,
        currentVal: totalCompleted,
        targetVal: 1,
      },
      {
        id: 'badge_fate_pathfinder',
        tier: 'silver',
        tierLabel: 'SILVER TIER',
        bgGradient: 'linear-gradient(135deg, #0369a1 0%, #0284c7 50%, #38bdf8 100%)',
        icon: '🧭',
        title: 'Branch Pathfinder',
        desc: 'Discover at least 6 distinct branching endings across narratives in the story library.',
        unlocked: totalEndings >= 6,
        currentVal: totalEndings,
        targetVal: 6,
      },
      {
        id: 'badge_multiverse_master',
        tier: 'gold',
        tierLabel: 'GOLD TIER',
        bgGradient: 'linear-gradient(135deg, #b45309 0%, #f59e0b 50%, #fef08a 100%)',
        icon: '🏆',
        title: 'Master Chronicler',
        desc: 'Thoroughly complete at least 5 different branching stories from prologue to climax.',
        unlocked: totalCompleted >= 5,
        currentVal: totalCompleted,
        targetVal: 5,
      },
      {
        id: 'badge_temporal_guardian',
        tier: 'guardian',
        tierLabel: 'GUARDIAN TIER',
        bgGradient: 'linear-gradient(135deg, #064e3b 0%, #059669 50%, #6ee7b7 100%)',
        icon: '⏳',
        title: 'Temporal Weaver',
        desc: 'Use the Time-Warp Retreat 5 times to strategically rewind and explore alternate fates.',
        unlocked: usedRetreatCount >= 5,
        currentVal: usedRetreatCount,
        targetVal: 5,
      },
      {
        id: 'badge_knight_lore',
        tier: 'knight',
        tierLabel: 'KNIGHT TIER',
        bgGradient: 'linear-gradient(135deg, #4c1d95 0%, #7c3aed 50%, #c4b5fd 100%)',
        icon: '⚔️',
        title: 'Knight of Lore',
        desc: 'Contribute to the reading community: write 5 verified story reviews AND post 10 comments.',
        unlocked: reviewsCount >= 5 && commentsCount >= 10,
        currentVal: Math.min(reviewsCount, 5) + Math.min(commentsCount, 10),
        targetVal: 15,
      },
      {
        id: 'badge_apex_lorekeeper',
        tier: 'diamond',
        tierLabel: 'DIAMOND TIER',
        bgGradient: 'linear-gradient(135deg, #0369a1 0%, #0ea5e9 50%, #bae6fd 100%)',
        icon: '💎',
        title: 'Diamond Lorekeeper',
        desc: 'Accumulate 500+ Total Story XP through narrative traversals, secret endings, and community.',
        unlocked: xp >= 500,
        currentVal: xp,
        targetVal: 500,
      },
      {
        id: 'badge_story_architect',
        tier: 'legend',
        tierLabel: 'LEGEND TIER',
        bgGradient: 'linear-gradient(135deg, #831843 0%, #be185d 50%, #fbcfe8 100%)',
        icon: '👑',
        title: 'Story Architect',
        desc: 'Submit a community interactive story pitch and have it officially approved by System Admin.',
        unlocked: hasPitchedApproved,
        currentVal: hasPitchedApproved ? 1 : 0,
        targetVal: 1,
      },
      {
        id: 'badge_chronicle_streak',
        tier: 'annual',
        tierLabel: 'ANNUAL MEDAL',
        bgGradient: 'linear-gradient(135deg, #9f1239 0%, #e11d48 50%, #fecdd3 100%)',
        icon: '🔥',
        title: 'Chronicle 7-Day Streak',
        desc: 'Maintain an active story reading activity streak for 7 consecutive days.',
        unlocked: false,
        currentVal: 1,
        targetVal: 7,
      },
      {
        id: 'badge_50_days_streak',
        tier: 'mythic',
        tierLabel: 'ELITE STREAK',
        bgGradient: 'linear-gradient(135deg, #14532d 0%, #22c55e 50%, #bbf7d0 100%)',
        icon: '⚡',
        title: '50 Days Badge 2026',
        desc: 'The legendary endurance challenge: Maintain an active reading activity streak for 50 days in 2026.',
        unlocked: false,
        currentVal: 1,
        targetVal: 50,
      },
      {
        id: 'badge_grand_omniverse',
        tier: 'omni',
        tierLabel: 'ULTIMATE COMPLETIONIST',
        bgGradient: 'linear-gradient(135deg, #4c1d95 0%, #8b5cf6 50%, #ddd6fe 100%)',
        icon: '🌌',
        title: 'Grand Omniverse Master',
        desc: 'The pinnacle narrative feat: explore every single branching ending and complete all 5 stories.',
        unlocked: totalCompleted >= 5 && totalEndings >= 28,
        currentVal: totalEndings,
        targetVal: 28,
      },
    ],
    [totalCompleted, totalEndings, xp, usedRetreatCount, reviewsCount, commentsCount, hasPitchedApproved]
  )

  const unlockedBadges = badges.filter((b) => b.unlocked)
  const latestUnlocked = unlockedBadges.length > 0 ? unlockedBadges[unlockedBadges.length - 1] : null

  const filteredBadges = badges.filter((b) =>
    badgeFilter === 'all' ? true : badgeFilter === 'unlocked' ? b.unlocked : !b.unlocked
  )

  const unlockedCount = badges.filter((b) => b.unlocked).length

  const isImageAvatar =
    avatar && (avatar.startsWith('data:image/') || avatar.startsWith('http') || avatar.startsWith('/'))

  return (
    <div>
      <main className="profile-container">
        {/* Hero Profile Header Card */}
        <section className="profile-hero-card">
          <div className="profile-user-identity">
            <div
              className="profile-hero-avatar-wrap"
              style={{
                width: '90px',
                height: '90px',
                minWidth: '90px',
                minHeight: '90px',
                borderRadius: '50%',
                overflow: 'hidden',
                flexShrink: 0,
              }}
            >
              {isImageAvatar ? (
                <img
                  src={avatar}
                  alt="Avatar"
                  width={90}
                  height={90}
                  style={{ width: '90px', height: '90px', objectFit: 'cover', display: 'block' }}
                />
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

        {/* Main 2-Column Grid matching profile.html */}
        <div className="profile-layout-grid">
          {/* Column 1: Authentic LeetCode Badges Widget + Medallions Shelf */}
          <section className="badges-column-container" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="leetcode-authentic-card" onClick={() => setAllBadgesOpen(true)} style={{ cursor: 'pointer' }}>
              <div className="leetcode-card-header">
                <div>
                  <div className="leetcode-card-label">Badges</div>
                  <div className="leetcode-card-count">{unlockedCount}</div>
                </div>
                <button type="button" className="leetcode-card-arrow" aria-label="View all badges">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </button>
              </div>

              <div className="leetcode-medallion-showcase">
                {latestUnlocked ? (
                  <LeetCodeHexagonSvg badge={latestUnlocked} size={140} />
                ) : (
                  <div style={{ opacity: 0.45, filter: 'grayscale(1)', transform: 'scale(0.92)' }}>
                    <LeetCodeHexagonSvg badge={badges[0]} size={130} />
                  </div>
                )}
              </div>

              <div className="leetcode-card-footer">
                <div className="leetcode-recent-label">Most Recent Badge</div>
                <div className="leetcode-recent-title">
                  {latestUnlocked ? latestUnlocked.title : 'No Badges Earned Yet'}
                </div>
              </div>
            </div>

            {/* Clean Medallions Shelf matching profile.html */}
            <div className="neo-panel-card" style={{ padding: '22px' }}>
              <div className="neo-panel-header" style={{ marginBottom: '16px', paddingBottom: '12px' }}>
                <div>
                  <div className="neo-panel-kicker">COLLECTION</div>
                  <h3 className="neo-panel-title" style={{ fontSize: '19px' }}>Medallions Shelf</h3>
                </div>
                <div className="badges-filter-bar" style={{ flexWrap: 'wrap' }}>
                  {[
                    { id: 'all', label: `All (${badges.length})` },
                    { id: 'unlocked', label: '✨ Earned' },
                    { id: 'locked', label: '🔒 In Progress' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setBadgeFilter(f.id)}
                      className={`badge-filter-btn ${badgeFilter === f.id ? 'active' : ''}`}
                    >
                      {f.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="badge-filter-btn"
                    style={{ background: '#ffd731', color: '#000', fontWeight: 900 }}
                    onClick={() => setCelebrationBadge(latestUnlocked || badges[0])}
                  >
                    🎉 Celebration Demo
                  </button>
                </div>
              </div>

              <div className="badges-grid-clean">
                {filteredBadges.map((b) => (
                  <div
                    key={b.id}
                    className={`shelf-badge-card ${b.unlocked ? 'unlocked' : 'locked'}`}
                    onClick={() => setInspectBadge(b)}
                  >
                    <div
                      className="shelf-medallion-icon"
                      style={{ background: b.unlocked ? b.bgGradient : '#334155' }}
                    >
                      <span style={b.unlocked ? undefined : { filter: 'grayscale(1) opacity(0.35)' }}>
                        {b.icon}
                      </span>
                    </div>
                    <div className="shelf-badge-tier">{b.tierLabel}</div>
                    <div className="shelf-badge-title">{b.title}</div>
                    <div className={`shelf-badge-status ${b.unlocked ? 'unlocked' : 'locked'}`}>
                      {b.unlocked ? '✨ Earned' : `🔒 ${b.currentVal}/${b.targetVal}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Column 2: Customize Identity & Photo Upload Studio matching profile.html */}
          <section className="neo-panel-card customization-column">
            <div className="neo-panel-header">
              <div>
                <div className="neo-panel-kicker">PROFILE CUSTOMIZATION</div>
                <h2 className="neo-panel-title">🎨 Identity &amp; Avatar</h2>
              </div>
            </div>

            <form onSubmit={handleSaveProfile}>
              <div className="form-field-group">
                <label className="form-label">Profile Picture / Avatar</label>
                <div className="avatar-upload-hero-row">
                  <div className="edit-avatar-preview-wrap">
                    {isImageAvatar ? (
                      <img src={avatar} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <span>{avatar}</span>
                    )}
                  </div>
                  <div className="avatar-upload-actions">
                    <label htmlFor="avatarFileInput" className="upload-file-btn">
                      📁 Upload Photo
                    </label>
                    <input
                      id="avatarFileInput"
                      type="file"
                      accept="image/png, image/jpeg, image/webp"
                      onChange={handlePhotoUpload}
                      style={{ display: 'none' }}
                    />
                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', marginTop: '4px' }}>
                      JPG, PNG, or WEBP. Automatically saved to your account.
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: '14px' }}>
                  <div style={{ fontSize: '12px', fontWeight: 800, color: '#334155', marginBottom: '6px' }}>
                    Or Pick a Themed Character Preset:
                  </div>
                  <div className="avatar-selection-grid">
                    {AVATAR_PRESETS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setAvatar(emoji)}
                        className={`avatar-choice-btn ${avatar === emoji ? 'active' : ''}`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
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
                      className={`persona-chip-btn ${personaTitle === p ? 'active' : ''}`}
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

        {/* All Badges Collection Modal matching profile.js */}
        {allBadgesOpen && (
          <div className="badge-modal-overlay" onClick={() => setAllBadgesOpen(false)}>
            <div className="badge-modal-box collection-modal-box" onClick={(e) => e.stopPropagation()}>
              <button type="button" className="badge-modal-close" onClick={() => setAllBadgesOpen(false)}>
                &times;
              </button>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2.5px solid #000', paddingBottom: '14px', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 900, color: '#4f46e5', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                    COLLECTION SHOWCASE
                  </div>
                  <h2 style={{ margin: '2px 0 0', fontSize: '22px', fontWeight: 900, color: '#0f172a' }}>
                    🎖️ All Earned Badges ({unlockedCount})
                  </h2>
                </div>
              </div>

              <div className="collection-modal-grid">
                {badges.map((b) => (
                  <div
                    key={b.id}
                    className={`shelf-badge-card ${b.unlocked ? 'unlocked' : 'locked'}`}
                    onClick={() => {
                      setAllBadgesOpen(false)
                      setInspectBadge(b)
                    }}
                  >
                    <div className="shelf-medallion-icon" style={{ background: b.unlocked ? b.bgGradient : '#334155' }}>
                      <span style={b.unlocked ? undefined : { filter: 'grayscale(1) opacity(0.35)' }}>{b.icon}</span>
                    </div>
                    <div className="shelf-badge-tier">{b.tierLabel}</div>
                    <div className="shelf-badge-title">{b.title}</div>
                    <div style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569' }}>{b.desc}</div>
                    <div className={`shelf-badge-status ${b.unlocked ? 'unlocked' : 'locked'}`}>
                      {b.unlocked ? '✨ Earned' : `🔒 ${b.currentVal}/${b.targetVal}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Single Badge Inspection Modal */}
        {inspectBadge && (
          <div className="badge-modal-overlay" onClick={() => setInspectBadge(null)}>
            <div className="badge-modal-box" onClick={(e) => e.stopPropagation()}>
              <button type="button" className="badge-modal-close" onClick={() => setInspectBadge(null)}>
                &times;
              </button>
              <div className="badge-modal-medallion-wrap">
                <LeetCodeHexagonSvg badge={inspectBadge} size={135} />
              </div>
              <div className="badge-tier-ribbon" style={{ display: 'inline-block', marginBottom: '8px' }}>
                {inspectBadge.tierLabel}
              </div>
              <h2 style={{ fontSize: '22px', fontWeight: 900, marginBottom: '8px' }}>{inspectBadge.title}</h2>
              <p style={{ fontSize: '13.5px', fontWeight: 600, color: '#475569', marginBottom: '16px' }}>
                {inspectBadge.desc}
              </p>
              <div className="badge-progress-box">
                <div className="badge-progress-labels">
                  <span>{inspectBadge.unlocked ? '✨ Status: UNLOCKED' : '🔒 In Progress'}</span>
                  <span>
                    {Math.min(inspectBadge.currentVal, inspectBadge.targetVal)} / {inspectBadge.targetVal}
                  </span>
                </div>
                <div className="badge-progress-track">
                  <div
                    className="badge-progress-fill"
                    style={{
                      width: `${Math.min(100, Math.round((inspectBadge.currentVal / Math.max(1, inspectBadge.targetVal)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* LeetCode Badge Celebration Modal */}
        {celebrationBadge && (
          <div className="badge-modal-overlay" onClick={() => setCelebrationBadge(null)}>
            <div
              className="badge-modal-box"
              style={{ background: 'linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%)', color: '#fff' }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="badge-modal-close"
                style={{ color: '#fff', borderColor: '#fff' }}
                onClick={() => setCelebrationBadge(null)}
              >
                &times;
              </button>
              <div style={{ fontSize: '11px', fontWeight: 900, letterSpacing: '0.12em', color: '#ffd731', textTransform: 'uppercase', marginBottom: '12px' }}>
                🎉 ACHIEVEMENT CELEBRATION
              </div>
              <div className="badge-modal-medallion-wrap">
                <LeetCodeHexagonSvg badge={celebrationBadge} size={150} />
              </div>
              <h2 style={{ fontSize: '24px', fontWeight: 900, color: '#ffffff', margin: '10px 0 6px' }}>
                {celebrationBadge.title}
              </h2>
              <p style={{ fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '20px' }}>
                {celebrationBadge.desc}
              </p>
              <button
                type="button"
                onClick={() => setCelebrationBadge(null)}
                className="save-profile-btn"
                style={{ marginTop: 0 }}
              >
                ✨ Continue Exploring
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default ProfilePage
