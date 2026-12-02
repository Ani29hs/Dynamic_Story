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

  // Build 371-day reading activity from MongoDB StorySessions + localStorage fallback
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

  const isImageAvatar =
    avatar && (avatar.startsWith('data:image/') || avatar.startsWith('http') || avatar.startsWith('/'))

  return (
    <div className="min-h-screen bg-amber-50 pb-16">
      <main className="max-w-5xl mx-auto px-4 md:px-6 pt-8 space-y-8">
        {/* Hero Card */}
        <section className="bg-slate-900 text-white border-4 border-black rounded-3xl p-7 shadow-[8px_8px_0px_#000] flex flex-col md:flex-row items-center gap-6">
          <div className="w-24 h-24 rounded-full border-4 border-yellow-300 bg-yellow-300 flex items-center justify-center overflow-hidden text-4xl shrink-0">
            {isImageAvatar ? (
              <img src={avatar} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              avatar
            )}
          </div>
          <div className="flex-1 text-center md:text-left">
            <span className="inline-block bg-violet-500/30 border border-violet-400 rounded-full px-3 py-0.5 text-xs font-black text-violet-200 mb-2">
              🏷️ {personaTitle || 'Story Explorer'}
            </span>
            <h1 className="text-3xl font-black">{displayName || 'Reader'}</h1>
            <p className="text-sm text-slate-300 mt-1">{bio || 'No bio added yet.'}</p>
          </div>
          <div className="flex gap-3">
            <div className="bg-white/10 border-2 border-white/20 rounded-2xl px-4 py-3 text-center">
              <div className="text-xl font-black text-yellow-300">{xp}</div>
              <div className="text-[10px] font-black uppercase">XP</div>
            </div>
            <div className="bg-white/10 border-2 border-white/20 rounded-2xl px-4 py-3 text-center">
              <div className="text-xl font-black text-emerald-300">{totalEndings}</div>
              <div className="text-[10px] font-black uppercase">Endings</div>
            </div>
          </div>
        </section>

        {/* Reading Activity Skyline */}
        <SkylineCanvas data={activityData} endDate={todayStr} />

        {/* Badges + Customization Grid */}
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Badges */}
          <section className="bg-white border-4 border-black rounded-3xl p-6 shadow-[6px_6px_0px_#000]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <h2 className="text-xl font-black">🏅 Reader Badges</h2>
              <div className="flex gap-1.5">
                {['all', 'unlocked', 'locked'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setBadgeFilter(f)}
                    className={`px-3 py-1 rounded-full border-2 border-black text-xs font-black uppercase cursor-pointer ${
                      badgeFilter === f ? 'bg-yellow-300' : 'bg-white'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {filteredBadges.map((b) => (
                <div
                  key={b.id}
                  className={`p-4 border-2 border-black rounded-2xl ${
                    b.unlocked ? 'bg-emerald-100' : 'bg-slate-100 opacity-60'
                  }`}
                >
                  <div className="text-2xl mb-1">{b.icon}</div>
                  <div className="font-black text-sm">{b.title}</div>
                  <div className="text-xs font-semibold text-slate-600">{b.desc}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Customization Form */}
          <section className="bg-white border-4 border-black rounded-3xl p-6 shadow-[6px_6px_0px_#000]">
            <h2 className="text-xl font-black mb-4">🎨 Identity & Avatar</h2>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-black uppercase mb-2">Upload Photo or Pick Preset</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="block w-full text-xs font-bold mb-3"
                />
                <div className="flex flex-wrap gap-1.5">
                  {AVATAR_PRESETS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setAvatar(emoji)}
                      className={`w-9 h-9 rounded-xl border-2 border-black text-lg cursor-pointer ${
                        avatar === emoji ? 'bg-yellow-300 shadow-[2px_2px_0px_#000]' : 'bg-white'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase mb-1">Persona Tag</label>
                <input
                  type="text"
                  value={personaTitle}
                  onChange={(e) => setPersonaTitle(e.target.value)}
                  maxLength={40}
                  className="w-full px-3 py-2 border-2 border-black rounded-xl font-semibold mb-2"
                />
                <div className="flex flex-wrap gap-1.5">
                  {PERSONA_PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPersonaTitle(p)}
                      className="px-2.5 py-0.5 bg-slate-100 hover:bg-yellow-200 border border-black rounded-full text-[11px] font-bold cursor-pointer"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase mb-1">Display Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={50}
                  required
                  className="w-full px-3 py-2 border-2 border-black rounded-xl font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase mb-1">About Myself</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={300}
                  className="w-full px-3 py-2 border-2 border-black rounded-xl font-semibold"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 bg-yellow-300 hover:bg-yellow-400 border-2 border-black rounded-xl font-black shadow-[4px_4px_0px_#000] cursor-pointer"
              >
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
