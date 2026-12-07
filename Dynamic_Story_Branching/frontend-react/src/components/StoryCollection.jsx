import React, { useEffect, useState } from 'react'
import StoryCard from './StoryCard'
import StoryLibraryGuidance from './StoryLibraryGuidance'

const StoryCollection = ({
  stories = [],
  totalStoriesCount = 0,
  isFiltered = false,
  loading = false,
  error = '',
  unlockedEndingsMap = {},
  sessionByStoryMap = {},
  lineupActive = false,
  onLineupComplete,
  showGuidance = false,
  onDismissGuidance,
  onResetFilters,
  onRetry,
  onSelectStory,
  onExploreStory,
  onReplayPack,
  onReplayWelcome,
}) => {
  const [revealedCount, setRevealedCount] = useState(() => (lineupActive ? 1 : stories.length))

  useEffect(() => {
    if (!lineupActive) {
      setRevealedCount(stories.length)
      return undefined
    }

    if (loading || stories.length === 0) return undefined

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReducedMotion) {
      setRevealedCount(stories.length)
      onLineupComplete?.()
      return undefined
    }

    setRevealedCount(1)

    let current = 1
    const stepMs = stories.length > 8 ? 240 : 380
    const interval = window.setInterval(() => {
      current += 1
      if (current <= stories.length) {
        setRevealedCount(current)
      }
      if (current >= stories.length) {
        window.clearInterval(interval)
        window.setTimeout(() => {
          onLineupComplete?.()
        }, 680)
      }
    }, stepMs)

    return () => window.clearInterval(interval)
  }, [lineupActive, loading, stories.length])

  const visibleStories = lineupActive ? stories.slice(0, revealedCount) : stories
  const latestStory = lineupActive && visibleStories.length > 0 ? visibleStories[visibleStories.length - 1] : null

  return (
    <section className="sl-collection-frame" aria-label="Story Collection">
      {lineupActive && !loading && !error && stories.length > 0 && (
        <div className="sl-lineup-banner" aria-live="polite">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span className="sl-lineup-live-pill">
              <span>⚡</span>
              <span>LINEUP {Math.min(revealedCount, stories.length)} / {stories.length}</span>
            </span>
            <span style={{ fontWeight: 800, fontSize: '14px' }}>
              Now Entering: <strong style={{ color: '#ffd731' }}>{latestStory?.title || 'Story'}</strong>
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <div className="sl-lineup-progress-dots" aria-hidden="true">
              {stories.slice(0, 10).map((st, idx) => (
                <span
                  key={st.id}
                  className={`sl-lineup-dot ${idx < revealedCount ? 'is-active' : ''}`}
                />
              ))}
            </div>
            <button
              type="button"
              className="sl-deck-utility-btn"
              onClick={() => {
                setRevealedCount(stories.length)
                onLineupComplete?.()
              }}
            >
              <span>Reveal All Now</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      )}

      {!lineupActive && showGuidance && !loading && !error && stories.length > 0 && (
        <StoryLibraryGuidance onDismiss={onDismissGuidance} />
      )}

      {!lineupActive && !loading && !error && (totalStoriesCount > 0 || isFiltered) && (
        <div className="sl-collection-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '10px' }}>
              <span className="sl-collection-eyebrow">
                <span>✦</span>
                <span>CURATED SPOTLIGHT</span>
              </span>
              <span className="sl-count-pill">
                📚 {stories.length} {stories.length === 1 ? 'STORY' : 'STORIES'}
                {isFiltered ? ` OF ${totalStoriesCount}` : ''}
              </span>
            </div>
            <h2 className="sl-collection-heading">STORIES WORTH GETTING LOST IN</h2>
            <p className="sl-collection-sub">
              Explore handpicked interactive worlds where every decision opens a new possibility.
            </p>
          </div>

          <div className="sl-collection-actions">
            {isFiltered && (
              <button type="button" className="sl-deck-utility-btn" onClick={onResetFilters}>
                <span>👁️</span>
                <span>View All Stories</span>
              </button>
            )}
            <button
              type="button"
              className="sl-replay-btn"
              onClick={onReplayPack}
              title="Re-seal the 3D pack and replay the tear + lineup animation"
            >
              <span>📦</span>
              <span>Replay Pack &amp; Lineup</span>
            </button>
            <button
              type="button"
              className="sl-deck-utility-btn"
              onClick={onReplayWelcome}
              title="Replay the full welcome intro, 3D pack tear, and lineup"
            >
              <span>✨</span>
              <span>Replay Welcome</span>
            </button>
          </div>
        </div>
      )}

      {loading && (
        <div className="stories-container" aria-busy="true" aria-label="Loading published stories">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="dynamic-story-card"
              style={{ minHeight: '380px', padding: '18px', background: '#f8fafc', opacity: 0.78 }}
            >
              <div style={{ height: '180px', background: '#e2e8f0', borderRadius: '14px', border: '2px solid #000', marginBottom: '16px' }} />
              <div style={{ height: '24px', width: '75%', background: '#e2e8f0', borderRadius: '8px', marginBottom: '10px' }} />
              <div style={{ height: '14px', width: '50%', background: '#e2e8f0', borderRadius: '6px', marginBottom: '16px' }} />
              <div style={{ height: '48px', width: '100%', background: '#e2e8f0', borderRadius: '8px' }} />
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <div style={{ background: '#fee2e2', border: '3px solid #000', borderRadius: '20px', padding: '24px', textAlign: 'center' }}>
          <p style={{ fontWeight: 800, marginBottom: '12px' }}>⚠️ {error}</p>
          <button type="button" className="primary-btn" onClick={onRetry}>
            🔄 Retry
          </button>
        </div>
      )}

      {!loading && !error && stories.length === 0 && (
        <div style={{ border: '3px dashed #000', borderRadius: '24px', padding: '48px', textAlign: 'center', background: '#fff' }}>
          <h2 style={{ fontFamily: 'var(--font-display)' }}>
            {isFiltered ? 'NO MATCHING STORIES' : 'NO STORIES PUBLISHED YET'}
          </h2>
          <p style={{ fontWeight: 700, color: '#555', marginBottom: isFiltered ? '18px' : '0' }}>
            {isFiltered
              ? 'Try clearing your search or choosing another genre.'
              : 'New interactive branching worlds will appear here once published.'}
          </p>
          {isFiltered && (
            <button type="button" className="primary-btn" onClick={onResetFilters}>
              View All Stories
            </button>
          )}
        </div>
      )}

      {!loading && !error && visibleStories.length > 0 && (
        <div id="storiesContainer" className="stories-container">
          {visibleStories.map((story, idx) => {
            const unlocked = Array.isArray(unlockedEndingsMap[story.id]) ? unlockedEndingsMap[story.id].length : 0
            return (
              <StoryCard
                key={story.id}
                story={story}
                index={idx}
                unlockedCount={unlocked}
                activeSession={sessionByStoryMap[String(story.id)] || null}
                lineupMode={lineupActive}
                isLatestInLineup={lineupActive && idx === visibleStories.length - 1}
                onSelectStory={onSelectStory}
                onExploreStory={onExploreStory}
              />
            )
          })}
        </div>
      )}
    </section>
  )
}

export default StoryCollection
