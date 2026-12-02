import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axiosClient from '../api/axiosClient'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { calculateRatingStats } from '../utils/storyHelpers'
import ReviewsComments from '../components/ReviewsComments'
import '../styles/legacy/reader.css'
import '../styles/legacy/components21st.css'

const GENRE_OPTIONS = ['All', 'Fantasy', 'Sci-Fi', 'Mystery', 'Horror', 'Adventure', 'Romance', 'Thriller']

const StoriesPage = () => {
  const { user, updateUserState } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState('library')
  const [stories, setStories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [genreFilter, setGenreFilter] = useState('All')
  const [selectedStory, setSelectedStory] = useState(null)

  const [pitchTitle, setPitchTitle] = useState('')
  const [pitchGenre, setPitchGenre] = useState('Fantasy')
  const [pitchDesc, setPitchDesc] = useState('')
  const [pitchSubmitting, setPitchSubmitting] = useState(false)
  const [pitchError, setPitchError] = useState('')

  const [myPitches, setMyPitches] = useState([])
  const [pitchesLoading, setPitchesLoading] = useState(false)

  const fetchStories = async () => {
    try {
      setLoading(true)
      setError('')
      const res = await axiosClient.get('/Stories')
      const all = Array.isArray(res.data) ? res.data : []
      setStories(all.filter((s) => s.status === 'published'))
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load stories')
    } finally {
      setLoading(false)
    }
  }

  const fetchMyPitches = async () => {
    try {
      setPitchesLoading(true)
      const res = await axiosClient.get('/ReaderStories')
      setMyPitches(Array.isArray(res.data) ? res.data : [])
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

  const filteredStories = stories.filter((story) => {
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      (story.title || '').toLowerCase().includes(q) ||
      (story.author || '').toLowerCase().includes(q)
    const matchesGenre =
      genreFilter === 'All' || (story.genre || '').toLowerCase() === genreFilter.toLowerCase()
    return matchesSearch && matchesGenre
  })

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
      setMyPitches((prev) => prev.filter((p) => p.id !== pitchId))
      showToast('PITCH DELETED', 'Your story pitch was removed.', '🗑️')
    } catch {
      showToast('DELETE FAILED', 'Could not delete pitch.', '⚠️')
    }
  }

  const unlockedEndingsMap = user?.unlockedEndings || {}

  return (
    <div>
      <div className="marquee-strip">
        <div className="marquee-content">
          ⚡ INTERACTIVE STORY LIBRARY &bull; CHOOSE YOUR DESTINY &bull; TRAVERSE BRANCHING PATHS &bull; UNLOCK ENDINGS &bull;&nbsp;
          ⚡ INTERACTIVE STORY LIBRARY &bull; CHOOSE YOUR DESTINY &bull; TRAVERSE BRANCHING PATHS &bull; UNLOCK ENDINGS &bull;&nbsp;
        </div>
      </div>

      <main className="reader-container">
        {/* View Toggle Tabs */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '26px', alignItems: 'center' }}>
          {[
            { id: 'library', label: '📚 Story Library' },
            { id: 'pitch', label: '✍️ Submit a Pitch' },
            { id: 'mypitches', label: '📋 My Pitches' },
            { id: 'gallery', label: '🏆 Endings Trophy Room' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`tab-pill ${activeTab === tab.id ? 'tab-active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: STORY LIBRARY */}
        {activeTab === 'library' && (
          <section>
            <div
              className="controls-bar"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '12px',
                marginBottom: '26px',
                background: '#fff',
                border: '3px solid #000',
                borderRadius: '18px',
                padding: '14px',
                boxShadow: '5px 5px 0 #000',
              }}
            >
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="🔍 Search stories by title or author..."
                style={{
                  flex: 1,
                  minWidth: '220px',
                  padding: '10px 14px',
                  border: '2px solid #000',
                  borderRadius: '12px',
                  fontWeight: 700,
                }}
              />
              <select
                value={genreFilter}
                onChange={(e) => setGenreFilter(e.target.value)}
                style={{
                  padding: '10px 16px',
                  border: '2px solid #000',
                  borderRadius: '12px',
                  fontWeight: 800,
                  background: '#ffd731',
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

            {loading && <p style={{ fontWeight: 800 }}>Loading published stories...</p>}

            {!loading && error && (
              <div style={{ background: '#fee2e2', border: '3px solid #000', borderRadius: '20px', padding: '24px', textAlign: 'center' }}>
                <p style={{ fontWeight: 800, marginBottom: '12px' }}>⚠️ {error}</p>
                <button type="button" className="primary-btn" onClick={fetchStories}>
                  🔄 Retry
                </button>
              </div>
            )}

            {!loading && !error && filteredStories.length === 0 && (
              <div style={{ border: '3px dashed #000', borderRadius: '24px', padding: '48px', textAlign: 'center', background: '#fff' }}>
                <h2 style={{ fontFamily: 'var(--font-display)' }}>NO MATCHING STORIES</h2>
                <p style={{ fontWeight: 700, color: '#555' }}>Try clearing your search or choosing another genre.</p>
              </div>
            )}

            {!loading && !error && filteredStories.length > 0 && (
              <div className="stories-grid">
                {filteredStories.map((story) => {
                  const ratingStats = calculateRatingStats(story)
                  const nodes = Array.isArray(story.nodes) ? story.nodes : []
                  const totalEndings = nodes.filter((n) => n.isEnding).length
                  const unlocked = Array.isArray(unlockedEndingsMap[story.id])
                    ? unlockedEndingsMap[story.id].length
                    : 0

                  return (
                    <div key={story.id} className="story-card">
                      <div className="story-card-image">
                        <img
                          src={
                            story.imageURL ||
                            story.coverImage ||
                            'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80'
                          }
                          alt={story.title}
                        />
                      </div>

                      <div className="story-card-content">
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px', alignItems: 'center' }}>
                          <span className="badge-genre">{(story.genre || 'Adventure').toUpperCase()}</span>
                          <span
                            style={{
                              background: '#ffde59',
                              border: '2px solid #000',
                              borderRadius: '100px',
                              padding: '2px 10px',
                              fontSize: '12px',
                              fontWeight: 800,
                            }}
                          >
                            {ratingStats.display}
                          </span>
                        </div>
                        <h3>{story.title}</h3>
                        <div className="author-tag" style={{ marginBottom: '8px' }}>
                          BY {(story.author || 'ANONYMOUS').toUpperCase()}
                        </div>
                        <p className="story-description">
                          {(story.description || '').slice(0, 120)}
                          {(story.description || '').length > 120 ? '...' : ''}
                        </p>
                        <div className="stat-lockup-box">
                          <span>
                            <strong>{nodes.length}</strong> SCENES &bull; <strong>{unlocked}/{totalEndings}</strong> ENDINGS
                          </span>
                        </div>
                      </div>

                      <div className="story-actions">
                        <button
                          type="button"
                          className="primary-btn"
                          style={{ width: '100%' }}
                          onClick={() => setSelectedStory(story)}
                        >
                          VIEW DETAILS &amp; READ →
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: SUBMIT PITCH */}
        {activeTab === 'pitch' && (
          <section style={{ maxWidth: '720px', margin: '0 auto', background: '#fff', border: '3px solid #000', borderRadius: '24px', padding: '32px', boxShadow: '8px 8px 0 #000' }}>
            <span className="badge-genre" style={{ marginBottom: '12px', display: 'inline-block' }}>
              +20 XP MONTHLY BOUNTY
            </span>
            <h1 style={{ fontSize: '28px', fontWeight: 900, marginBottom: '8px' }}>Submit a Story Pitch</h1>
            <p style={{ fontWeight: 600, color: '#475569', marginBottom: '20px' }}>
              Propose a branching story idea! Earn +20 XP once per month upon submission, plus +30 XP if approved.
            </p>

            {pitchError && (
              <div style={{ background: '#fee2e2', border: '2px solid #000', borderRadius: '12px', padding: '12px', fontWeight: 700, marginBottom: '16px' }}>
                ⚠️ {pitchError}
              </div>
            )}

            <form onSubmit={handleSubmitPitch} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontWeight: 800, fontSize: '12px', marginBottom: '6px' }}>STORY TITLE</label>
                <input
                  type="text"
                  value={pitchTitle}
                  onChange={(e) => setPitchTitle(e.target.value)}
                  placeholder="e.g. Protocol Zero: Cyberpunk Heist"
                  style={{ width: '100%', padding: '12px', border: '2px solid #000', borderRadius: '12px', fontWeight: 600 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 800, fontSize: '12px', marginBottom: '6px' }}>GENRE</label>
                <select
                  value={pitchGenre}
                  onChange={(e) => setPitchGenre(e.target.value)}
                  style={{ width: '100%', padding: '12px', border: '2px solid #000', borderRadius: '12px', fontWeight: 700 }}
                >
                  {GENRE_OPTIONS.filter((g) => g !== 'All').map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <label style={{ fontWeight: 800, fontSize: '12px' }}>SYNOPSIS &amp; BRANCHING CONCEPT</label>
                  <span style={{ fontSize: '12px', fontWeight: 800, color: wordCount >= 30 ? '#059669' : '#b45309' }}>
                    {wordCount} / 30 words min
                  </span>
                </div>
                <textarea
                  rows={5}
                  value={pitchDesc}
                  onChange={(e) => setPitchDesc(e.target.value)}
                  placeholder="Describe the premise, main character choices, and endings (minimum 30 words)..."
                  style={{ width: '100%', padding: '12px', border: '2px solid #000', borderRadius: '12px', fontWeight: 600 }}
                />
              </div>

              <button type="submit" disabled={pitchSubmitting} className="primary-btn">
                {pitchSubmitting ? 'SUBMITTING...' : '🚀 SUBMIT PITCH FOR REVIEW'}
              </button>
            </form>
          </section>
        )}

        {/* TAB 3: MY PITCHES */}
        {activeTab === 'mypitches' && (
          <section style={{ maxWidth: '900px', margin: '0 auto' }}>
            <h1 style={{ fontSize: '28px', fontWeight: 900, marginBottom: '18px' }}>My Submitted Pitches</h1>
            {pitchesLoading ? (
              <p style={{ fontWeight: 700 }}>Loading your pitches...</p>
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
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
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
          </section>
        )}

        {/* TAB 4: ENDINGS TROPHY ROOM */}
        {activeTab === 'gallery' && (
          <section style={{ maxWidth: '1080px', margin: '0 auto' }}>
            <div className="trophy-stats-banner" style={{ marginBottom: '26px' }}>
              <div>
                <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '34px', margin: '0 0 6px', color: '#000' }}>
                  🏆 ENDINGS TROPHY ROOM
                </h1>
                <p style={{ fontWeight: 700, color: '#000', fontSize: '15px', margin: 0 }}>
                  Discover all branching story fates, unlock secret endings, and track your achievements!
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {stories.map((story) => {
                const endings = (Array.isArray(story.nodes) ? story.nodes : []).filter((n) => n.isEnding)
                if (endings.length === 0) return null
                const unlockedIds = unlockedEndingsMap[story.id] || []

                return (
                  <div
                    key={story.id}
                    style={{
                      background: '#fff',
                      border: '3px solid #000',
                      borderRadius: '24px',
                      padding: '24px',
                      boxShadow: '6px 6px 0 #000',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                      <h2 style={{ fontSize: '20px', fontWeight: 900 }}>{story.title}</h2>
                      <span className="badge-genre">
                        {unlockedIds.length} / {endings.length} UNLOCKED
                      </span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                      {endings.map((end) => {
                        const isUnlocked = unlockedIds.includes(end.id)
                        return (
                          <div
                            key={end.id}
                            style={{
                              padding: '14px',
                              border: '2px solid #000',
                              borderRadius: '16px',
                              background: isUnlocked ? '#dcfce7' : '#f1f5f9',
                              opacity: isUnlocked ? 1 : 0.7,
                            }}
                          >
                            <div style={{ fontSize: '11px', fontWeight: 900, textTransform: 'uppercase', marginBottom: '4px' }}>
                              {isUnlocked ? `✅ ${end.endingType || 'Unlocked'}` : '🔒 Locked Ending'}
                            </div>
                            <div style={{ fontWeight: 800, fontSize: '14px' }}>
                              {isUnlocked ? end.title : 'Discover this fate in the story'}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )}
      </main>

      {/* STORY DETAIL MODAL */}
      {selectedStory && (
        <div className="story-detail-modal-overlay" onClick={() => setSelectedStory(null)}>
          <div className="story-detail-card" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '90vh', overflowY: 'auto' }}>
            {selectedStory.imageURL && (
              <img
                src={selectedStory.imageURL}
                alt={selectedStory.title}
                style={{ width: '100%', height: '220px', objectFit: 'cover', borderRadius: '16px', border: '2.5px solid #000', marginBottom: '16px' }}
              />
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
              <span className="badge-genre">{(selectedStory.genre || 'Adventure').toUpperCase()}</span>
              <span style={{ fontWeight: 800, fontSize: '13px' }}>{calculateRatingStats(selectedStory).starText}</span>
            </div>
            <h2 style={{ fontSize: '26px', fontWeight: 900, marginBottom: '4px' }}>{selectedStory.title}</h2>
            <p style={{ fontSize: '13px', fontWeight: 700, color: '#64748b', marginBottom: '12px' }}>
              by {selectedStory.author || 'Anonymous'}
            </p>
            <p style={{ fontSize: '14px', lineHeight: 1.6, marginBottom: '18px' }}>{selectedStory.description}</p>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="primary-btn"
                style={{ flex: 1 }}
                onClick={() => navigate(`/play/${encodeURIComponent(selectedStory.id)}`)}
              >
                🚀 Enter Story World →
              </button>
              <button type="button" className="secondary-btn" onClick={() => setSelectedStory(null)}>
                Close
              </button>
            </div>

            <ReviewsComments storyId={selectedStory.id} />
          </div>
        </div>
      )}
    </div>
  )
}

export default StoriesPage
