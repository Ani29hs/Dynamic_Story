import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axiosClient from '../api/axiosClient'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { calculateRatingStats } from '../utils/storyHelpers'
import '../styles/legacy/admin.css'

const AdminDashboardPage = () => {
  const { user } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState('stories')
  const [stories, setStories] = useState([])
  const [pitches, setPitches] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalStory, setModalStory] = useState(null)
  const [commentDrafts, setCommentDrafts] = useState({})

  const fetchStories = async () => {
    try {
      setLoading(true)
      const res = await axiosClient.get('/Stories')
      setStories(Array.isArray(res.data) ? res.data : [])
    } catch {
      showToast('LOAD FAILED', 'Could not fetch stories.', '⚠️')
    } finally {
      setLoading(false)
    }
  }

  const fetchPitches = async () => {
    try {
      const res = await axiosClient.get('/ReaderStories')
      const raw = Array.isArray(res.data) ? res.data : []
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

  useEffect(() => {
    fetchStories()
    fetchPitches()
  }, [])

  const handleDeleteStory = async (storyId) => {
    if (!window.confirm('Are you sure you want to delete this story?')) return
    try {
      await axiosClient.delete(`/Stories/${storyId}`)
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
      await fetchStories()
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
      await fetchPitches()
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
      showToast('COMMENT SAVED', 'Admin feedback saved to MongoDB.', '💬')
    } catch {
      showToast('SAVE FAILED', 'Could not save admin comment.', '⚠️')
    }
  }

  const handleHidePitch = async (pitchId) => {
    if (!window.confirm('Remove this pitch from your admin queue?')) return
    try {
      await axiosClient.patch(`/ReaderStories/${pitchId}`, { adminHidden: true })
      setPitches((prev) => prev.filter((p) => p.id !== pitchId))
      showToast('PITCH HIDDEN', 'Removed from active moderation queue.', '🗑️')
    } catch {
      showToast('ACTION FAILED', 'Could not hide pitch.', '⚠️')
    }
  }

  return (
    <div className="admin-container" style={{ maxWidth: '1240px', margin: '0 auto', padding: '24px' }}>
      <div className="marquee-strip" style={{ borderRadius: '14px', marginBottom: '22px' }}>
        <div className="marquee-content">
          ⚡ ADMIN CREATOR STUDIO &bull; MANAGE BRANCHING STORIES &bull; MODERATE READER PITCHES &bull; LIVE MONGODB ATLAS &bull;&nbsp;
        </div>
      </div>

      {/* Header & Actions */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`tab-pill ${activeTab === 'stories' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('stories')}
          >
            📚 All Stories ({stories.length})
          </button>
          <button
            type="button"
            className={`tab-pill ${activeTab === 'pitches' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('pitches')}
          >
            📝 Reader Pitches ({pitches.length})
          </button>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button type="button" className="secondary-btn" onClick={handleRestoreSample}>
            ✨ Restore Sample Story
          </button>
          <button type="button" className="primary-btn" onClick={() => navigate('/admin/editor')}>
            + Create New Story
          </button>
        </div>
      </div>

      {/* TAB 1: STORIES */}
      {activeTab === 'stories' && (
        <div id="storiesContainer" className="stories-grid">
          {loading ? (
            <p style={{ fontWeight: 700 }}>Loading stories...</p>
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
                      <span>
                        <strong>{nodes.length}</strong> SCENES &bull;{' '}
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
        </div>
      )}

      {/* TAB 2: READER PITCHES */}
      {activeTab === 'pitches' && (
        <div id="pitchesContainer" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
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
                    boxShadow: '6px 6px 0px #000',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <span className="badge-genre">{(p.genre || 'General').toUpperCase()}</span>
                      <span
                        style={{
                          background: statusBg,
                          border: '2px solid #000',
                          borderRadius: '100px',
                          padding: '3px 12px',
                          fontSize: '12px',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                        }}
                      >
                        {p.status || 'pending'}
                      </span>
                    </div>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>
                      By {p.submittedBy || p.authorName || 'Reader'}
                    </span>
                  </div>

                  <h3 style={{ fontSize: '20px', fontWeight: 900, marginBottom: '8px' }}>{p.title}</h3>
                  <p style={{ fontSize: '14px', fontWeight: 500, color: '#334155', marginBottom: '14px' }}>
                    {p.description}
                  </p>

                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
                    <input
                      type="text"
                      value={commentDrafts[p.id] || ''}
                      onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      placeholder="Write admin feedback..."
                      style={{
                        flex: 1,
                        minWidth: '220px',
                        padding: '8px 12px',
                        border: '2px solid #000',
                        borderRadius: '10px',
                        fontWeight: 600,
                      }}
                    />
                    <button type="button" className="secondary-btn" onClick={() => handleSaveComment(p.id)}>
                      💬 Save Comment
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() => handlePitchStatus(p.id, 'approved')}
                    >
                      ✅ Approve (+30 XP)
                    </button>
                    <button
                      type="button"
                      className="btn-delete"
                      onClick={() => handlePitchStatus(p.id, 'rejected')}
                    >
                      ❌ Reject
                    </button>
                    <button
                      type="button"
                      className="btn-edit"
                      onClick={() => navigate(`/admin/editor?fromPitch=${encodeURIComponent(p.id)}`)}
                    >
                      ✍️ Convert to Story
                    </button>
                    <button type="button" className="btn-preview" onClick={() => handleHidePitch(p.id)}>
                      🗑️ Remove
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* Description Modal */}
      {modalStory && (
        <div
          onClick={() => setModalStory(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 50,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#fff',
              border: '4px solid #000',
              borderRadius: '24px',
              padding: '28px',
              maxWidth: '520px',
              width: '100%',
              boxShadow: '8px 8px 0px #000',
            }}
          >
            <h2 style={{ fontSize: '22px', fontWeight: 900, marginBottom: '12px' }}>{modalStory.title}</h2>
            <p style={{ fontSize: '14px', lineHeight: 1.6, marginBottom: '20px' }}>{modalStory.description}</p>
            <button type="button" className="primary-btn" onClick={() => setModalStory(null)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminDashboardPage
