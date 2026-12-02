import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import axiosClient from '../api/axiosClient'
import '../styles/legacy/admin.css'

const PreviewPage = () => {
  const { storyId } = useParams()
  const [story, setStory] = useState(null)
  const [currentNode, setCurrentNode] = useState(null)
  const [path, setPath] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        const res = await axiosClient.get(`/Stories/${encodeURIComponent(storyId)}`)
        const s = res.data
        if (!Array.isArray(s.nodes)) s.nodes = s.nodes ? Object.values(s.nodes) : []
        const start = s.nodes.find((n) => n.id === s.startNodeId) || s.nodes[0] || null
        setStory(s)
        setCurrentNode(start)
        if (start) {
          setPath([{ nodeId: start.id, title: start.title || 'Scene' }])
        }
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [storyId])

  const pickChoice = (choice) => {
    const next = story?.nodes?.find((n) => n.id === choice.targetNodeId)
    if (!next) return
    setCurrentNode(next)
    setPath((prev) => [...prev, { nodeId: next.id, title: next.title || 'Scene' }])
  }

  const retreat = () => {
    if (path.length <= 1) return
    const nextPath = path.slice(0, -1)
    const prevStep = nextPath[nextPath.length - 1]
    const prevNode = story.nodes.find((n) => n.id === prevStep.nodeId)
    if (prevNode) {
      setCurrentNode(prevNode)
      setPath(nextPath)
    }
  }

  const restart = () => {
    if (!story) return
    const start = story.nodes.find((n) => n.id === story.startNodeId) || story.nodes[0]
    setCurrentNode(start)
    setPath(start ? [{ nodeId: start.id, title: start.title || 'Scene' }] : [])
  }

  if (loading) {
    return (
      <main style={{ maxWidth: '800px', margin: '40px auto', padding: '24px', textAlign: 'center', fontWeight: 800 }}>
        Loading Admin Preview...
      </main>
    )
  }

  if (!story || !currentNode) {
    return (
      <main style={{ maxWidth: '600px', margin: '40px auto', padding: '24px', textAlign: 'center' }}>
        <h2 style={{ fontWeight: 900, marginBottom: '12px' }}>Story has no scenes yet</h2>
        <Link to="/admin" className="primary-btn" style={{ textDecoration: 'none' }}>
          ← Back to Admin Dashboard
        </Link>
      </main>
    )
  }

  return (
    <main style={{ maxWidth: '860px', margin: '0 auto', padding: '28px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '10px' }}>
          <Link to="/admin" className="secondary-btn" style={{ textDecoration: 'none' }}>
            ← Admin Dashboard
          </Link>
          <Link to={`/admin/editor/${encodeURIComponent(story.id)}`} className="btn-edit" style={{ textDecoration: 'none' }}>
            ✏️ Edit in Builder
          </Link>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button type="button" className="secondary-btn" onClick={retreat} disabled={path.length <= 1}>
            ⏪ Retreat
          </button>
          <button type="button" className="secondary-btn" onClick={restart}>
            ↻ Restart
          </button>
        </div>
      </div>

      <div
        style={{
          background: '#fff',
          border: '4px solid #000',
          borderRadius: '24px',
          padding: '28px',
          boxShadow: '8px 8px 0px #000',
          marginBottom: '20px',
        }}
      >
        <div style={{ marginBottom: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <span className="badge-genre">ADMIN PREVIEW (READ-ONLY)</span>
          <span className="badge-status status-published">📍 {currentNode.location || 'Unknown Location'}</span>
        </div>

        <h1 style={{ fontSize: '28px', fontWeight: 900, marginBottom: '12px' }}>{currentNode.title}</h1>
        <p style={{ fontSize: '16px', lineHeight: 1.65, marginBottom: '24px' }}>{currentNode.text}</p>

        {!currentNode.isEnding ? (
          <div style={{ display: 'grid', gap: '10px' }}>
            {(currentNode.choices || []).map((c) => (
              <button
                key={c.id || c.targetNodeId}
                type="button"
                onClick={() => pickChoice(c)}
                style={{
                  textAlign: 'left',
                  padding: '14px 18px',
                  background: '#fef08a',
                  border: '2.5px solid #000',
                  borderRadius: '14px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: '3px 3px 0px #000',
                }}
              >
                ➜ {c.text}
              </button>
            ))}
          </div>
        ) : (
          <div style={{ background: '#dcfce7', border: '2.5px solid #000', borderRadius: '16px', padding: '18px' }}>
            <strong>🏆 Terminal Ending: {currentNode.endingType || 'Complete'}</strong>
          </div>
        )}
      </div>

      <div style={{ background: '#fff', border: '2.5px solid #000', borderRadius: '16px', padding: '14px 18px', fontSize: '13px', fontWeight: 700 }}>
        🧭 Path: {path.map((p) => p.title).join(' → ')}
      </div>
    </main>
  )
}

export default PreviewPage
