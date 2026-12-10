import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axiosClient from '../api/axiosClient'
import { cachedGet, invalidateCache } from '../api/queryCache'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { calculateRatingStats } from '../utils/storyHelpers'
import ReviewsComments from '../components/ReviewsComments'
import FirstVisitWelcome from '../components/FirstVisitWelcome'
import StoryDeck from '../components/StoryDeck'
import StoryCollection from '../components/StoryCollection'
import '../styles/storyLibraryExperience.css'

const GENRE_OPTIONS = ['All', 'Fantasy', 'Cyberpunk', 'Mystery', 'Sci-Fi', 'Adventure', 'Horror', 'Romance', 'General']

const PITCH_SPARKS = [
  {
    label: '🔍 The Memory Merchant',
    title: 'The Memory Merchant',
    genre: 'Mystery',
    desc: 'In Neo-Venice, you run an antique shop trading memories bottled in crystal vials. When an anonymous client leaves behind a vial holding the final thoughts of an assassinated diplomat, every syndicate in the flooded city begins hunting your doorway.',
  },
  {
    label: '🩸 The Hollow Elevator',
    title: 'The Hollow Elevator',
    genre: 'Horror',
    desc: "An express freight elevator inside a 120-story research monolith malfunctions during a midnight blizzard. Instead of stopping at ground level, the floor counter keeps ticking into negative digits—descending into a frozen abyss that shouldn't exist.",
  },
  {
    label: '🚀 Oxygen Debt',
    title: 'Oxygen Debt',
    genre: 'Sci-Fi',
    desc: 'On a pressurized asteroid penal colony, every breath is taxed against your daily labor output. When a sabotage event cuts atmospheric supply in half, you and three inmates have sixty minutes to choose who gets the remaining rations.',
  },
  {
    label: '🔮 The Relic of Oakhaven',
    title: 'The Relic of Oakhaven',
    genre: 'Fantasy',
    desc: 'A disgraced royal cartographer finds a living parchment that draws maps of ruins before they are discovered. The ink points directly toward the cursed Sunken Sanctum beneath the capital, where ancient monarchs were sealed alive.',
  },
]

const PITCH_GENRES = [
  { value: 'Fantasy', icon: '🔮', bg: '#fff9db' },
  { value: 'Mystery', icon: '🔍', bg: '#f3e8ff' },
  { value: 'Horror', icon: '🩸', bg: '#ffe4e6' },
  { value: 'Adventure', icon: '⚔️', bg: '#dcfce7' },
  { value: 'Sci-Fi', icon: '🚀', bg: '#dbeafe' },
  { value: 'Cyberpunk', icon: '⚡', bg: '#cffafe' },
  { value: 'Romance', icon: '💌', bg: '#ffe4e6' },
  { value: 'General', icon: '📖', bg: '#f1f5f9' },
]

const getOnboardingStorageKey = (u) => `libraryOnboardingDone_${u?.id || u?.email || 'guest'}`
const getGuidanceStorageKey = (u) => `libraryGuidanceDismissed_${u?.id || u?.email || 'guest'}`

const hasCompletedOnboarding = (u) => {
  if (!u) return false
  if (u.hasCompletedLibraryOnboarding) return true
  try {
    return localStorage.getItem(getOnboardingStorageKey(u)) === 'true'
  } catch {
    return false
  }
}

const isGuidanceDismissed = (u) => {
  try {
    return localStorage.getItem(getGuidanceStorageKey(u)) === 'true'
  } catch {
    return false
  }
}

const StoriesPage = () => {
  const { user, updateUserState } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState('library')
  const [stories, setStories] = useState([])
  const [sessionByStoryMap, setSessionByStoryMap] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [libraryStage, setLibraryStage] = useState(() => (hasCompletedOnboarding(user) ? 'revealed' : 'welcome'))
  const [deckResetCount, setDeckResetCount] = useState(0)
  const [lineupActive, setLineupActive] = useState(false)
  const [showGuidance, setShowGuidance] = useState(() => !isGuidanceDismissed(user))
  const userInteractedRef = useRef(false)
  const replayingRef = useRef(false)

  const [search, setSearch] = useState('')
  const [genreFilter, setGenreFilter] = useState('All')
  const [selectedStory, setSelectedStory] = useState(null)
  const [modalTab, setModalTab] = useState('synopsis')

  const [pitchTitle, setPitchTitle] = useState('')
  const [pitchGenre, setPitchGenre] = useState('Fantasy')
  const [pitchDesc, setPitchDesc] = useState('')
  const [pitchSubmitting, setPitchSubmitting] = useState(false)
  const [pitchError, setPitchError] = useState('')

  const [myPitches, setMyPitches] = useState([])
  const [pitchesLoading, setPitchesLoading] = useState(false)

  const fetchStories = async (force = false) => {
    try {
      setLoading(true)
      setError('')

      const uid = user?.id || user?.name
      const requests = [
        cachedGet('/Stories?status=published&summary=true', { ttlMs: 45000, force }),
        uid
          ? cachedGet(`/reading-sessions?userId=${encodeURIComponent(uid)}`, { ttlMs: 30000, force })
          : Promise.resolve([]),
      ]

      const [storiesResult, sessionsResult] = await Promise.allSettled(requests)

      if (storiesResult.status === 'rejected') {
        throw storiesResult.reason
      }

      const rawStories = Array.isArray(storiesResult.value)
        ? storiesResult.value.filter((s) => s.status === 'published')
        : []

      // Deterministic ordering: newest createdAt first, then title tie-breaker
      const sortedStories = [...rawStories].sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0
        if (timeB !== timeA) return timeB - timeA
        return (a.title || '').localeCompare(b.title || '')
      })
      setStories(sortedStories)

      if (sessionsResult.status === 'fulfilled' && Array.isArray(sessionsResult.value)) {
        const nextMap = {}
        sessionsResult.value.forEach((sess) => {
          if (!sess?.storyId) return
          const key = String(sess.storyId)
          const existing = nextMap[key]
          const prevTime = existing?.updatedAt ? new Date(existing.updatedAt).getTime() : 0
          const currTime = sess.updatedAt ? new Date(sess.updatedAt).getTime() : 0
          if (!existing || currTime >= prevTime) {
            nextMap[key] = sess
          }
        })
        setSessionByStoryMap(nextMap)
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load stories')
    } finally {
      setLoading(false)
    }
  }

  const persistOnboardingCompletion = () => {
    try {
      localStorage.setItem(getOnboardingStorageKey(user), 'true')
    } catch {
      // ignore storage errors
    }

    if (user && !user.hasCompletedLibraryOnboarding) {
      updateUserState({ ...user, hasCompletedLibraryOnboarding: true })
      axiosClient.put('/profile', { hasCompletedLibraryOnboarding: true }).catch(() => {})
    }
  }

  useEffect(() => {
    if (!replayingRef.current && !userInteractedRef.current && hasCompletedOnboarding(user)) {
      setLibraryStage('revealed')
    }
  }, [user?.id, user?.hasCompletedLibraryOnboarding])

  const handleDiscoverStories = () => {
    userInteractedRef.current = true
    setLibraryStage('deck')
  }

  const handleStartLineup = () => {
    userInteractedRef.current = true
    replayingRef.current = false
    setLineupActive(true)
    setLibraryStage('revealed')
  }

  const handleLineupComplete = () => {
    setLineupActive(false)
    if (!isGuidanceDismissed(user) || showGuidance) {
      setShowGuidance(true)
    }
    persistOnboardingCompletion()
  }

  const handleViewAllDirectly = () => {
    userInteractedRef.current = true
    replayingRef.current = false
    setLineupActive(false)
    setLibraryStage('revealed')
    persistOnboardingCompletion()
  }

  const handleDismissGuidance = () => {
    setShowGuidance(false)
    try {
      localStorage.setItem(getGuidanceStorageKey(user), 'true')
    } catch {
      // ignore
    }
  }

  const handleReplayPack = () => {
    userInteractedRef.current = true
    replayingRef.current = true
    setActiveTab('library')
    setLineupActive(false)
    setSearch('')
    setGenreFilter('All')
    setDeckResetCount((c) => c + 1)
    setLibraryStage('deck')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleReplayWelcome = () => {
    userInteractedRef.current = true
    replayingRef.current = true
    setActiveTab('library')
    setLineupActive(false)
    setSearch('')
    setGenreFilter('All')
    setShowGuidance(true)
    setDeckResetCount((c) => c + 1)
    setLibraryStage('welcome')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const fetchMyPitches = async (force = false) => {
    try {
      setPitchesLoading(true)
      const data = await cachedGet('/ReaderStories', { ttlMs: 30000, force })
      setMyPitches(Array.isArray(data) ? data : [])
    } catch {
      setMyPitches([])
    } finally {
      setPitchesLoading(false)
    }
  }

  useEffect(() => {
    fetchStories()
  }, [])

  useEffect(() => {
    if (activeTab === 'mypitches') {
      fetchMyPitches()
    }
  }, [activeTab])

  const wordCount = pitchDesc.trim().split(/\s+/).filter(Boolean).length

  const handleSubmitPitch = async (e) => {
    e.preventDefault()
    setPitchError('')

    if (!pitchTitle.trim() || !pitchGenre.trim() || !pitchDesc.trim()) {
      setPitchError('Please fill in all fields before submitting.')
      return
    }
    if (wordCount < 30) {
      setPitchError(
        `Your pitch description must be at least 30 words long! (Currently ${wordCount}/30 words — add ${30 - wordCount} more words).`
      )
      return
    }

    try {
      setPitchSubmitting(true)
      const res = await axiosClient.post('/ReaderStories', {
        title: pitchTitle.trim(),
        genre: pitchGenre.trim(),
        description: pitchDesc.trim(),
        submittedBy: user?.name || 'Reader',
        submittedById: user?.id || null,
        authorName: user?.name || 'Reader',
        authorId: user?.id || null,
        status: 'pending',
      })

      const data = res.data || {}
      if (data.xpAwarded && data.xpAwarded > 0) {
        updateUserState({ ...user, xp: data.newXp ?? (user?.xp || 100) + data.xpAwarded })
        showToast('PITCH SUBMITTED! 📝', `Pitch sent for review! +${data.xpAwarded} XP earned (monthly bonus)! ⭐`, '🎉')
      } else {
        showToast('PITCH SUBMITTED! 📝', 'Your story pitch has been sent to the admin for review!', '📝')
      }

      invalidateCache('/ReaderStories')
      setPitchTitle('')
      setPitchDesc('')
      setActiveTab('mypitches')
    } catch (err) {
      setPitchError(err.response?.data?.error || err.response?.data?.message || 'Failed to submit pitch.')
    } finally {
      setPitchSubmitting(false)
    }
  }

  const handleDeletePitch = async (pitchId) => {
    if (!window.confirm('Are you sure you want to delete this pitch?')) return
    try {
      await axiosClient.delete(`/ReaderStories/${pitchId}`)
      invalidateCache('/ReaderStories')
      setMyPitches((prev) => prev.filter((p) => p.id !== pitchId))
      showToast('PITCH DELETED', 'Your story pitch was removed.', '🗑️')
    } catch {
      showToast('DELETE FAILED', 'Could not delete pitch.', '⚠️')
    }
  }

  const unlockedEndingsMap = user?.unlockedEndings || {}
  const isLibraryRevealed = libraryStage === 'revealed'
  const showEmptyFallback = !loading && !error && stories.length === 0
  const isFiltered = Boolean(search.trim() || genreFilter !== 'All')
  const filteredStories = useMemo(() => {
    const q = search.trim().toLowerCase()
    return stories.filter((story) => {
      const matchesSearch =
        !q ||
        (story.title || '').toLowerCase().includes(q) ||
        (story.author || '').toLowerCase().includes(q)
      const matchesGenre =
        genreFilter === 'All' || (story.genre || '').toLowerCase() === genreFilter.toLowerCase()
      return matchesSearch && matchesGenre
    })
  }, [stories, search, genreFilter])

  return (
    <div>
      <main className="reader-container">
        {/* View Toggle Tabs + Search & Filter Bar (Single Row like stories.html) */}
        <div
          style={{
            display: 'flex',
            gap: '12px',
            marginBottom: '32px',
            borderBottom: '3px solid #000',
            paddingBottom: '24px',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div className="tab-nav" id="readerNavGroup">
            {[
              { id: 'library', icon: '📚', label: 'Story Library' },
              { id: 'pitch', icon: '🍊', label: 'Submit a Pitch' },
              { id: 'mypitches', icon: '📋', label: 'My Pitches' },
              { id: 'gallery', icon: '🏆', label: 'Endings Gallery' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`tab-pill ${activeTab === tab.id ? 'tab-active' : ''}`}
                aria-pressed={activeTab === tab.id}
              >
                <span className="tab-pill__icon">{tab.icon}</span> {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'library' && isLibraryRevealed && !lineupActive && !showEmptyFallback && (
            <div id="libraryControls" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by title or author..."
                  style={{
                    padding: '12px 20px 12px 42px',
                    border: '2px solid #000',
                    borderRadius: '100px',
                    fontFamily: 'var(--font-ui)',
                    fontWeight: 700,
                    fontSize: '14px',
                    boxShadow: '3px 3px 0px #000',
                    outline: 'none',
                    width: '240px',
                    background: '#fff',
                  }}
                />
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', opacity: 0.6 }}
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </div>
              <select
                value={genreFilter}
                onChange={(e) => setGenreFilter(e.target.value)}
                style={{
                  padding: '12px 20px',
                  border: '2px solid #000',
                  borderRadius: '100px',
                  fontFamily: 'var(--font-ui)',
                  fontWeight: 800,
                  fontSize: '14px',
                  boxShadow: '3px 3px 0px #000',
                  outline: 'none',
                  background: '#fff',
                  cursor: 'pointer',
                }}
              >
                {GENRE_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g === 'All' ? 'All Genres' : g}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* TAB 1: STORY LIBRARY EXPERIENCE */}
        {activeTab === 'library' && (
          <div className="sl-experience-shell">
            {showEmptyFallback ? (
              <StoryCollection
                stories={[]}
                totalStoriesCount={0}
                isFiltered={false}
                loading={false}
                error=""
                unlockedEndingsMap={unlockedEndingsMap}
                sessionByStoryMap={sessionByStoryMap}
                onRetry={() => fetchStories(true)}
                onReplayPack={handleReplayPack}
                onReplayWelcome={handleReplayWelcome}
              />
            ) : libraryStage === 'welcome' ? (
              <FirstVisitWelcome
                userName={user?.name}
                storiesCount={stories.length}
                loading={loading}
                onDiscover={handleDiscoverStories}
                onSkipToLibrary={handleViewAllDirectly}
              />
            ) : libraryStage === 'deck' ? (
              <StoryDeck
                key={`story-deck-${deckResetCount}`}
                stories={stories}
                loading={loading}
                onStartLineup={handleStartLineup}
                onViewAllStories={handleViewAllDirectly}
                onReplayWelcome={handleReplayWelcome}
              />
            ) : (
              <StoryCollection
                stories={filteredStories}
                totalStoriesCount={stories.length}
                isFiltered={isFiltered}
                loading={loading}
                error={error}
                unlockedEndingsMap={unlockedEndingsMap}
                sessionByStoryMap={sessionByStoryMap}
                lineupActive={lineupActive}
                onLineupComplete={handleLineupComplete}
                showGuidance={showGuidance}
                onDismissGuidance={handleDismissGuidance}
                onResetFilters={() => {
                  setSearch('')
                  setGenreFilter('All')
                }}
                onRetry={() => fetchStories(true)}
                onSelectStory={(story) => {
                  setModalTab('synopsis')
                  setSelectedStory(story)
                }}
                onExploreStory={(story) => navigate(`/play/${encodeURIComponent(story.id)}`)}
                onReplayPack={handleReplayPack}
                onReplayWelcome={handleReplayWelcome}
              />
            )}
          </div>
        )}

        {/* TAB 2: SUBMIT PITCH STUDIO (matches stories.html lines 105-289) */}
        {activeTab === 'pitch' && (
          <div id="viewPitch">
            <div className="pitch-studio-container">
              <div className="pitch-studio-header">
                <div className="pitch-header-left">
                  <div className="pitch-subbadge">
                    <span>⚡ STORY INCUBATOR</span>
                    <span>•</span>
                    <span>COMMUNITY CREATORS</span>
                  </div>
                  <h1 className="pitch-main-title">PITCH YOUR UNIVERSE</h1>
                  <p className="pitch-subtitle">
                    Draft an interactive branching tale. When approved by editors, your concept will be forged into a
                    playable story in the library.
                  </p>
                </div>

                <div className="pitch-bounty-badge">
                  <span className="pitch-bounty-icon">⭐</span>
                  <div>
                    <div className="pitch-bounty-title">+20 XP BOUNTY</div>
                    <div className="pitch-bounty-sub">Author credit on release</div>
                  </div>
                </div>
              </div>

              <div className="pitch-sparks-banner">
                <div className="pitch-sparks-label">
                  <span>💡</span>
                  <span>Need Inspiration? Click a Premise Spark:</span>
                </div>
                <div className="pitch-sparks-chips">
                  {PITCH_SPARKS.map((spark) => (
                    <button
                      key={spark.title}
                      type="button"
                      className="pitch-spark-btn"
                      onClick={() => {
                        setPitchTitle(spark.title)
                        setPitchGenre(spark.genre)
                        setPitchDesc(spark.desc)
                        setPitchError('')
                      }}
                    >
                      <span>{spark.label}</span>
                      <span style={{ opacity: 0.5 }}>→</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pitch-studio-grid">
                <form className="pitch-deck-card" onSubmit={handleSubmitPitch}>
                  {pitchError && (
                    <div
                      style={{
                        background: '#fff0f0',
                        border: '2.5px solid #dc2626',
                        borderRadius: '14px',
                        padding: '14px 18px',
                        fontWeight: 800,
                        color: '#b91c1c',
                        fontSize: '14px',
                        boxShadow: '3px 3px 0px #dc2626',
                      }}
                    >
                      ⚠️ {pitchError}
                    </div>
                  )}

                  <div className="pitch-field-group">
                    <div className="pitch-field-label-row">
                      <label htmlFor="pitchTitle" className="pitch-field-label">
                        STORY TITLE *
                      </label>
                      <span className="pitch-input-counter">{pitchTitle.length} / 80 chars</span>
                    </div>
                    <input
                      id="pitchTitle"
                      type="text"
                      maxLength={80}
                      value={pitchTitle}
                      onChange={(e) => setPitchTitle(e.target.value)}
                      placeholder="e.g. The Last Oracle of Ashveil"
                      className="pitch-text-input"
                    />
                  </div>

                  <div className="pitch-field-group">
                    <label className="pitch-field-label">SELECT GENRE *</label>
                    <div className="pitch-genre-matrix">
                      {PITCH_GENRES.map((g) => {
                        const isSelected = pitchGenre.toLowerCase() === g.value.toLowerCase()
                        return (
                          <button
                            key={g.value}
                            type="button"
                            className={`pitch-genre-card ${isSelected ? 'pitch-genre-selected' : ''}`}
                            style={isSelected ? { background: g.bg } : undefined}
                            onClick={() => setPitchGenre(g.value)}
                          >
                            <span>{g.icon}</span>
                            <span>{g.value}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="pitch-textarea-wrap">
                    <div className="pitch-field-label-row">
                      <label htmlFor="pitchDescription" className="pitch-field-label">
                        PITCH CONCEPT &amp; DILEMMA *
                      </label>
                      <span className={`pitch-meter-badge ${wordCount >= 30 ? 'meter-ready' : 'meter-short'}`}>
                        {wordCount} / 30 words min
                      </span>
                    </div>
                    <textarea
                      id="pitchDescription"
                      rows={6}
                      maxLength={800}
                      value={pitchDesc}
                      onChange={(e) => setPitchDesc(e.target.value)}
                      placeholder="Paint the picture — who is the protagonist, what world are they in, and what impossible branching dilemma do they face? (Minimum 30 words required)"
                      className="pitch-textarea"
                    />
                    <div className="pitch-meter-wrapper">
                      <div className="pitch-meter-track">
                        <div
                          className="pitch-meter-fill"
                          style={{
                            width: `${Math.min(100, Math.round((wordCount / 30) * 100))}%`,
                            background: wordCount >= 30 ? '#16a34a' : '#f59e0b',
                          }}
                        />
                      </div>
                      <div className="pitch-meter-status">
                        <span style={{ color: '#6b7280', fontSize: '11.5px' }}>
                          {wordCount >= 30
                            ? 'Ready for editor review!'
                            : `Need ${30 - wordCount} more words for editor review`}
                        </span>
                        <span style={{ color: '#111827', fontWeight: 900 }}>{wordCount} words</span>
                      </div>
                    </div>
                  </div>

                  <button type="submit" disabled={pitchSubmitting} className="pitch-submit-action">
                    <span className="shimmer-sweep-light" />
                    <span>{pitchSubmitting ? 'TRANSMITTING...' : '🚀 TRANSMIT PITCH TO EDITORS →'}</span>
                  </button>

                  <div className="pitch-editorial-tips">
                    <div className="pitch-tips-title">
                      <span>🎯</span>
                      <span>3 Keys to Editorial Approval</span>
                    </div>
                    <div className="pitch-tip-item">
                      <span className="pitch-tip-num">1</span>
                      <span>
                        <strong>A True Crossroads:</strong> Give the protagonist a genuine moral or survival dilemma with no easy answer.
                      </span>
                    </div>
                    <div className="pitch-tip-item">
                      <span className="pitch-tip-num">2</span>
                      <span>
                        <strong>Atmospheric Setting:</strong> Anchor your scene with vivid sights, sounds, or physical tension.
                      </span>
                    </div>
                    <div className="pitch-tip-item">
                      <span className="pitch-tip-num">3</span>
                      <span>
                        <strong>Branching Potential:</strong> Provide enough seed ideas for at least 2 distinct ending paths.
                      </span>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: MY PITCHES (matches stories.html lines 292-303) */}
        {activeTab === 'mypitches' && (
          <div id="viewMyPitches" style={{ maxWidth: '800px', margin: '0 auto', padding: '10px 0' }}>
            <div style={{ marginBottom: '28px', textAlign: 'center' }}>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '36px', margin: '0 0 8px' }}>📋 MY PITCHES</h1>
              <p style={{ fontWeight: 700, color: '#555', fontSize: '15px' }}>
                Track all your submitted story ideas and see admin feedback.
              </p>
            </div>

            {pitchesLoading ? (
              <p style={{ fontWeight: 700, color: '#888' }}>Loading your pitches...</p>
            ) : myPitches.length === 0 ? (
              <div style={{ border: '3px dashed #000', borderRadius: '24px', padding: '48px', textAlign: 'center', background: '#fff', boxShadow: '6px 6px 0 #000' }}>
                <h2 style={{ fontFamily: 'var(--font-display)' }}>NO PITCHES YET</h2>
                <p style={{ fontWeight: 700, color: '#555', marginBottom: '16px' }}>
                  You haven&apos;t submitted any story pitches yet.
                </p>
                <button type="button" className="primary-btn" onClick={() => setActiveTab('pitch')}>
                  ✍️ Submit Your First Pitch
                </button>
              </div>
            ) : (
              <div id="myPitchesContainer" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {myPitches.map((p) => {
                  const statusBg =
                    p.status === 'approved' ? '#dcfce7' : p.status === 'rejected' ? '#fee2e2' : '#fef3c7'
                  return (
                    <div
                      key={p.id}
                      style={{
                        background: '#fff',
                        border: '3px solid #000',
                        borderRadius: '20px',
                        padding: '22px',
                        boxShadow: '5px 5px 0 #000',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <span className="badge-genre">{(p.genre || 'General').toUpperCase()}</span>
                          <span
                            style={{
                              background: statusBg,
                              border: '2px solid #000',
                              borderRadius: '100px',
                              padding: '2px 12px',
                              fontSize: '12px',
                              fontWeight: 800,
                              textTransform: 'uppercase',
                            }}
                          >
                            {p.status || 'pending'}
                          </span>
                        </div>
                        <button type="button" className="secondary-btn" onClick={() => handleDeletePitch(p.id)}>
                          🗑️ Delete Pitch
                        </button>
                      </div>
                      <h3 style={{ fontSize: '20px', fontWeight: 900, marginBottom: '6px' }}>{p.title}</h3>
                      <p style={{ fontSize: '14px', color: '#334155', marginBottom: '12px' }}>{p.description}</p>
                      <div style={{ background: '#f8fafc', border: '2px solid #000', borderRadius: '12px', padding: '10px 14px', fontSize: '13px', fontWeight: 700 }}>
                        Admin Feedback: {p.adminComment || 'Awaiting review...'}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: ENDINGS TROPHY ROOM (matches reader.js lines 1995-2100) */}
        {activeTab === 'gallery' && (() => {
          let totalEndingsCount = 0
          let totalUnlockedCount = 0
          stories.forEach((st) => {
            const ends = (Array.isArray(st.nodes) ? st.nodes : []).filter((n) => n.isEnding)
            totalEndingsCount += Math.max(ends.length, 1)
            totalUnlockedCount += (unlockedEndingsMap[st.id] || []).length
          })
          const totalPercent = totalEndingsCount > 0 ? Math.round((totalUnlockedCount / totalEndingsCount) * 100) : 0

          return (
            <div id="viewGallery" style={{ maxWidth: '1080px', margin: '0 auto', padding: '10px 0' }}>
              <div className="trophy-stats-banner" id="trophyStatsBanner">
                <div>
                  <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '36px', margin: '0 0 6px', color: '#000' }}>
                    🏆 ENDINGS TROPHY ROOM
                  </h1>
                  <p style={{ fontWeight: 700, color: '#000', fontSize: '15px', margin: 0 }}>
                    Discover all branching story fates, unlock secret endings, and track your achievements!
                  </p>
                </div>
                <div id="trophyGlobalStats" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  <div style={{ background: '#ffffff', border: '2.5px solid #000', borderRadius: '100px', padding: '8px 20px', fontWeight: 900, fontSize: '14px', boxShadow: '3px 3px 0px #000' }}>
                    🏆 <strong>{totalUnlockedCount} / {totalEndingsCount}</strong> ENDINGS UNLOCKED
                  </div>
                  <div style={{ background: '#ffffff', border: '2.5px solid #000', borderRadius: '100px', padding: '8px 20px', fontWeight: 900, fontSize: '14px', boxShadow: '3px 3px 0px #000' }}>
                    📚 <strong>{stories.length}</strong> STORIES IN TROPHY HALL
                  </div>
                  <div style={{ background: '#ffffff', border: '2.5px solid #000', borderRadius: '100px', padding: '8px 20px', fontWeight: 900, fontSize: '14px', boxShadow: '3px 3px 0px #000' }}>
                    🎯 <strong>{totalPercent}%</strong> OVERALL DISCOVERY
                  </div>
                </div>
              </div>

              <div id="globalEndingsContainer" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                {stories.map((story) => {
                  const rawEnds = (Array.isArray(story.nodes) ? story.nodes : []).filter((n) => n.isEnding)
                  const endings =
                    rawEnds.length > 0
                      ? rawEnds
                      : [{ id: 'default_end', title: 'Story Ending', isEnding: true, endingType: 'good', text: 'Final outcome achieved.' }]
                  const unlockedIds = unlockedEndingsMap[story.id] || []
                  const storyPercent = Math.round((unlockedIds.length / endings.length) * 100)

                  return (
                    <div
                      key={story.id}
                      style={{
                        background: '#ffffff',
                        border: '3px solid #000',
                        borderRadius: '24px',
                        padding: '24px 28px',
                        boxShadow: '6px 6px 0px #000',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', borderBottom: '2px solid #000', paddingBottom: '16px', marginBottom: '20px' }}>
                        <div>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '4px' }}>
                            <span className="badge-genre">{(story.genre || 'General').toUpperCase()}</span>
                            <span style={{ fontWeight: 900, fontSize: '13px', color: '#64748b' }}>
                              🏆 {unlockedIds.length} / {endings.length} Endings Discovered ({storyPercent}%)
                            </span>
                          </div>
                          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '26px', margin: 0, textTransform: 'uppercase' }}>
                            {story.title}
                          </h2>
                        </div>
                        <button
                          type="button"
                          className="primary-btn"
                          style={{ width: 'auto', padding: '10px 20px', fontSize: '13px' }}
                          onClick={() => {
                            setModalTab('endings')
                            setSelectedStory(story)
                          }}
                        >
                          🏆 OPEN STORY SHOWCASE
                        </button>
                      </div>

                      <div className="endings-grid">
                        {endings.map((end, idx) => {
                          const isUnlocked = unlockedIds.includes(end.id)
                          const endType = (end.endingType || 'good').toLowerCase()
                          const badgeClass =
                            endType === 'good'
                              ? 'badge-good'
                              : endType === 'bad'
                                ? 'badge-bad'
                                : endType === 'secret'
                                  ? 'badge-secret'
                                  : 'badge-neutral'
                          const emoji =
                            endType === 'good' ? '🏆' : endType === 'bad' ? '💀' : endType === 'secret' ? '✨' : '⚖️'

                          if (isUnlocked) {
                            return (
                              <div key={end.id} className={`ending-gallery-card unlocked-${endType}`}>
                                <div>
                                  <div className={`ending-type-badge ${badgeClass}`}>
                                    {emoji} {endType.toUpperCase()} ENDING #{idx + 1}
                                  </div>
                                  <h3 className="ending-card-title">{end.title || `Ending #${idx + 1}`}</h3>
                                  <p className="ending-card-desc">
                                    &ldquo;{end.text ? `${end.text.slice(0, 110)}...` : 'Fate achieved.'}&rdquo;
                                  </p>
                                </div>
                                <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1.5px solid #000', paddingTop: '10px' }}>
                                  <span style={{ fontWeight: 900, fontSize: '11px', color: '#166534' }}>🔓 UNLOCKED</span>
                                  <button
                                    type="button"
                                    className="secondary-btn"
                                    style={{ padding: '6px 14px', fontSize: '11px' }}
                                    onClick={() => navigate(`/play/${encodeURIComponent(story.id)}`)}
                                  >
                                    ▶ REPLAY PATH
                                  </button>
                                </div>
                              </div>
                            )
                          }

                          const clueText =
                            end.endingTeaser ||
                            `Make alternative decisions at key story choices to discover this ${endType} ending.`
                          return (
                            <div key={end.id} className="ending-gallery-card locked">
                              <div>
                                <div className="ending-type-badge badge-locked">🔒 LOCKED ENDING #{idx + 1}</div>
                                <h3 className="ending-card-title locked-blur-teaser">Hidden Fate #{idx + 1}</h3>
                                <p className="ending-card-desc">
                                  💡 <strong>Clue:</strong> {clueText}
                                </p>
                              </div>
                              <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1.5px solid #475569', paddingTop: '10px' }}>
                                <span style={{ fontWeight: 800, fontSize: '11px', color: '#94a3b8' }}>🔒 LOCKED</span>
                                <button
                                  type="button"
                                  className="primary-btn"
                                  style={{ padding: '6px 14px', fontSize: '11px', background: '#ffde59', color: '#000' }}
                                  onClick={() => navigate(`/play/${encodeURIComponent(story.id)}`)}
                                >
                                  🚀 HUNT ENDING
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })()}
      </main>

      {/* STORY DETAIL MODAL (matches reader.js lines 750-889 3-tab showcase) */}
      {selectedStory && (() => {
        const nodes = Array.isArray(selectedStory.nodes) ? selectedStory.nodes : []
        const rawEndings = nodes.filter((n) => n.isEnding)
        const endingNodes =
          rawEndings.length > 0
            ? rawEndings
            : [{ id: 'default_end', title: 'Story Ending', isEnding: true, endingType: 'good', text: 'Final outcome achieved.' }]
        const unlockedList = unlockedEndingsMap[selectedStory.id] || []
        const unlockedCount = unlockedList.length
        const totalEndings = endingNodes.length

        return (
          <div className="story-detail-modal-overlay" onClick={() => setSelectedStory(null)}>
            <div className="story-detail-card" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '90vh', overflowY: 'auto' }}>
              <div className="modal-tabs-header">
                <div className="modal-tabs-group">
                  <button
                    type="button"
                    className={`tab-pill ${modalTab === 'synopsis' ? 'tab-active' : ''}`}
                    onClick={() => setModalTab('synopsis')}
                  >
                    📖 Story Synopsis
                  </button>
                  <button
                    type="button"
                    className={`tab-pill ${modalTab === 'endings' ? 'tab-active' : ''}`}
                    onClick={() => setModalTab('endings')}
                  >
                    🏆 Endings Showcase ({unlockedCount}/{totalEndings})
                  </button>
                  <button
                    type="button"
                    className={`tab-pill ${modalTab === 'community' ? 'tab-active' : ''}`}
                    onClick={() => setModalTab('community')}
                  >
                    💬 Reviews &amp; Comments
                  </button>
                </div>
                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={() => setSelectedStory(null)}
                  aria-label="Close details modal"
                >
                  &times;
                </button>
              </div>

              {modalTab === 'synopsis' && (
                <>
                  <img
                    className="detail-cover-img"
                    src={
                      selectedStory.imageURL ||
                      selectedStory.coverImage ||
                      'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80'
                    }
                    alt={selectedStory.title}
                  />
                  <div className="detail-main-info">
                    <div>
                      <div className="detail-badges-row">
                        <span className="badge-genre">{(selectedStory.genre || 'General').toUpperCase()}</span>
                        <span className="badge-status status-published">PUBLISHED</span>
                        <span
                          className="badge-rating"
                          style={{
                            background: '#FFDE59',
                            color: '#000',
                            border: '2px solid #000',
                            borderRadius: '100px',
                            padding: '4px 12px',
                            fontWeight: 800,
                            fontSize: '11px',
                            boxShadow: '2px 2px 0px #000',
                          }}
                        >
                          {calculateRatingStats(selectedStory).display}
                        </span>
                      </div>

                      <h1 className="detail-title">{selectedStory.title}</h1>
                      <div className="detail-author">✍️ By {(selectedStory.author || 'ADMIN').toUpperCase()}</div>
                      <div className="detail-description-box">
                        {selectedStory.description ||
                          'Immerse yourself in a dynamic choose-your-own-adventure experience where your choices determine the story.'}
                      </div>
                    </div>

                    <div>
                      <div className="detail-stats-grid">
                        <div className="detail-stat-box yellow">
                          <div className="detail-stat-num">{selectedStory.sceneCount ?? nodes.length}</div>
                          <div className="detail-stat-label">SCENES / NODES</div>
                        </div>
                        <div className="detail-stat-box green">
                          <div className="detail-stat-num">{totalEndings}</div>
                          <div className="detail-stat-label">
                            ENDINGS UNLOCKED ({unlockedCount}/{totalEndings}) 🏆
                          </div>
                        </div>
                      </div>

                      <div className="detail-actions-row">
                        <button
                          type="button"
                          className="enter-world-btn"
                          onClick={() => navigate(`/play/${encodeURIComponent(selectedStory.id)}`)}
                        >
                          ⚡ BEGIN STORY EXPERIENCE →
                        </button>
                        <button type="button" className="secondary-btn" onClick={() => setModalTab('endings')}>
                          🏆 VIEW ENDINGS SHOWCASE ({unlockedCount}/{totalEndings})
                        </button>
                        <button
                          type="button"
                          className="secondary-btn"
                          style={{ background: '#fff8db' }}
                          onClick={() => setModalTab('community')}
                        >
                          💬 REVIEWS &amp; COMMENTS
                        </button>
                        <button type="button" className="back-library-btn" onClick={() => setSelectedStory(null)}>
                          ← Back to Library
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {modalTab === 'endings' && (
                <div style={{ gridColumn: '1 / -1' }}>
                  <div
                    style={{
                      background: '#f8fafc',
                      border: '2.5px solid #000',
                      borderRadius: '18px',
                      padding: '18px 24px',
                      marginBottom: '20px',
                      boxShadow: '4px 4px 0px #000',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', margin: '0 0 4px', textTransform: 'uppercase' }}>
                        {selectedStory.title} — ENDINGS GALLERY
                      </h2>
                      <div style={{ fontWeight: 700, fontSize: '13.5px', color: '#475569' }}>
                        You have unlocked <strong>{unlockedCount}</strong> of <strong>{totalEndings}</strong> branching endings (
                        {Math.round((unlockedCount / totalEndings) * 100)}% complete)
                      </div>
                    </div>
                    <button
                      type="button"
                      className="primary-btn"
                      style={{ width: 'auto', padding: '10px 20px', fontSize: '13px' }}
                      onClick={() => navigate(`/play/${encodeURIComponent(selectedStory.id)}`)}
                    >
                      ⚡ PLAY STORY NOW
                    </button>
                  </div>

                  <div className="endings-grid">
                    {endingNodes.map((node, index) => {
                      const isUnlocked = unlockedList.includes(node.id)
                      const endType = (node.endingType || 'good').toLowerCase()
                      const badgeClass =
                        endType === 'good'
                          ? 'badge-good'
                          : endType === 'bad'
                            ? 'badge-bad'
                            : endType === 'secret'
                              ? 'badge-secret'
                              : 'badge-neutral'
                      const emoji =
                        endType === 'good' ? '🏆' : endType === 'bad' ? '💀' : endType === 'secret' ? '✨' : '⚖️'

                      if (isUnlocked) {
                        return (
                          <div key={node.id} className={`ending-gallery-card unlocked-${endType}`}>
                            <div>
                              <div className={`ending-type-badge ${badgeClass}`}>
                                {emoji} {endType.toUpperCase()} ENDING #{index + 1}
                              </div>
                              <h3 className="ending-card-title">{node.title || `Ending #${index + 1}`}</h3>
                              <p className="ending-card-desc">
                                &ldquo;{node.text ? `${node.text.slice(0, 110)}...` : 'Fate achieved.'}&rdquo;
                              </p>
                            </div>
                            <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1.5px solid #000', paddingTop: '10px' }}>
                              <span style={{ fontWeight: 900, fontSize: '11px', color: '#166534' }}>🔓 UNLOCKED</span>
                              <button
                                type="button"
                                className="secondary-btn"
                                style={{ padding: '6px 14px', fontSize: '11px' }}
                                onClick={() => navigate(`/play/${encodeURIComponent(selectedStory.id)}`)}
                              >
                                ▶ REPLAY PATH
                              </button>
                            </div>
                          </div>
                        )
                      }

                      const clueText =
                        node.endingTeaser ||
                        `Make alternative decisions at key story choices to discover this ${endType} ending.`
                      return (
                        <div key={node.id} className="ending-gallery-card locked">
                          <div>
                            <div className="ending-type-badge badge-locked">🔒 LOCKED ENDING #{index + 1}</div>
                            <h3 className="ending-card-title locked-blur-teaser">Hidden Fate #{index + 1}</h3>
                            <p className="ending-card-desc">
                              💡 <strong>Clue:</strong> {clueText}
                            </p>
                          </div>
                          <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1.5px solid #475569', paddingTop: '10px' }}>
                            <span style={{ fontWeight: 800, fontSize: '11px', color: '#94a3b8' }}>🔒 LOCKED</span>
                            <button
                              type="button"
                              className="primary-btn"
                              style={{ padding: '6px 14px', fontSize: '11px', background: '#ffde59', color: '#000' }}
                              onClick={() => navigate(`/play/${encodeURIComponent(selectedStory.id)}`)}
                            >
                              🚀 HUNT ENDING
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {modalTab === 'community' && (
                <div style={{ gridColumn: '1 / -1', width: '100%' }}>
                  <ReviewsComments storyId={selectedStory.id} />
                </div>
              )}
            </div>
          </div>
        )
      })()}
    </div>
  )
}

export default StoriesPage
