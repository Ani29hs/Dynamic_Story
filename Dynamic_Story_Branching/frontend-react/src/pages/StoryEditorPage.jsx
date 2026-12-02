import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import axiosClient from '../api/axiosClient'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import '../styles/legacy/stories.css'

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
          const res = await axiosClient.get('/ReaderStories')
          const found = (Array.isArray(res.data) ? res.data : []).find((p) => p.id === fromPitch)
          if (found) {
            setTitle(found.title || '')
            setDescription(found.description || '')
            setGenre(found.genre || 'Fantasy')
            showToast('PITCH LOADED ✨', 'Pre-filled metadata from approved reader pitch!', '📝')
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
      showToast('SCENE DELETED', 'Node removed from graph.', '🗑️')
    } catch {
      showToast('DELETE FAILED', 'Could not delete scene node.', '⚠️')
    }
  }

  const handleSetStartNode = async (nodeId) => {
    try {
      const res = await axiosClient.patch(`/Stories/${story.id}`, { startNodeId: nodeId })
      setStory(res.data)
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
      showToast('PUBLISHED! 🎉', 'Story is now live in the Reader Story Library!', '🌐')
    } catch {
      showToast('PUBLISH FAILED', 'Could not publish story.', '⚠️')
    }
  }

  const nodes = Array.isArray(story?.nodes) ? story.nodes : []

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
        <Link to="/admin" className="secondary-btn" style={{ textDecoration: 'none' }}>
          ← Back to Admin Dashboard
        </Link>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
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
            🌐 {story?.status === 'published' ? 'Published (Live)' : 'Publish Story'}
          </button>
        </div>
      </div>

      {/* Metadata Form */}
      <form
        onSubmit={handleSaveMetadata}
        style={{
          background: '#fff',
          border: '3px solid #000',
          borderRadius: '24px',
          padding: '28px',
          boxShadow: '6px 6px 0px #000',
          marginBottom: '28px',
        }}
      >
        <h1 style={{ fontSize: '24px', fontWeight: 900, marginBottom: '16px' }}>
          {story?.id ? `✏️ Edit Story: ${story.title}` : '✨ Create New Branching Story'}
        </h1>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '14px' }}>
          <div>
            <label style={{ display: 'block', fontWeight: 800, fontSize: '12px', marginBottom: '6px' }}>TITLE</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              style={{ width: '100%', padding: '10px 12px', border: '2px solid #000', borderRadius: '12px', fontWeight: 600 }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontWeight: 800, fontSize: '12px', marginBottom: '6px' }}>AUTHOR</label>
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              style={{ width: '100%', padding: '10px 12px', border: '2px solid #000', borderRadius: '12px', fontWeight: 600 }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontWeight: 800, fontSize: '12px', marginBottom: '6px' }}>GENRE</label>
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              style={{ width: '100%', padding: '10px 12px', border: '2px solid #000', borderRadius: '12px', fontWeight: 700 }}
            >
              {GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ marginBottom: '14px' }}>
          <label style={{ display: 'block', fontWeight: 800, fontSize: '12px', marginBottom: '6px' }}>COVER IMAGE URL</label>
          <input
            type="text"
            value={imageURL}
            onChange={(e) => setImageURL(e.target.value)}
            placeholder="https://images.unsplash.com/..."
            style={{ width: '100%', padding: '10px 12px', border: '2px solid #000', borderRadius: '12px', fontWeight: 600 }}
          />
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontWeight: 800, fontSize: '12px', marginBottom: '6px' }}>DESCRIPTION</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            style={{ width: '100%', padding: '10px 12px', border: '2px solid #000', borderRadius: '12px', fontWeight: 600 }}
          />
        </div>

        <button type="submit" disabled={savingMeta} className="primary-btn">
          {savingMeta ? 'SAVING...' : story?.id ? '💾 Update Metadata' : '💾 Save Draft & Enable Nodes'}
        </button>
      </form>

      {/* Scene Graph Nodes */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h2 style={{ fontSize: '22px', fontWeight: 900 }}>🧩 Scene Graph ({nodes.length} Nodes)</h2>
        <button type="button" onClick={openAddNode} className="primary-btn">
          + Add Scene Node
        </button>
      </div>

      {nodes.length === 0 ? (
        <div
          style={{
            background: '#fff',
            border: '3px dashed #000',
            borderRadius: '20px',
            padding: '40px',
            textAlign: 'center',
          }}
        >
          <h3 style={{ fontWeight: 900, marginBottom: '6px' }}>No Scene Nodes Added</h3>
          <p style={{ fontWeight: 600, color: '#64748b' }}>
            Save metadata first, then click &ldquo;+ Add Scene Node&rdquo; to build your story graph.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {nodes.map((node) => {
            const isStart = story.startNodeId === node.id
            return (
              <div
                key={node.id}
                style={{
                  background: '#fff',
                  border: '3px solid #000',
                  borderRadius: '20px',
                  padding: '20px',
                  boxShadow: '5px 5px 0px #000',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '10px' }}>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    {isStart && (
                      <span style={{ background: '#ffde59', border: '2px solid #000', borderRadius: '100px', padding: '2px 10px', fontSize: '11px', fontWeight: 900 }}>
                        🚩 START NODE
                      </span>
                    )}
                    {node.isEnding && (
                      <span style={{ background: '#dcfce7', border: '2px solid #000', borderRadius: '100px', padding: '2px 10px', fontSize: '11px', fontWeight: 900 }}>
                        🏆 ENDING ({node.endingType || 'good'})
                      </span>
                    )}
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                      📍 {node.location || 'Unknown Location'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {!isStart && (
                      <button type="button" className="secondary-btn" onClick={() => handleSetStartNode(node.id)}>
                        🚩 Set Start
                      </button>
                    )}
                    <button type="button" className="btn-edit" onClick={() => openEditNode(node)}>
                      ✏️ Edit
                    </button>
                    <button type="button" className="btn-delete" onClick={() => handleDeleteNode(node.id)}>
                      🗑️ Delete
                    </button>
                  </div>
                </div>

                <h3 style={{ fontSize: '18px', fontWeight: 900, marginBottom: '6px' }}>{node.title}</h3>
                <p style={{ fontSize: '14px', color: '#334155', marginBottom: '12px' }}>{node.text}</p>

                {!node.isEnding && (
                  <div style={{ background: '#f8fafc', border: '2px solid #000', borderRadius: '14px', padding: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <strong style={{ fontSize: '12px' }}>CHOICES ({(node.choices || []).length})</strong>
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => {
                          setChoiceModalNodeId(node.id)
                          setChoiceText('')
                          setChoiceTargetId(nodes.find((n) => n.id !== node.id)?.id || node.id)
                        }}
                      >
                        + Add Choice
                      </button>
                    </div>
                    {(node.choices || []).map((c) => {
                      const target = nodes.find((n) => n.id === c.targetNodeId)
                      return (
                        <div
                          key={c.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            background: '#fff',
                            border: '1.5px solid #000',
                            borderRadius: '10px',
                            padding: '8px 12px',
                            marginTop: '6px',
                            fontSize: '13px',
                            fontWeight: 700,
                          }}
                        >
                          <span>
                            ➜ {c.text} → <em>{target ? target.title : c.targetNodeId}</em>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteChoice(node.id, c.id)}
                            style={{ color: '#dc2626', fontWeight: 900, cursor: 'pointer', background: 'none', border: 'none' }}
                          >
                            ✕
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Node Modal */}
      {nodeModalOpen && (
        <div
          onClick={() => setNodeModalOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 50 }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveNode}
            style={{ background: '#fff', border: '4px solid #000', borderRadius: '24px', padding: '24px', maxWidth: '520px', width: '100%', boxShadow: '8px 8px 0px #000' }}
          >
            <h3 style={{ fontSize: '20px', fontWeight: 900, marginBottom: '14px' }}>
              {editingNodeId ? '✏️ Edit Scene Node' : '➕ Add Scene Node'}
            </h3>

            <div style={{ display: 'grid', gap: '12px' }}>
              <input
                type="text"
                placeholder="Scene Title"
                value={nodeTitle}
                onChange={(e) => setNodeTitle(e.target.value)}
                required
                style={{ padding: '10px', border: '2px solid #000', borderRadius: '10px', fontWeight: 600 }}
              />
              <input
                type="text"
                placeholder="Location (e.g. Whispering Forest)"
                value={nodeLocation}
                onChange={(e) => setNodeLocation(e.target.value)}
                style={{ padding: '10px', border: '2px solid #000', borderRadius: '10px', fontWeight: 600 }}
              />
              <textarea
                rows={4}
                placeholder="Scene narrative description..."
                value={nodeText}
                onChange={(e) => setNodeText(e.target.value)}
                required
                style={{ padding: '10px', border: '2px solid #000', borderRadius: '10px', fontWeight: 600 }}
              />

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '13px' }}>
                <input
                  type="checkbox"
                  checked={nodeIsEnding}
                  onChange={(e) => setNodeIsEnding(e.target.checked)}
                />
                Mark as Terminal Ending Node
              </label>

              {nodeIsEnding && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <select
                    value={nodeEndingType}
                    onChange={(e) => setNodeEndingType(e.target.value)}
                    style={{ padding: '8px', border: '2px solid #000', borderRadius: '10px', fontWeight: 700 }}
                  >
                    <option value="good">Good Ending</option>
                    <option value="neutral">Neutral Ending</option>
                    <option value="bad">Bad Ending</option>
                    <option value="secret">Secret Ending</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Ending Teaser"
                    value={nodeEndingTeaser}
                    onChange={(e) => setNodeEndingTeaser(e.target.value)}
                    style={{ padding: '8px', border: '2px solid #000', borderRadius: '10px', fontWeight: 600 }}
                  />
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button type="submit" className="primary-btn">
                  💾 Save Scene
                </button>
                <button type="button" className="secondary-btn" onClick={() => setNodeModalOpen(false)}>
                  Cancel
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Choice Modal */}
      {choiceModalNodeId && (
        <div
          onClick={() => setChoiceModalNodeId(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 50 }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAddChoice}
            style={{ background: '#fff', border: '4px solid #000', borderRadius: '24px', padding: '24px', maxWidth: '460px', width: '100%', boxShadow: '8px 8px 0px #000' }}
          >
            <h3 style={{ fontSize: '18px', fontWeight: 900, marginBottom: '12px' }}>🔀 Add Branching Choice</h3>
            <div style={{ display: 'grid', gap: '12px' }}>
              <input
                type="text"
                placeholder="Choice button label..."
                value={choiceText}
                onChange={(e) => setChoiceText(e.target.value)}
                required
                style={{ padding: '10px', border: '2px solid #000', borderRadius: '10px', fontWeight: 600 }}
              />
              <select
                value={choiceTargetId}
                onChange={(e) => setChoiceTargetId(e.target.value)}
                required
                style={{ padding: '10px', border: '2px solid #000', borderRadius: '10px', fontWeight: 700 }}
              >
                <option value="">Select destination scene...</option>
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.title} ({n.location})
                  </option>
                ))}
              </select>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="primary-btn">
                  Add Choice
                </button>
                <button type="button" className="secondary-btn" onClick={() => setChoiceModalNodeId(null)}>
                  Cancel
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default StoryEditorPage
