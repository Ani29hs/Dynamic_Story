import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axiosClient from '../api/axiosClient'
import { cachedGet, invalidateCache } from '../api/queryCache'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { calculateRatingStats } from '../utils/storyHelpers'

const AdminDashboardPage = () => {
  const { user } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState('stories')
  const [stories, setStories] = useState([])
  const [pitches, setPitches] = useState([])
  const [reviews, setReviews] = useState([])
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalStory, setModalStory] = useState(null)
  const [commentDrafts, setCommentDrafts] = useState({})
  const [selectedStoryFilter, setSelectedStoryFilter] = useState('all')

  const fetchStories = async (force = false) => {
    try {
      setLoading(true)
      const data = await cachedGet('/Stories?summary=true', { ttlMs: 30000, force })
      setStories(Array.isArray(data) ? data : [])
    } catch {
      showToast('LOAD FAILED', 'Could not fetch stories.', '⚠️')
    } finally {
      setLoading(false)
    }
  }

  const fetchPitches = async (force = false) => {
    try {
      const resData = await cachedGet('/ReaderStories', { ttlMs: 25000, force })
      const raw = Array.isArray(resData) ? resData : []
      const visible = raw.filter((p) => !p.adminHidden)
      setPitches(visible)
      const drafts = {}
      visible.forEach((p) => {
        drafts[p.id] = p.adminComment || ''
      })
      setCommentDrafts(drafts)
    } catch {
      showToast('LOAD FAILED', 'Could not fetch reader pitches.', '⚠️')
    }
  }

  const fetchReviewsAndComments = async (force = false) => {
    try {
      const [revData, comData] = await Promise.all([
        cachedGet('/Reviews', { ttlMs: 20000, force }),
        cachedGet('/Comments', { ttlMs: 20000, force }),
      ])
      setReviews(Array.isArray(revData) ? revData : [])
      setComments(Array.isArray(comData) ? comData : [])
    } catch {
      // keep empty on error
    }
  }

  useEffect(() => {
    fetchStories()
    fetchPitches()
    fetchReviewsAndComments()
  }, [])

  useEffect(() => {
    if (activeTab === 'reviewsComments') {
      fetchStories(true)
    }
  }, [activeTab])

  const handleDeleteAdminReview = async (reviewId) => {
    if (!window.confirm('Delete this reader review?')) return
    try {
      await axiosClient.delete(`/Reviews/${reviewId}`)
      invalidateCache('/Reviews')
      invalidateCache('/Stories')
      setReviews((prev) => prev.filter((r) => r.id !== reviewId))
      showToast('REVIEW DELETED', 'Reader review removed.', '🗑️')
    } catch {
      showToast('DELETE FAILED', 'Could not delete review.', '⚠️')
    }
  }

  const handleDeleteAdminComment = async (commentId) => {
    if (!window.confirm('Delete this community comment?')) return
    try {
      await axiosClient.delete(`/Comments/${commentId}`)
      invalidateCache('/Comments')
      setComments((prev) => prev.filter((c) => c.id !== commentId))
      showToast('COMMENT DELETED', 'Community comment removed.', '🗑️')
    } catch {
      showToast('DELETE FAILED', 'Could not delete comment.', '⚠️')
    }
  }

  const handleDeleteStory = async (storyId) => {
    if (!window.confirm('Are you sure you want to delete this story?')) return
    try {
      await axiosClient.delete(`/Stories/${storyId}`)
      invalidateCache('/Stories')
      setStories((prev) => prev.filter((s) => s.id !== storyId))
      showToast('STORY DELETED', 'Story permanently removed from MongoDB Atlas.', '🗑️')
    } catch {
      showToast('DELETE FAILED', 'Could not delete story.', '⚠️')
    }
  }

  const handleRestoreSample = async () => {
    if (!window.confirm('Add a fresh copy of "The Lost Kingdom" sample branching story?')) return

    const villageId = crypto.randomUUID()
    const forestId = crypto.randomUUID()
    const castleId = crypto.randomUUID()
    const treasureId = crypto.randomUUID()
    const returnId = crypto.randomUUID()
    const kingId = crypto.randomUUID()

    const sampleStory = {
      id: `story_sample_${Date.now()}`,
      title: 'The Lost Kingdom',
      author: user?.name || 'Admin',
      genre: 'Adventure',
      status: 'published',
      description:
        'A classic branching fantasy adventure. Venture from the quiet village into either the Dark Forest or the Ancient Castle to uncover the lost royal treasure.',
      imageURL:
        'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80',
      startNodeId: villageId,
      nodes: [
        {
          id: villageId,
          title: 'The Quiet Village',
          location: 'Oakhaven Square',
          text: 'Morning mist hangs over the cobblestones. Two roads lead out of the village: one into the Whispering Dark Forest, and another up the ridge toward the Ancient Castle.',
          isEnding: false,
          choices: [
            { id: crypto.randomUUID(), text: 'Enter the Dark Forest', targetNodeId: forestId },
            { id: crypto.randomUUID(), text: 'Climb to the Ancient Castle', targetNodeId: castleId },
          ],
        },
        {
          id: forestId,
          title: 'The Dark Forest',
          location: 'Shadow Woods',
          text: 'Towering pines block out the sun. Beneath a moss-covered shrine, you spot a half-buried iron chest.',
          isEnding: false,
          choices: [
            { id: crypto.randomUUID(), text: 'Open the iron chest', targetNodeId: treasureId },
            { id: crypto.randomUUID(), text: 'Turn back toward Oakhaven', targetNodeId: returnId },
          ],
        },
        {
          id: castleId,
          title: 'The Ancient Castle',
          location: 'Obsidian Keep',
          text: 'The portcullis slams shut behind you! The Fallen King rises from his throne with a blazing blade.',
          isEnding: false,
          choices: [{ id: crypto.randomUUID(), text: 'Confront the Fallen King', targetNodeId: kingId }],
        },
        {
          id: treasureId,
          title: 'Hidden Royal Treasure',
          location: 'Shrine Vault',
          text: 'You recover the Crown of Eldoria and bring prosperity back to the kingdom!',
          isEnding: true,
          endingType: 'good',
          endingTeaser: 'Heroic Victory',
          choices: [],
        },
        {
          id: returnId,
          title: 'Safe Return',
          location: 'Oakhaven Square',
          text: 'You return safely to the village, leaving the forest mysteries for another day.',
          isEnding: true,
          endingType: 'neutral',
          endingTeaser: 'Quiet Survival',
          choices: [],
        },
        {
          id: kingId,
          title: "The King's Victory",
          location: 'Throne Room',
          text: 'Overpowered by ancient magic, your quest ends inside the Obsidian Keep.',
          isEnding: true,
          endingType: 'bad',
          endingTeaser: 'Fallen Adventurer',
          choices: [],
        },
      ],
    }

    try {
      await axiosClient.post('/Stories', sampleStory)
      invalidateCache('/Stories')
      await fetchStories(true)
      showToast('SAMPLE RESTORED 📚', 'The Lost Kingdom restored successfully!', '✨')
    } catch {
      showToast('RESTORE FAILED', 'Could not restore sample story.', '⚠️')
    }
  }

  const handlePitchStatus = async (pitchId, status) => {
    try {
      await axiosClient.patch(`/ReaderStories/${pitchId}`, {
        status,
        adminComment: commentDrafts[pitchId] || '',
      })
      invalidateCache('/ReaderStories')
      await fetchPitches(true)
      showToast(
        status === 'approved' ? 'PITCH APPROVED ✅' : 'PITCH REJECTED ❌',
        status === 'approved' ? 'Reader awarded +30 XP!' : 'Pitch marked as rejected.',
        status === 'approved' ? '🎉' : '📝'
      )
    } catch {
      showToast('UPDATE FAILED', 'Could not update pitch status.', '⚠️')
    }
  }

  const handleSaveComment = async (pitchId) => {
    try {
      await axiosClient.patch(`/ReaderStories/${pitchId}`, {
        adminComment: commentDrafts[pitchId] || '',
      })
      invalidateCache('/ReaderStories')
      showToast('COMMENT SAVED', 'Admin feedback saved to MongoDB.', '💬')
    } catch {
      showToast('SAVE FAILED', 'Could not save admin comment.', '⚠️')
    }
  }

  const handleHidePitch = async (pitchId) => {
    if (!window.confirm('Remove this pitch from your admin queue?')) return
    try {
      await axiosClient.patch(`/ReaderStories/${pitchId}`, { adminHidden: true })
      invalidateCache('/ReaderStories')
      setPitches((prev) => prev.filter((p) => p.id !== pitchId))
      showToast('PITCH HIDDEN', 'Removed from active moderation queue.', '🗑️')
    } catch {
      showToast('ACTION FAILED', 'Could not hide pitch.', '⚠️')
    }
  }

  return (
    <>
    <div className="admin-container">
      <main>
        {/* Dashboard Title & Actions Bar */}
        <div className="dashboard-title">
          <div>
            <h2>STORY MANAGEMENT DASHBOARD</h2>
            <p style={{ fontWeight: 700, color: 'var(--color-carbon)' }}>
              Create, edit, validate graph structures, and publish interactive branching stories.
            </p>
          </div>
          <div className="header-actions">
            <button type="button" className="secondary-btn" onClick={handleRestoreSample}>
              Restore Sample Story
            </button>
            <button type="button" className="primary-btn" onClick={() => navigate('/admin/editor')}>
              + Create New Story
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div id="adminTabs" style={{ display: 'flex', gap: '12px', marginBottom: '28px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setActiveTab('stories')}
            style={{
              padding: '10px 24px',
              border: '2.5px solid #000',
              borderRadius: '100px',
              fontFamily: 'var(--font-ui)',
              fontWeight: 800,
              fontSize: '14px',
              background: activeTab === 'stories' ? '#000' : '#fff',
              color: activeTab === 'stories' ? '#fff' : '#000',
              boxShadow: activeTab === 'stories' ? '3px 3px 0px #555' : '3px 3px 0px #000',
              cursor: 'pointer',
            }}
          >
            📚 Stories ({stories.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pitches')}
            style={{
              padding: '10px 24px',
              border: '2.5px solid #000',
              borderRadius: '100px',
              fontFamily: 'var(--font-ui)',
              fontWeight: 800,
              fontSize: '14px',
              background: activeTab === 'pitches' ? '#000' : '#fff',
              color: activeTab === 'pitches' ? '#fff' : '#000',
              boxShadow: activeTab === 'pitches' ? '3px 3px 0px #555' : '3px 3px 0px #000',
              cursor: 'pointer',
            }}
          >
            ✍️ Reader Pitches ({pitches.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reviewsComments')}
            style={{
              padding: '10px 24px',
              border: '2.5px solid #000',
              borderRadius: '100px',
              fontFamily: 'var(--font-ui)',
              fontWeight: 800,
              fontSize: '14px',
              background: activeTab === 'reviewsComments' ? '#000' : '#fff',
              color: activeTab === 'reviewsComments' ? '#fff' : '#000',
              boxShadow: activeTab === 'reviewsComments' ? '3px 3px 0px #555' : '3px 3px 0px #000',
              cursor: 'pointer',
            }}
          >
            💬 Reviews &amp; Comments ({reviews.length + comments.length})
          </button>
        </div>

        {/* TAB 1: STORIES */}
        {activeTab === 'stories' && (
          <section id="storiesContainer" className="stories-container">
          {loading ? (
            [1, 2, 3].map((n) => (
              <div
                key={n}
                className="story-card"
                aria-busy="true"
                style={{ minHeight: '360px', padding: '18px', background: '#f8fafc', opacity: 0.78 }}
              >
                <div style={{ height: '180px', background: '#e2e8f0', borderRadius: '14px', border: '2px solid #000', marginBottom: '16px' }} />
                <div style={{ height: '24px', width: '75%', background: '#e2e8f0', borderRadius: '8px', marginBottom: '10px' }} />
                <div style={{ height: '48px', width: '100%', background: '#e2e8f0', borderRadius: '8px' }} />
              </div>
            ))
          ) : stories.length === 0 ? (
            <div
              className="empty-state"
              style={{
                gridColumn: '1 / -1',
                border: '3px dashed #000',
                borderRadius: '24px',
                padding: '48px 24px',
                textAlign: 'center',
                background: '#fff',
                boxShadow: '6px 6px 0px #000',
              }}
            >
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', marginBottom: '12px' }}>
                NO STORIES CREATED YET
              </h2>
              <p style={{ fontWeight: 700, marginBottom: '20px' }}>
                Create your first interactive branching story or restore the sample adventure.
              </p>
              <button type="button" onClick={() => navigate('/admin/editor')} className="primary-btn">
                + Create Story
              </button>
            </div>
          ) : (
            stories.map((element) => {
              const nodes = Array.isArray(element.nodes) ? element.nodes : []
              const statusClass = element.status === 'published' ? 'status-published' : 'status-draft'
              const statusText = element.status === 'published' ? '🌐 PUBLISHED' : '🔒 DRAFT (PRIVATE)'
              const rawDesc = element.description || 'No description provided.'
              const isLong = rawDesc.length > 110
              const truncatedDesc = isLong ? `${rawDesc.slice(0, 110)}...` : rawDesc

              return (
                <div key={element.id} className="story-card">
                  <div className="story-card-image">
                    <img
                      src={
                        element.imageURL ||
                        element.coverImage ||
                        'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80'
                      }
                      alt={element.title}
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="story-image-hover-views">
                      <span>👁️ {(element.views || 0).toLocaleString()} VIEWS</span>
                    </div>
                  </div>

                  <div className="story-card-content">
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                      <span className="badge-genre">{(element.genre || 'General').toUpperCase()}</span>
                      <span className={`badge-status ${statusClass}`}>{statusText}</span>
                      <span
                        style={{
                          background: '#ffde59',
                          border: '1.5px solid #000',
                          borderRadius: '100px',
                          padding: '2px 10px',
                          fontSize: '12px',
                          fontWeight: 800,
                          color: '#000',
                        }}
                      >
                        {calculateRatingStats(element).display}
                      </span>
                    </div>
                    <h3>{element.title || 'Untitled Story'}</h3>
                    <div className="author-tag" style={{ marginBottom: '10px' }}>
                      BY {(element.author || 'ADMIN').toUpperCase()}
                    </div>
                    <p className="story-description">
                      {truncatedDesc}
                      {isLong && (
                        <button type="button" className="view-more-btn" onClick={() => setModalStory(element)}>
                          {' '}
                          Read More &rarr;
                        </button>
                      )}
                    </p>
                    <div className="stat-lockup-box">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <rect x="3" y="3" width="7" height="7" />
                        <rect x="14" y="3" width="7" height="7" />
                        <rect x="14" y="14" width="7" height="7" />
                        <rect x="3" y="14" width="7" height="7" />
                      </svg>
                      <span>
                        <strong>{element.sceneCount ?? nodes.length}</strong> SCENES &bull;{' '}
                        <strong>{nodes.filter((n) => n.isEnding).length}</strong> ENDINGS
                      </span>
                    </div>
                  </div>

                  <div className="story-actions">
                    <button
                      type="button"
                      className="btn-edit"
                      onClick={() => navigate(`/admin/editor/${encodeURIComponent(element.id)}`)}
                    >
                      ✏️ Edit
                    </button>
                    <button
                      type="button"
                      className="btn-preview"
                      onClick={() => navigate(`/admin/preview/${encodeURIComponent(element.id)}`)}
                    >
                      👁️ Preview
                    </button>
                    <button type="button" className="btn-delete" onClick={() => handleDeleteStory(element.id)}>
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              )
            })
          )}
          </section>
        )}

      {/* TAB 2: READER PITCHES */}
      {activeTab === 'pitches' && (
        <div id="pitchesContainer" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {pitches.length === 0 ? (
            <div
              style={{
                border: '3px dashed #000',
                borderRadius: '24px',
                padding: '48px',
                textAlign: 'center',
                background: '#fff',
                boxShadow: '6px 6px 0px #000',
              }}
            >
              <h2 style={{ fontFamily: 'var(--font-display)' }}>NO PITCHES YET</h2>
              <p style={{ fontWeight: 700, color: '#555' }}>No pending or active story pitches in your queue.</p>
            </div>
          ) : (
            pitches.map((p) => {
              const isPending = !p.status || p.status === 'pending'
              const statusBg =
                p.status === 'approved' ? '#dcfce7' : p.status === 'rejected' ? '#fee2e2' : '#fef3c7'
              const statusBorder =
                p.status === 'approved' ? '#86efac' : p.status === 'rejected' ? '#fca5a5' : '#fde047'
              const statusColor =
                p.status === 'approved' ? '#166534' : p.status === 'rejected' ? '#991b1b' : '#92400e'
              const dateStr = p.submittedAt
                ? new Date(p.submittedAt).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })
                : ''

              return (
                <div
                  key={p.id}
                  style={{
                    background: '#ffffff',
                    border: '1.5px solid #e2e8f0',
                    borderRadius: '20px',
                    padding: '24px',
                    boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05), 0 8px 10px -6px rgba(0,0,0,0.01)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px',
                    boxSizing: 'border-box',
                    width: '100%',
                    wordBreak: 'break-word',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          background: '#eff6ff',
                          color: '#1d4ed8',
                          border: '1px solid #bfdbfe',
                          borderRadius: '100px',
                          padding: '4px 14px',
                          fontSize: '12px',
                          fontWeight: 700,
                        }}
                      >
                        {(p.genre || 'general').toUpperCase()}
                      </span>
                      <span
                        style={{
                          background: statusBg,
                          color: statusColor,
                          border: `1px solid ${statusBorder}`,
                          borderRadius: '100px',
                          padding: '4px 14px',
                          fontSize: '12px',
                          fontWeight: 800,
                        }}
                      >
                        {(p.status || 'pending').toUpperCase()}
                      </span>
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#64748b', marginLeft: 'auto' }}>
                      By <strong style={{ color: '#0f172a' }}>{p.submittedBy || p.authorName || 'Reader'}</strong>{' '}
                      {dateStr ? `• ${dateStr}` : ''}
                    </div>
                  </div>

                  <div style={{ wordBreak: 'break-word', width: '100%' }}>
                    <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', margin: '4px 0 10px', lineHeight: 1.3 }}>
                      {p.title}
                    </h3>
                    <div
                      style={{
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '14px',
                        padding: '14px 18px',
                        fontSize: '14px',
                        color: '#334155',
                        fontWeight: 500,
                        lineHeight: 1.65,
                      }}
                    >
                      {p.description}
                    </div>
                  </div>

                  {!isPending && (
                    <div style={{ background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '14px', padding: '16px' }}>
                      <label style={{ fontWeight: 800, fontSize: '12px', color: '#475569', display: 'block', marginBottom: '6px' }}>
                        📝 ADMIN COMMENT FOR READER
                      </label>
                      <textarea
                        rows={2}
                        value={commentDrafts[p.id] || ''}
                        onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                        placeholder="Leave feedback for reader (e.g. Loved the idea!)..."
                        style={{
                          width: '100%',
                          padding: '10px 14px',
                          border: '1.5px solid #cbd5e1',
                          borderRadius: '10px',
                          fontFamily: 'var(--font-ui, sans-serif)',
                          fontSize: '13.5px',
                          fontWeight: 500,
                          resize: 'none',
                          outline: 'none',
                          background: '#fff',
                          boxSizing: 'border-box',
                        }}
                      />
                      <div style={{ display: 'flex', gap: '10px', marginTop: '10px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => handleSaveComment(p.id)}
                          style={{
                            padding: '8px 20px',
                            border: 'none',
                            borderRadius: '100px',
                            background: '#4f46e5',
                            color: '#fff',
                            fontWeight: 700,
                            fontSize: '12.5px',
                            cursor: 'pointer',
                            boxShadow: '0 4px 12px rgba(79, 70, 229, 0.25)',
                          }}
                        >
                          💾 Save Comment
                        </button>
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', marginTop: '4px' }}>
                    {isPending && (
                      <>
                        <button
                          type="button"
                          onClick={() => handlePitchStatus(p.id, 'approved')}
                          style={{
                            padding: '9px 22px',
                            border: 'none',
                            borderRadius: '100px',
                            background: '#22c55e',
                            color: '#fff',
                            fontWeight: 700,
                            fontSize: '13px',
                            cursor: 'pointer',
                            boxShadow: '0 4px 12px rgba(34, 197, 94, 0.25)',
                          }}
                        >
                          ✅ Approve Pitch (+30 XP)
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePitchStatus(p.id, 'rejected')}
                          style={{
                            padding: '9px 22px',
                            border: 'none',
                            borderRadius: '100px',
                            background: '#ef4444',
                            color: '#fff',
                            fontWeight: 700,
                            fontSize: '13px',
                            cursor: 'pointer',
                            boxShadow: '0 4px 12px rgba(239, 68, 68, 0.25)',
                          }}
                        >
                          ✕ Reject
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/editor?fromPitch=${encodeURIComponent(p.id)}`)}
                      style={{
                        padding: '9px 20px',
                        border: '2px solid #000',
                        borderRadius: '100px',
                        background: '#ffde59',
                        color: '#000',
                        fontWeight: 800,
                        fontSize: '12.5px',
                        cursor: 'pointer',
                        boxShadow: '2px 2px 0px #000',
                      }}
                    >
                      ✍️ Convert to Story
                    </button>
                    <button
                      type="button"
                      onClick={() => handleHidePitch(p.id)}
                      style={{
                        padding: '8px 18px',
                        border: '1px solid #cbd5e1',
                        borderRadius: '100px',
                        background: '#fff',
                        fontWeight: 700,
                        fontSize: '13px',
                        cursor: 'pointer',
                        color: '#64748b',
                      }}
                    >
                      🗑️ Remove
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* TAB 3: REVIEWS & COMMENTS MODERATION */}
      {activeTab === 'reviewsComments' && (() => {
        const totalPlatformViews = stories.reduce((sum, s) => sum + (s.views || 0), 0)
        const totalScore = reviews.reduce((sum, r) => sum + (r.rating || 0), 0)
        const avgRating = reviews.length > 0 ? (totalScore / reviews.length).toFixed(1) : '0.0'

        const filteredReviews =
          selectedStoryFilter === 'all' ? reviews : reviews.filter((r) => String(r.storyId) === String(selectedStoryFilter))
        const filteredComments =
          selectedStoryFilter === 'all' ? comments : comments.filter((c) => String(c.storyId) === String(selectedStoryFilter))

        return (
          <div id="reviewsCommentsContainer" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Top 3 Platform Analytics KPI Cards matching admin.js */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '8px' }}>
              <div style={{ background: '#e0f2fe', border: '2.5px solid #000', borderRadius: '18px', padding: '20px', boxShadow: '4px 4px 0px #000' }}>
                <div style={{ fontSize: '12px', fontWeight: 900, color: '#0369a1', textTransform: 'uppercase' }}>👁️ TOTAL STORY READS</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '32px', marginTop: '4px' }}>
                  {totalPlatformViews.toLocaleString()}
                </div>
                <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#475569', marginTop: '4px' }}>
                  Across all {stories.length} stories
                </div>
              </div>

              <div style={{ background: '#fff8db', border: '2.5px solid #000', borderRadius: '18px', padding: '20px', boxShadow: '4px 4px 0px #000' }}>
                <div style={{ fontSize: '12px', fontWeight: 900, color: '#854d0e', textTransform: 'uppercase' }}>⭐ TOTAL READER REVIEWS</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '32px', marginTop: '4px' }}>
                  {reviews.length}
                </div>
                <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#475569', marginTop: '4px' }}>
                  Platform Avg: <strong>{avgRating} / 5.0</strong>
                </div>
              </div>

              <div style={{ background: '#f3e8ff', border: '2.5px solid #000', borderRadius: '18px', padding: '20px', boxShadow: '4px 4px 0px #000' }}>
                <div style={{ fontSize: '12px', fontWeight: 900, color: '#6b21a8', textTransform: 'uppercase' }}>💬 COMMUNITY COMMENTS</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '32px', marginTop: '4px' }}>
                  {comments.length}
                </div>
                <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#475569', marginTop: '4px' }}>
                  Reader comments &amp; replies
                </div>
              </div>
            </div>

            {/* Filter bar matching admin.js */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                background: '#ffffff',
                border: '2.5px solid #000',
                borderRadius: '16px',
                padding: '14px 20px',
                boxShadow: '3px 3px 0px #000',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 900, fontSize: '13.5px', textTransform: 'uppercase' }}>Filter by Story:</span>
                <select
                  value={selectedStoryFilter}
                  onChange={(e) => setSelectedStoryFilter(e.target.value)}
                  style={{
                    border: '2px solid #000',
                    borderRadius: '100px',
                    padding: '6px 16px',
                    fontWeight: 800,
                    fontSize: '13px',
                    background: '#f8fafc',
                    cursor: 'pointer',
                    outline: 'none',
                  }}
                >
                  <option value="all">All Stories ({stories.length})</option>
                  {stories.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} (👁️ {s.views || 0} views)
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#475569' }}>
                Showing <strong>{filteredReviews.length}</strong> reviews &amp; <strong>{filteredComments.length}</strong> comments
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', alignItems: 'start' }}>
              {/* Reader Reviews Card */}
              <div style={{ background: '#ffffff', border: '2.5px solid #000', borderRadius: '20px', padding: '22px', boxShadow: '4px 4px 0px #000' }}>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', margin: '0 0 16px', textTransform: 'uppercase' }}>
                  ⭐ Reader Reviews ({filteredReviews.length})
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '650px', overflowY: 'auto', paddingRight: '4px' }}>
                  {filteredReviews.length === 0 ? (
                    <div className="community-empty-box">No reviews found for this selection</div>
                  ) : (
                    filteredReviews.map((rev) => {
                      const st = stories.find((s) => String(s.id) === String(rev.storyId))
                      return (
                        <div
                          key={rev.id}
                          style={{
                            background: '#f8fafc',
                            border: '2px solid #000',
                            borderRadius: '14px',
                            padding: '14px',
                            boxShadow: '2px 2px 0px #000',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                            <div>
                              <div style={{ fontSize: '11px', fontWeight: 900, color: '#5c4ade', textTransform: 'uppercase' }}>
                                📖 {st ? st.title : rev.storyId}
                              </div>
                              <div style={{ fontWeight: 800, fontSize: '13.5px', marginTop: '2px' }}>
                                {rev.username || 'Reader'}
                              </div>
                            </div>
                            <span
                              style={{
                                background: '#ffde59',
                                border: '1.5px solid #000',
                                borderRadius: '100px',
                                padding: '2px 8px',
                                fontWeight: 900,
                                fontSize: '11.5px',
                              }}
                            >
                              ⭐ {rev.rating}.0
                            </span>
                          </div>
                          <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#1e293b', margin: '8px 0', lineHeight: 1.5 }}>
                            {rev.reviewText}
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px dashed #cbd5e1', paddingTop: '8px', marginTop: '8px' }}>
                            <span style={{ fontSize: '11px', fontWeight: 600, color: '#64748b' }}>
                              {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : ''}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteAdminReview(rev.id)}
                              style={{
                                background: '#fee2e2',
                                color: '#dc2626',
                                border: '1.5px solid #dc2626',
                                borderRadius: '100px',
                                padding: '3px 10px',
                                fontSize: '11px',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              🗑️ Remove Review
                            </button>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>

              {/* Community Comments Card */}
              <div style={{ background: '#ffffff', border: '2.5px solid #000', borderRadius: '20px', padding: '22px', boxShadow: '4px 4px 0px #000' }}>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', margin: '0 0 16px', textTransform: 'uppercase' }}>
                  💬 Comments &amp; Replies ({filteredComments.length})
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '650px', overflowY: 'auto', paddingRight: '4px' }}>
                  {filteredComments.length === 0 ? (
                    <div className="community-empty-box">No comments found for this selection</div>
                  ) : (
                    filteredComments.map((c) => {
                      const st = stories.find((s) => String(s.id) === String(c.storyId))
                      return (
                        <div
                          key={c.id}
                          style={{
                            background: '#f8fafc',
                            border: '2px solid #000',
                            borderRadius: '14px',
                            padding: '14px',
                            boxShadow: '2px 2px 0px #000',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                            <div>
                              <div style={{ fontSize: '11px', fontWeight: 900, color: '#5c4ade', textTransform: 'uppercase' }}>
                                📖 {st ? st.title : c.storyId} &bull;{' '}
                                <span style={{ color: c.parentId ? '#0284c7' : '#16a34a' }}>
                                  {c.parentId ? 'REPLY' : 'ROOT COMMENT'}
                                </span>
                              </div>
                              <div style={{ fontWeight: 800, fontSize: '13.5px', marginTop: '2px' }}>
                                @{c.username || 'Reader'}
                              </div>
                            </div>
                            <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>
                              👍 {(c.likes || []).length}
                            </span>
                          </div>
                          <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#1e293b', margin: '8px 0', lineHeight: 1.5 }}>
                            {c.text}
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px dashed #cbd5e1', paddingTop: '8px', marginTop: '8px' }}>
                            <span style={{ fontSize: '11px', fontWeight: 600, color: '#64748b' }}>
                              {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : ''}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteAdminComment(c.id)}
                              style={{
                                background: '#fee2e2',
                                color: '#dc2626',
                                border: '1.5px solid #dc2626',
                                borderRadius: '100px',
                                padding: '3px 10px',
                                fontSize: '11px',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              🗑️ Remove Comment
                            </button>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        )
      })()}
      </main>

      {/* Story Description Showcase Modal (exact match to admin.html) */}
      {modalStory && (
        <div
          id="descriptionModal"
          onClick={() => setModalStory(null)}
          style={{
            display: 'flex',
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(6px)',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2000,
            padding: '20px',
          }}
        >
          <div
            className="story-detail-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#fff',
              border: '3px solid #000',
              borderRadius: '24px',
              boxShadow: '8px 8px 0px #000',
              maxWidth: '820px',
              width: '95%',
              display: 'grid',
              gridTemplateColumns: '280px 1fr',
              gap: 0,
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            <button
              type="button"
              onClick={() => setModalStory(null)}
              style={{
                position: 'absolute',
                top: '14px',
                right: '16px',
                background: '#fff',
                border: '2px solid #000',
                borderRadius: '50%',
                width: '34px',
                height: '34px',
                fontWeight: 900,
                cursor: 'pointer',
                zIndex: 10,
                fontSize: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              ✕
            </button>
            <div style={{ background: '#000', height: '100%', minHeight: '340px' }}>
              <img
                src={
                  modalStory.imageURL ||
                  modalStory.coverImage ||
                  'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80'
                }
                alt={modalStory.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>
            <div style={{ padding: '32px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', overflowY: 'auto', maxHeight: '80vh' }}>
              <div>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className="badge-genre">{(modalStory.genre || 'GENERAL').toUpperCase()}</span>
                  <span className={`badge-status ${modalStory.status === 'published' ? 'status-published' : 'status-draft'}`}>
                    {(modalStory.status || 'DRAFT').toUpperCase()}
                  </span>
                </div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '26px', margin: '0 0 6px' }}>
                  {modalStory.title || 'Untitled'}
                </h2>
                <div className="author-tag" style={{ marginBottom: '16px', color: '#5c4ade', fontWeight: 800, fontSize: '13px' }}>
                  BY {(modalStory.author || 'ADMIN').toUpperCase()}
                </div>
                <div
                  style={{
                    fontSize: '14px',
                    color: '#333',
                    lineHeight: 1.7,
                    whiteSpace: 'pre-line',
                    maxHeight: '220px',
                    overflowY: 'auto',
                    background: '#f8fafc',
                    border: '2px solid #e2e8f0',
                    borderRadius: '14px',
                    padding: '16px',
                    marginBottom: '16px',
                    fontWeight: 500,
                  }}
                >
                  {modalStory.description || 'No description provided.'}
                </div>
              </div>
              <div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
                  <div style={{ background: '#ffde59', border: '2px solid #000', borderRadius: '12px', padding: '10px 14px', boxShadow: '3px 3px 0px #000', display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '12.5px' }}>
                    <strong>{(modalStory.nodes || []).length}</strong> SCENES
                  </div>
                  <div style={{ background: '#ffde59', border: '2px solid #000', borderRadius: '12px', padding: '10px 14px', boxShadow: '3px 3px 0px #000', display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '12.5px' }}>
                    ⭐ <strong>{calculateRatingStats(modalStory).avg}</strong> ({calculateRatingStats(modalStory).count})
                  </div>
                  <div style={{ background: '#e0f2fe', border: '2px solid #000', borderRadius: '12px', padding: '10px 14px', boxShadow: '3px 3px 0px #000', display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '12.5px', color: '#0369a1' }}>
                    👁️ <strong>{(modalStory.views || 0).toLocaleString()}</strong> VIEWS
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="primary-btn"
                    style={{ padding: '10px 22px', fontSize: '13px', fontWeight: 800, borderRadius: '100px' }}
                    onClick={() => {
                      const targetId = modalStory.id
                      setModalStory(null)
                      navigate(`/admin/editor/${encodeURIComponent(targetId)}`)
                    }}
                  >
                    ✏️ Edit Story
                  </button>
                  <button
                    type="button"
                    className="secondary-btn"
                    style={{ padding: '10px 22px', fontSize: '13px', fontWeight: 800, borderRadius: '100px', background: '#fff' }}
                    onClick={() => setModalStory(null)}
                  >
                    ← Back to Dashboard
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
      <footer>Dynamic Story Engine &bull; Admin Portal &bull; Slush Theme</footer>
    </>
  )
}

export default AdminDashboardPage
