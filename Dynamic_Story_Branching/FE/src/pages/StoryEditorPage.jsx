import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import axiosClient from '../api/axiosClient'
import { invalidateCache } from '../api/queryCache'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const GENRES = ['Fantasy', 'Sci-Fi', 'Mystery', 'Horror', 'Adventure', 'Romance', 'Thriller']

const StoryEditorPage = () => {
  const { storyId: paramStoryId } = useParams()
  const [searchParams] = useSearchParams()
  const fromPitch = searchParams.get('fromPitch')
  const { user } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [story, setStory] = useState(null)
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState(user?.name || 'Admin')
  const [genre, setGenre] = useState('Fantasy')
  const [description, setDescription] = useState('')
  const [imageURL, setImageURL] = useState('')
  const [savingMeta, setSavingMeta] = useState(false)

  // Node modal state
  const [nodeModalOpen, setNodeModalOpen] = useState(false)
  const [editingNodeId, setEditingNodeId] = useState(null)
  const [nodeTitle, setNodeTitle] = useState('')
  const [nodeLocation, setNodeLocation] = useState('')
  const [nodeText, setNodeText] = useState('')
  const [nodeIsEnding, setNodeIsEnding] = useState(false)
  const [nodeEndingType, setNodeEndingType] = useState('good')
  const [nodeEndingTeaser, setNodeEndingTeaser] = useState('')

  // Choice modal state
  const [choiceModalNodeId, setChoiceModalNodeId] = useState(null)
  const [choiceText, setChoiceText] = useState('')
  const [choiceTargetId, setChoiceTargetId] = useState('')
  const pitchToastRef = useRef('')

  useEffect(() => {
    const load = async () => {
      if (paramStoryId) {
        try {
          const res = await axiosClient.get(`/Stories/${encodeURIComponent(paramStoryId)}`)
          const s = res.data
          if (!Array.isArray(s.nodes)) s.nodes = s.nodes ? Object.values(s.nodes) : []
          setStory(s)
          setTitle(s.title || '')
          setAuthor(s.author || user?.name || 'Admin')
          setGenre(s.genre || 'Fantasy')
          setDescription(s.description || '')
          setImageURL(s.imageURL || '')
        } catch {
          showToast('LOAD FAILED', 'Could not load story for editing.', '⚠️')
        }
      } else if (fromPitch) {
        try {
          const res = await axiosClient.get(`/ReaderStories?id=${encodeURIComponent(fromPitch)}`)
          const found = (Array.isArray(res.data) ? res.data : []).find((p) => p.id === fromPitch)
          if (found) {
            setTitle(found.title || '')
            setDescription(found.description || '')
            setGenre(found.genre || 'Fantasy')
            if (pitchToastRef.current !== fromPitch) {
              pitchToastRef.current = fromPitch
              showToast('PITCH LOADED ✨', 'Pre-filled metadata from approved reader pitch!', '📝')
            }
          }
        } catch {
          // Ignore
        }
      }
    }
    load()
  }, [paramStoryId, fromPitch])

  const handleSaveMetadata = async (e) => {
    e.preventDefault()
    if (!title.trim()) {
      showToast('MISSING TITLE', 'Please enter a story title.', '⚠️')
      return
    }

    try {
      setSavingMeta(true)
      if (story?.id) {
        const res = await axiosClient.patch(`/Stories/${story.id}`, {
          title: title.trim(),
          author: author.trim() || 'Admin',
          genre,
          description: description.trim(),
          imageURL: imageURL.trim(),
        })
        setStory(res.data)
        invalidateCache('/Stories')
        showToast('METADATA SAVED', 'Story metadata updated in MongoDB Atlas!', '💾')
      } else {
        const newId = `story_${Date.now()}`
        const res = await axiosClient.post('/Stories', {
          id: newId,
          title: title.trim(),
          author: author.trim() || 'Admin',
          genre,
          status: 'draft',
          description: description.trim(),
          imageURL: imageURL.trim(),
          nodes: [],
          startNodeId: null,
        })
        setStory(res.data)
        invalidateCache('/Stories')
        showToast('DRAFT CREATED', 'Story draft created! Now add scene nodes below.', '✨')
        navigate(`/admin/editor/${encodeURIComponent(res.data.id)}`, { replace: true })
      }
    } catch (err) {
      showToast('SAVE FAILED', err.response?.data?.error || 'Could not save story metadata.', '⚠️')
    } finally {
      setSavingMeta(false)
    }
  }

  const openAddNode = () => {
    if (!story?.id) {
      showToast('SAVE METADATA FIRST', 'Please save story metadata before adding scene nodes.', '⚠️')
      return
    }
    setEditingNodeId(null)
    setNodeTitle('')
    setNodeLocation('')
    setNodeText('')
    setNodeIsEnding(false)
    setNodeEndingType('good')
    setNodeEndingTeaser('')
    setNodeModalOpen(true)
  }

  const openEditNode = (node) => {
    setEditingNodeId(node.id)
    setNodeTitle(node.title || '')
    setNodeLocation(node.location || '')
    setNodeText(node.text || '')
    setNodeIsEnding(Boolean(node.isEnding))
    setNodeEndingType(node.endingType || 'good')
    setNodeEndingTeaser(node.endingTeaser || '')
    setNodeModalOpen(true)
  }

  const handleSaveNode = async (e) => {
    e.preventDefault()
    if (!story?.id || !nodeTitle.trim()) return

    const existingNodes = Array.isArray(story.nodes) ? [...story.nodes] : []
    let updatedNodes = existingNodes
    let updatedStartId = story.startNodeId

    if (editingNodeId) {
      updatedNodes = existingNodes.map((n) =>
        n.id === editingNodeId
          ? {
              ...n,
              title: nodeTitle.trim(),
              location: nodeLocation.trim() || 'Unknown Location',
              text: nodeText.trim(),
              isEnding: nodeIsEnding,
              endingType: nodeIsEnding ? nodeEndingType : null,
              endingTeaser: nodeIsEnding ? nodeEndingTeaser.trim() : '',
            }
          : n
      )
    } else {
      const newNode = {
        id: crypto.randomUUID(),
        title: nodeTitle.trim(),
        location: nodeLocation.trim() || 'Unknown Location',
        text: nodeText.trim(),
        isEnding: nodeIsEnding,
        endingType: nodeIsEnding ? nodeEndingType : null,
        endingTeaser: nodeIsEnding ? nodeEndingTeaser.trim() : '',
        choices: [],
      }
      updatedNodes.push(newNode)
      if (!updatedStartId) updatedStartId = newNode.id
    }

    try {
      const res = await axiosClient.patch(`/Stories/${story.id}`, {
        nodes: updatedNodes,
        startNodeId: updatedStartId,
      })
      setStory(res.data)
      invalidateCache('/Stories')
      setNodeModalOpen(false)
      showToast('SCENE SAVED', 'Scene graph updated.', '🧩')
    } catch {
      showToast('SAVE FAILED', 'Could not save scene node.', '⚠️')
    }
  }

  const handleDeleteNode = async (nodeId) => {
    if (!window.confirm('Delete this scene node and any choices pointing to it?')) return
    const updatedNodes = (story.nodes || [])
      .filter((n) => n.id !== nodeId)
      .map((n) => ({
        ...n,
        choices: (n.choices || []).filter((c) => c.targetNodeId !== nodeId),
      }))
    const updatedStartId =
      story.startNodeId === nodeId ? (updatedNodes[0]?.id || null) : story.startNodeId

    try {
      const res = await axiosClient.patch(`/Stories/${story.id}`, {
        nodes: updatedNodes,
        startNodeId: updatedStartId,
      })
      setStory(res.data)
      invalidateCache('/Stories')
      showToast('SCENE DELETED', 'Node removed from graph.', '🗑️')
    } catch {
      showToast('DELETE FAILED', 'Could not delete scene node.', '⚠️')
    }
  }

  const handleSetStartNode = async (nodeId) => {
    try {
      const res = await axiosClient.patch(`/Stories/${story.id}`, { startNodeId: nodeId })
      setStory(res.data)
      invalidateCache('/Stories')
      showToast('START NODE UPDATED', 'Entry scene updated!', '🚩')
    } catch {
      showToast('UPDATE FAILED', 'Could not update start node.', '⚠️')
    }
  }

  const handleAddChoice = async (e) => {
    e.preventDefault()
    if (!choiceModalNodeId || !choiceText.trim() || !choiceTargetId) return

    const updatedNodes = (story.nodes || []).map((n) =>
      n.id === choiceModalNodeId
        ? {
            ...n,
            choices: [
              ...(n.choices || []),
              { id: crypto.randomUUID(), text: choiceText.trim(), targetNodeId: choiceTargetId },
            ],
          }
        : n
    )

    try {
      const res = await axiosClient.patch(`/Stories/${story.id}`, { nodes: updatedNodes })
      setStory(res.data)
      invalidateCache('/Stories')
      setChoiceModalNodeId(null)
      setChoiceText('')
      setChoiceTargetId('')
      showToast('CHOICE ADDED', 'Branching edge connected!', '🔀')
    } catch {
      showToast('SAVE FAILED', 'Could not add choice.', '⚠️')
    }
  }

  const handleDeleteChoice = async (nodeId, choiceId) => {
    const updatedNodes = (story.nodes || []).map((n) =>
      n.id === nodeId
        ? { ...n, choices: (n.choices || []).filter((c) => c.id !== choiceId) }
        : n
    )
    try {
      const res = await axiosClient.patch(`/Stories/${story.id}`, { nodes: updatedNodes })
      setStory(res.data)
      invalidateCache('/Stories')
    } catch {
      showToast('DELETE FAILED', 'Could not remove choice.', '⚠️')
    }
  }

  const handlePublish = async () => {
    if (!story?.id || !title.trim()) {
      showToast('CANNOT PUBLISH', 'Please save Story Metadata first.', '⚠️')
      return
    }
    if (!story.nodes || story.nodes.length === 0) {
      showToast('CANNOT PUBLISH', 'Add at least 1 Scene Node before publishing.', '⚠️')
      return
    }
    try {
      const res = await axiosClient.patch(`/Stories/${story.id}`, { status: 'published' })
      setStory(res.data)
      invalidateCache('/Stories')
      showToast('PUBLISHED! 🎉', 'Story is now live in the Reader Story Library!', '🌐')
    } catch {
      showToast('PUBLISH FAILED', 'Could not publish story.', '⚠️')
    }
  }

  const nodes = Array.isArray(story?.nodes) ? story.nodes : []

  return (
    <>
    <div className="admin-container">
      <main>
        {/* Title Bar matching add_stories.html */}
        <div className="editor-header">
          <div>
            <h2>{story?.id ? `EDIT STORY: ${story.title}` : 'CREATE NEW STORY'}</h2>
            <p style={{ fontWeight: 700, color: 'var(--color-carbon)' }}>
              Define narrative metadata, scene, choices, and directed graph connections.
            </p>
          </div>
          <div className="header-actions" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <Link to="/admin" className="secondary-btn" style={{ textDecoration: 'none' }}>
              ← Back to Dashboard
            </Link>
            {story?.id && (
              <Link
                to={`/admin/preview/${encodeURIComponent(story.id)}`}
                className="secondary-btn"
                style={{ textDecoration: 'none' }}
              >
                👁️ Preview Story
              </Link>
            )}
            <button type="button" onClick={handlePublish} className="primary-btn">
              🚀 {story?.status === 'published' ? 'Published (Live)' : 'Publish Story'}
            </button>
          </div>
        </div>

        {/* 1. Metadata Form Section */}
        <section className="editor-card">
          <h3 style={{ marginBottom: '20px', fontSize: '24px' }}>STORY METADATA</h3>
          <form onSubmit={handleSaveMetadata} id="storyForm">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
              <div className="form-group">
                <label htmlFor="storyTitle">STORY TITLE *</label>
                <input
                  id="storyTitle"
                  type="text"
                  placeholder="Untitled Story"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="storyAuthor">AUTHOR NAME *</label>
                <input
                  id="storyAuthor"
                  type="text"
                  placeholder="e.g. Admin / Detective Reyes"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="storyGenre">GENRE *</label>
                <select id="storyGenre" value={genre} onChange={(e) => setGenre(e.target.value)} required>
                  {GENRES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="storyDescr">STORY DESCRIPTION *</label>
              <textarea
                id="storyDescr"
                rows={3}
                placeholder="Brief synopsis of the interactive adventure..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="storyImage">COVER IMAGE URL</label>
              <input
                id="storyImage"
                type="url"
                placeholder="https://images.unsplash.com/..."
                value={imageURL}
                onChange={(e) => setImageURL(e.target.value)}
              />
            </div>

            <div className="form-actions">
              <button type="submit" disabled={savingMeta} className="primary-btn">
                {savingMeta ? 'Saving...' : story?.id ? '💾 Save Story Metadata' : '💾 Save Draft & Enable Nodes'}
              </button>
            </div>
          </form>
        </section>

        {/* 2. Scenes / Nodes Section matching add_stories.html & stories.js */}
        <section className="nodes-section">
          <div className="nodes-header">
            <div>
              <h2 style={{ fontSize: '32px' }}>STORY NODES &amp; SCENE GRAPH</h2>
              <p style={{ fontWeight: 700, color: 'var(--color-carbon)' }}>
                Scenes represent vertices; choices represent directed edges connecting one scene to another.
              </p>
            </div>
            <button type="button" onClick={openAddNode} className="primary-btn">
              + Add Scene Node
            </button>
          </div>
        </section>

        <div id="nodeHidden" className="nodes-container">
          {nodes.length === 0 ? (
            <div
              style={{
                border: '3px dashed var(--color-carbon)',
                borderRadius: 'var(--radius-card-lg)',
                padding: '48px 24px',
                textAlign: 'center',
                background: '#ffffff',
                boxShadow: 'var(--shadow-cut)',
                marginTop: '24px',
              }}
            >
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '32px', textTransform: 'uppercase', marginBottom: '12px' }}>
                NO SCENE NODES ADDED
              </h2>
              <p style={{ fontWeight: 700, fontSize: '15px' }}>
                Save metadata first, then click &ldquo;+ Add Scene Node&rdquo; above to add scenes for your story.
              </p>
            </div>
          ) : (
            nodes.map((node, index) => {
              const isStart = story?.startNodeId === node.id
              const typeRaw = (node.endingType || 'good').toLowerCase()
              const endEmoji = typeRaw === 'good' ? '🏆' : typeRaw === 'bad' ? '💀' : typeRaw === 'tragic' ? '😢' : '⚖️'
              const bgBadge =
                typeRaw === 'good' ? '#34d399' : typeRaw === 'bad' ? '#f87171' : typeRaw === 'tragic' ? '#fb923c' : '#fbbf24'
              const accent =
                typeRaw === 'good' ? '#22c55e' : typeRaw === 'bad' ? '#ef4444' : typeRaw === 'tragic' ? '#f97316' : '#f59e0b'
              const cardBg =
                typeRaw === 'good' ? '#f0fff4' : typeRaw === 'bad' ? '#fff0f0' : typeRaw === 'tragic' ? '#fff7ed' : '#fffbeb'

              const cardClass = `node-card${isStart ? ' is-start' : ''}${node.isEnding ? ' is-ending' : ''}`
              const endingStyle =
                !isStart && node.isEnding
                  ? { borderLeft: `8px solid ${accent}`, background: cardBg }
                  : undefined

              return (
                <div key={node.id} className={cardClass} style={endingStyle}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flex: 1, minWidth: '260px' }}>
                      <h3 style={{ fontSize: '20px', fontWeight: 800, margin: 0, lineHeight: 1.25 }}>
                        #{index + 1}. {node.title}
                      </h3>
                      {isStart && <span className="badge-start">🚀 START NODE</span>}
                      {!isStart && node.isEnding && (
                        <span className="badge-ending" style={{ background: bgBadge }}>
                          {endEmoji} {typeRaw.toUpperCase()} ENDING
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', marginLeft: 'auto' }}>
                      {!isStart && !node.isEnding && (
                        <button type="button" className="nav-pill" onClick={() => handleSetStartNode(node.id)}>
                          🚀 Set as Start
                        </button>
                      )}
                      <button type="button" className="nav-pill" onClick={() => openEditNode(node)}>
                        ✏️ Edit Node
                      </button>
                      <button type="button" className="danger-btn" onClick={() => handleDeleteNode(node.id)}>
                        🗑️ Delete Node
                      </button>
                    </div>
                  </div>

                  <div className="node-text-box">
                    <p style={{ fontSize: '15px', lineHeight: 1.6, color: 'var(--color-carbon)', marginBottom: '8px' }}>
                      {node.text}
                    </p>
                    <div style={{ color: 'var(--color-voltage-violet)', fontWeight: 700, fontSize: '13px' }}>
                      📍 Location: {node.location || 'Not specified'}
                    </div>
                  </div>

                  <hr style={{ border: 0, borderTop: '2px solid var(--color-carbon)', margin: '20px 0' }} />

                  <div style={{ marginTop: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                      <h4 style={{ color: 'var(--color-voltage-violet)', fontWeight: 800, fontSize: '15px', textTransform: 'uppercase' }}>
                        CHOICES / OUTGOING EDGES ({(node.choices || []).length})
                      </h4>
                      {!node.isEnding ? (
                        <button
                          type="button"
                          className="nav-pill"
                          onClick={() => {
                            setChoiceModalNodeId(node.id)
                            setChoiceText('')
                            setChoiceTargetId(nodes.find((n) => n.id !== node.id)?.id || node.id)
                          }}
                        >
                          + Add Choice
                        </button>
                      ) : (
                        <span style={{ color: 'var(--color-voltage-violet)', fontSize: '12px', fontWeight: 700 }}>
                          Ending nodes need no outgoing choices
                        </span>
                      )}
                    </div>

                    {(node.choices || []).length > 0 ? (
                      <div>
                        {(node.choices || []).map((c) => {
                          const target = nodes.find((n) => n.id === c.targetNodeId)
                          return (
                            <div key={c.id} className="choice-item-card">
                              <div style={{ fontWeight: 700, fontSize: '14px' }}>
                                👉 <strong>{c.text}</strong>
                                <span style={{ fontWeight: 500, color: '#555', fontSize: '13px' }}>
                                  {' '}
                                  → {target ? target.title : c.targetNodeId}
                                </span>
                              </div>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <button type="button" className="danger-btn" onClick={() => handleDeleteChoice(node.id, c.id)}>
                                  🗑️ Delete
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      !node.isEnding && (
                        <p style={{ fontStyle: 'italic', color: '#666', marginTop: '10px', fontSize: '14px' }}>
                          No choices added yet.
                        </p>
                      )
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </main>

      {/* Node Modal matching add_stories.html */}
      {nodeModalOpen && (
        <div className="modal" onClick={() => setNodeModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '24px' }}>{editingNodeId ? 'EDIT SCENE NODE' : 'ADD SCENE NODE'}</h3>
              <button type="button" onClick={() => setNodeModalOpen(false)} className="close-btn">
                &times;
              </button>
            </div>
            <form onSubmit={handleSaveNode}>
              <div className="form-group">
                <label htmlFor="nodeTitleInput">Scene Title *</label>
                <input
                  id="nodeTitleInput"
                  type="text"
                  placeholder="e.g. The Dark Forest"
                  value={nodeTitle}
                  onChange={(e) => setNodeTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="nodeTextInput">Scene Text / Narrative *</label>
                <textarea
                  id="nodeTextInput"
                  rows={5}
                  placeholder="Describe what happens in this scene..."
                  value={nodeText}
                  onChange={(e) => setNodeText(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="nodeLocationInput">Location Name</label>
                <input
                  id="nodeLocationInput"
                  type="text"
                  placeholder="e.g. Whispering Woods"
                  value={nodeLocation}
                  onChange={(e) => setNodeLocation(e.target.value)}
                />
              </div>

              <div className="form-group checkbox-group" style={{ marginTop: '12px' }}>
                <label>
                  <input
                    type="checkbox"
                    checked={nodeIsEnding}
                    onChange={(e) => setNodeIsEnding(e.target.checked)}
                  />
                  <strong>THIS NODE IS A STORY ENDING</strong>
                </label>
              </div>

              {nodeIsEnding && (
                <div className="form-group">
                  <label htmlFor="endingTypeSelect">Ending Classification</label>
                  <select
                    id="endingTypeSelect"
                    value={nodeEndingType}
                    onChange={(e) => setNodeEndingType(e.target.value)}
                    style={{ marginBottom: '12px' }}
                  >
                    <option value="good">Good Ending 🏆</option>
                    <option value="bad">Bad Ending 💀</option>
                    <option value="neutral">Neutral Ending ⚖️</option>
                    <option value="tragic">Tragic Ending 😢</option>
                    <option value="secret">Secret / True Ending ✨</option>
                  </select>

                  <label htmlFor="endingTeaserInput">Locked Ending Clue / Teaser</label>
                  <input
                    id="endingTeaserInput"
                    type="text"
                    placeholder="e.g. Make a bolder choice at Scene 2 to unlock this fate..."
                    value={nodeEndingTeaser}
                    onChange={(e) => setNodeEndingTeaser(e.target.value)}
                  />
                </div>
              )}

              <div className="form-actions">
                <button type="button" className="secondary-btn" onClick={() => setNodeModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="primary-btn">
                  Save Node
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Choice Modal matching add_stories.html */}
      {choiceModalNodeId && (
        <div className="modal" onClick={() => setChoiceModalNodeId(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>ADD CHOICE</h3>
              <button type="button" className="close-btn" onClick={() => setChoiceModalNodeId(null)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleAddChoice}>
              <div className="form-group">
                <label htmlFor="choiceTextInput">CHOICE TEXT</label>
                <input
                  id="choiceTextInput"
                  type="text"
                  placeholder="e.g. Enter the forest"
                  value={choiceText}
                  onChange={(e) => setChoiceText(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="targetNodeSelect">TARGET NODE</label>
                <select
                  id="targetNodeSelect"
                  value={choiceTargetId}
                  onChange={(e) => setChoiceTargetId(e.target.value)}
                  required
                >
                  <option value="">Select Target Node</option>
                  {nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.title} ({n.location || 'Scene'})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="secondary-btn" onClick={() => setChoiceModalNodeId(null)}>
                  Cancel
                </button>
                <button type="submit" className="primary-btn">
                  Save Choice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      </div>
      <footer>Dynamic Story Engine &bull; Admin Portal &bull; Slush Theme</footer>
    </>
  )
}

export default StoryEditorPage
