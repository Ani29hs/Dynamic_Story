import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { cachedGet } from '../api/queryCache'

const PreviewPage = () => {
  const { storyId } = useParams()
  const navigate = useNavigate()
  const [allStories, setAllStories] = useState([])
  const [story, setStory] = useState(null)
  const [currentNode, setCurrentNode] = useState(null)
  const [path, setPath] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const activateStory = (s) => {
    if (!s) return
    const copy = { ...s }
    if (!Array.isArray(copy.nodes)) copy.nodes = copy.nodes ? Object.values(copy.nodes) : []
    const start = copy.nodes.find((n) => n.id === copy.startNodeId) || copy.nodes[0] || null
    setStory(copy)
    setCurrentNode(start)
    setPath(start ? [{ nodeId: start.id, title: start.title || 'Initial Scene' }] : [])
  }

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        setLoading(true)
        setError('')
        const [listRes, targetRes] = await Promise.allSettled([
          cachedGet('/Stories?fields=id,title', { ttlMs: 30000 }),
          storyId
            ? cachedGet(`/Stories/${encodeURIComponent(storyId)}`, { ttlMs: 30000 })
            : Promise.resolve(null),
        ])
        if (cancelled) return
        const list = listRes.status === 'fulfilled' && Array.isArray(listRes.value) ? listRes.value : []
        setAllStories(list)

        let target = targetRes.status === 'fulfilled' && targetRes.value ? targetRes.value : null
        if (!target && storyId && targetRes.status === 'rejected') {
          setError(targetRes.reason?.response?.data?.error || targetRes.reason?.message || 'Could not load story for preview.')
          return
        }
        if (!target && !storyId && list[0]?.id) {
          target = await cachedGet(`/Stories/${encodeURIComponent(list[0].id)}`, { ttlMs: 30000 })
        }
        if (!cancelled) activateStory(target)
      } catch (err) {
        if (!cancelled) {
          setError(err?.response?.data?.error || err?.message || 'Could not load story for preview.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [storyId])

  const pickChoice = (choice) => {
    const targetId = choice.targetNodeId || choice.destinationNodeId || choice.targetId
    const next = story?.nodes?.find((n) => n.id === targetId)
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
    setPath(start ? [{ nodeId: start.id, title: start.title || 'Initial Scene' }] : [])
  }

  if (loading) {
    return (
      <main className="reader-container" style={{ maxWidth: '800px', margin: '40px auto', padding: '24px', textAlign: 'center', fontWeight: 800 }}>
        Loading Admin Preview...
      </main>
    )
  }

  if (error) {
    return (
      <main className="reader-container" style={{ maxWidth: '600px', margin: '40px auto', padding: '24px', textAlign: 'center' }}>
        <div style={{ background: '#fee2e2', border: '3px solid #000', borderRadius: '20px', padding: '40px', boxShadow: '6px 6px 0px #000' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', marginBottom: '12px' }}>⚠️ {error}</h2>
          <Link to="/admin" className="primary-btn" style={{ textDecoration: 'none' }}>
            ← Back to Dashboard
          </Link>
        </div>
      </main>
    )
  }

  if (!story || !currentNode) {
    return (
      <main className="reader-container" style={{ maxWidth: '600px', margin: '40px auto', padding: '24px', textAlign: 'center' }}>
        <div style={{ background: 'var(--color-paper-white, #fff)', border: '3px solid #000', borderRadius: '20px', padding: '40px', boxShadow: '6px 6px 0px #000' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', marginBottom: '12px' }}>Story has no scenes yet</h2>
          <Link to="/admin" className="primary-btn" style={{ textDecoration: 'none' }}>
            ← Back to Dashboard
          </Link>
        </div>
      </main>
    )
  }

  const endingType = (currentNode.endingType || 'good').toUpperCase()
  const endingEmoji = endingType === 'GOOD' ? '🏆' : endingType === 'BAD' ? '💀' : '⚖️'
  const endingBg = endingType === 'GOOD' ? '#f0fff4' : endingType === 'BAD' ? '#fff0f0' : '#fffbeb'
  const badgeBg = endingType === 'GOOD' ? '#34d399' : endingType === 'BAD' ? '#f87171' : '#fbbf24'

  return (
    <div style={{ minHeight: 'calc(100vh - 110px)', display: 'flex', flexDirection: 'column', background: 'linear-gradient(135deg, #f0f4ff 0%, #e2e8f0 100%)' }}>
      <main className="reader-container" style={{ padding: '24px 20px', boxSizing: 'border-box', width: '100%', maxWidth: '1000px', margin: '16px auto', flex: '1 0 auto' }}>
        {/* Compact Story Control & Switcher Bar matching preview.html */}
        <section id="storyHeader" style={{ marginBottom: '20px', width: '100%' }}>
          <div style={{ background: '#ffffff', border: '3px solid #000', borderRadius: '100px', padding: '10px 24px', boxShadow: '4px 4px 0px #000', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
            <div id="previewStoryMeta" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 900, fontSize: '15px', color: '#0f172a', fontFamily: 'var(--font-display)' }}>
                {story.title || 'Story Preview'}
              </span>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748b', background: '#f1f5f9', padding: '3px 10px', borderRadius: '100px', border: '1.5px solid #000' }}>
                ✍️ {story.author || 'Anonymous'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginLeft: 'auto' }}>
              <label htmlFor="storySelector" style={{ fontWeight: 800, fontSize: '12.5px', color: '#334155', whiteSpace: 'nowrap' }}>
                📖 Preview Story:
              </label>
              {allStories.length > 0 && (
                <select
                  id="storySelector"
                  aria-label="Preview Story"
                  value={story.id}
                  onChange={async (e) => {
                    const nextId = e.target.value
                    if (nextId) {
                      navigate(`/admin/preview/${encodeURIComponent(nextId)}`, { replace: true })
                    }
                  }}
                  style={{ padding: '7px 18px', border: '2.5px solid #000', borderRadius: '100px', fontWeight: 800, fontSize: '13px', background: '#eff6ff', color: '#0f172a', cursor: 'pointer', outline: 'none', boxShadow: '2px 2px 0px #000', maxWidth: '240px' }}
                >
                  {allStories.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title || 'Untitled'}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={restart}
                className="secondary-btn"
                style={{ padding: '7px 16px', fontSize: '12.5px', fontWeight: 800, borderRadius: '100px', boxShadow: '2px 2px 0px #000', whiteSpace: 'nowrap' }}
              >
                🔄 Restart
              </button>
            </div>
          </div>
        </section>

        {/* Scene Container matching preview.js */}
        <section id="sceneContainer" style={{ width: '100%' }}>
          {currentNode.isEnding ? (
            <div style={{ background: endingBg, border: '3px solid #000', borderRadius: '24px', padding: '36px', boxShadow: '8px 8px 0px #000', textAlign: 'center' }}>
              <div style={{ marginBottom: '20px' }}>
                <span style={{ display: 'inline-block', padding: '8px 24px', background: badgeBg, border: '2.5px solid #000', borderRadius: '100px', fontWeight: 900, fontSize: '14px', boxShadow: '3px 3px 0px #000', textTransform: 'uppercase', color: '#000' }}>
                  {endingEmoji} {endingType} ENDING REACHED
                </span>
              </div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(24px, 4vw, 38px)', marginBottom: '18px', wordBreak: 'break-word', lineHeight: 1.1 }}>
                {currentNode.title}
              </h1>
              <div style={{ background: 'var(--color-sky-wash, #dceeff)', border: '2px solid #000', borderRadius: '16px', padding: '22px', marginBottom: '24px', boxShadow: '4px 4px 0px #000', textAlign: 'left' }}>
                <p style={{ fontSize: '16px', lineHeight: 1.7, fontWeight: 600, color: '#000', margin: 0, whiteSpace: 'pre-line' }}>
                  {currentNode.text}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={restart}
                  className="primary-btn"
                  style={{ width: 'auto', padding: '12px 28px', fontSize: '14px', background: '#ffde59', color: '#000', border: '2.5px solid #000', borderRadius: '100px', boxShadow: '4px 4px 0px #000', fontWeight: 800, cursor: 'pointer' }}
                >
                  🔄 PLAY AGAIN
                </button>
                <Link
                  to="/admin"
                  className="secondary-btn"
                  style={{ width: 'auto', padding: '12px 28px', fontSize: '14px', background: '#ffffff', color: '#000', border: '2.5px solid #000', borderRadius: '100px', boxShadow: '4px 4px 0px #000', fontWeight: 800, textDecoration: 'none' }}
                >
                  ← BACK TO DASHBOARD
                </Link>
              </div>
            </div>
          ) : (
            <div className="play-card" style={{ background: 'var(--color-paper-white, #fff)', border: '3px solid #000', borderRadius: '24px', padding: '28px 24px', boxShadow: '8px 8px 0px #000', width: '100%', boxSizing: 'border-box' }}>
              <div className="scene-badge-row" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '14px' }}>
                <span style={{ display: 'inline-block', padding: '5px 14px', background: 'var(--color-sunburst, #ffd731)', border: '2px solid #000', borderRadius: '100px', fontWeight: 800, fontSize: '12px', boxShadow: '2px 2px 0px #000' }}>
                  {currentNode.location ? `📍 ${currentNode.location.toUpperCase()}` : `📍 SCENE #${path.length}`}
                </span>
                {Array.isArray(currentNode.characters) && currentNode.characters.length > 0 && (
                  <span style={{ fontWeight: 700, fontSize: '13px', color: '#333', lineHeight: 1.4, wordBreak: 'break-word' }}>
                    👥 Present: {currentNode.characters.join(', ')}
                  </span>
                )}
                <span style={{ fontWeight: 800, fontSize: '12px', color: '#5c4ade' }}>👑 ADMIN PREVIEW (READ-ONLY)</span>
              </div>

              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(22px, 3.5vw, 32px)', marginBottom: '16px', lineHeight: 1.15, wordBreak: 'break-word' }}>
                {currentNode.title}
              </h1>

              <div style={{ background: 'var(--color-sky-wash, #dceeff)', border: '2px solid #000', borderRadius: '16px', padding: '18px 20px', marginBottom: '20px', boxShadow: '4px 4px 0px #000' }}>
                <p style={{ fontSize: '15px', lineHeight: 1.7, fontWeight: 600, color: '#000', margin: 0, whiteSpace: 'pre-line' }}>
                  {currentNode.text}
                </p>
              </div>

              <h3 style={{ fontWeight: 800, fontSize: '13px', textTransform: 'uppercase', marginBottom: '12px', color: '#000', letterSpacing: '0.05em' }}>
                WHAT DO YOU DO?
              </h3>

              <div id="readerChoices" style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%' }}>
                {(currentNode.choices || []).length > 0 ? (
                  (currentNode.choices || []).map((c) => {
                    const targetId = c.targetNodeId || c.destinationNodeId || c.targetId
                    const dest = story.nodes.find((n) => n.id === targetId)
                    const destTitle = dest ? dest.title : `Node ID: ${targetId}`
                    return (
                      <button
                        key={c.id || targetId}
                        type="button"
                        className="choice-btn"
                        onClick={() => pickChoice(c)}
                        style={{
                          marginBottom: '10px',
                          width: '100%',
                          padding: '14px 18px',
                          background: '#fff',
                          border: '2px solid #000',
                          borderRadius: '100px',
                          boxShadow: '3px 3px 0px #000',
                          fontWeight: 800,
                          fontSize: '14px',
                          textAlign: 'left',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          boxSizing: 'border-box',
                        }}
                      >
                        <span style={{ wordBreak: 'break-word' }}>👉 {c.text}</span>
                        <span style={{ fontSize: '11px', color: 'var(--color-voltage-violet, #5c4ade)', fontWeight: 700, whiteSpace: 'nowrap', flexShrink: 0 }}>
                          → {destTitle}
                        </span>
                      </button>
                    )
                  })
                ) : (
                  <div style={{ background: '#ffebee', border: '2px solid #000', borderRadius: '14px', padding: '14px', fontWeight: 800, color: '#c62828', marginBottom: '14px', fontSize: '13px' }}>
                    ⚠️ Dead End: This scene has no choices and was not marked as an ending.
                  </div>
                )}

                {path.length > 1 && (
                  <button
                    type="button"
                    onClick={retreat}
                    className="secondary-btn"
                    style={{ width: '100%', marginTop: '6px', padding: '12px 18px', borderRadius: '100px', fontWeight: 800, cursor: 'pointer' }}
                  >
                    ⏪ Rewind 1 Step Back
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Traversal Path matching preview.js */}
        {path.length > 0 && (
          <div id="traversalPath" style={{ marginTop: '24px', width: '100%' }}>
            <div style={{ background: 'var(--color-lavender, #e9ccff)', border: '3px solid #000', borderRadius: '20px', padding: '18px 20px', boxShadow: '6px 6px 0px #000', textAlign: 'center', boxSizing: 'border-box', width: '100%' }}>
              <strong style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: '10px' }}>
                Narrative Traversal Path ({path.length} scenes visited):
              </strong>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: '8px' }}>
                {path.map((step, idx) => (
                  <React.Fragment key={`${step.nodeId}_${idx}`}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', padding: '5px 12px', background: 'var(--color-paper-white, #fff)', border: '2px solid #000', borderRadius: '100px', fontWeight: 800, fontSize: '11px', boxShadow: '2px 2px 0px #000' }}>
                      {idx + 1}. {step.title}
                    </span>
                    {idx < path.length - 1 && <span style={{ fontWeight: 800, fontSize: '14px', color: '#000' }}>➔</span>}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      <footer style={{ marginTop: 'auto', width: '100%', background: '#ffffff', borderTop: '3px solid #000', padding: '20px 24px', textAlign: 'center', fontWeight: 800, fontSize: '13.5px', color: '#0f172a' }}>
        Dynamic Story Engine &bull; Admin Story Preview Mode
      </footer>
    </div>
  )
}

export default PreviewPage
