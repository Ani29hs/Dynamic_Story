import React, { useState } from 'react'
import { calculateRatingStats } from '../utils/storyHelpers'

const GENRE_ICONS = {
  horror: '🩸',
  fantasy: '🔮',
  cyberpunk: '⚡',
  'sci-fi': '🚀',
  mystery: '🔍',
  adventure: '🧭',
  romance: '💖',
  general: '📖',
}

const handleCardTiltMove = (e) => {
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return
  }
  const card = e.currentTarget
  const rect = card.getBoundingClientRect()
  const mouseX = e.clientX - rect.left
  const mouseY = e.clientY - rect.top
  const xPct = mouseX / rect.width - 0.5
  const yPct = mouseY / rect.height - 0.5
  const rotateX = (-yPct * 10).toFixed(2)
  const rotateY = (xPct * 10).toFixed(2)
  const shadowX = (xPct * -8).toFixed(1)
  const shadowY = (yPct * -8 + 8).toFixed(1)
  card.classList.add('is-hovering')
  card.style.setProperty('--card-rotate-x', `${rotateX}deg`)
  card.style.setProperty('--card-rotate-y', `${rotateY}deg`)
  card.style.setProperty('--shadow-dynamic', `${shadowX}px ${shadowY}px 0px #000000`)
}

const handleCardTiltLeave = (e) => {
  const card = e.currentTarget
  card.classList.remove('is-hovering')
  card.style.setProperty('--card-rotate-x', '0deg')
  card.style.setProperty('--card-rotate-y', '0deg')
  card.style.setProperty('--shadow-dynamic', '6px 6px 0px #000000')
}

const StoryCard = ({
  story,
  index = 0,
  unlockedCount = 0,
  activeSession = null,
  lineupMode = false,
  isLatestInLineup = false,
  onSelectStory,
  onExploreStory,
}) => {
  const [selecting, setSelecting] = useState(false)

  const ratingStats = calculateRatingStats(story)
  const nodes = Array.isArray(story.nodes) ? story.nodes : []
  const totalEndings = Math.max(nodes.filter((n) => n.isEnding).length, 1)
  const percent = Math.min(Math.round((unlockedCount / totalEndings) * 100), 100)
  const genreSlug = (story.genre || 'general').toLowerCase()
  const genreIcon = GENRE_ICONS[genreSlug] || '📖'
  const descSnippet =
    (story.description || '').length > 115
      ? `${story.description.slice(0, 115)}...`
      : story.description || 'A captivating branching story where every decision shapes your fate.'

  const visitedCount = Array.isArray(activeSession?.traversalPath) ? activeSession.traversalPath.length : 0
  const hasInProgressSession = Boolean(activeSession && !activeSession.ended && visitedCount > 1)

  const triggerSelect = () => {
    setSelecting(true)
    window.setTimeout(() => {
      setSelecting(false)
      onSelectStory?.(story)
    }, 110)
  }

  const triggerExplore = (e) => {
    e.stopPropagation()
    setSelecting(true)
    window.setTimeout(() => {
      onExploreStory?.(story)
    }, 110)
  }

  const cardClasses = [
    'dynamic-story-card',
    lineupMode ? 'sl-card-lineup-enter' : '',
    isLatestInLineup ? 'sl-card-lineup-spotlight' : '',
    selecting ? 'sl-story-card-selecting' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const slotLabel = `#${String(index + 1).padStart(2, '0')}`

  return (
    <article
      tabIndex={0}
      role="button"
      aria-label={`Open ${story.title || 'Story'} details`}
      className={cardClasses}
      data-genre={genreSlug}
      onMouseMove={handleCardTiltMove}
      onMouseLeave={handleCardTiltLeave}
      onClick={triggerSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          triggerSelect()
        }
      }}
    >
      <div className="card-spotlight-glow" />
      <div className="card-shimmer-border" />

      <div className="card-media-wrapper">
        <img
          src={
            story.imageURL ||
            story.coverImage ||
            'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80'
          }
          alt={story.title}
          className="card-cover-img"
          loading="lazy"
        />
        <div className="card-media-gradient" />

        <div className="card-hud-top">
          <span className={`hud-genre-pill genre-${genreSlug}`}>
            <span>{genreIcon}</span>
            <span>{(story.genre || 'General').toUpperCase()}</span>
          </span>
          <span className="hud-rating-pill">
            ⭐ {ratingStats.avg} <small style={{ fontSize: '9.5px', opacity: 0.8 }}>({ratingStats.count})</small>
          </span>
        </div>

        <div className="card-hud-bottom">
          <span className="hud-scenes-pill">
            <span>{story.sceneCount ?? nodes.length} SCENES</span>
          </span>
        </div>

        {lineupMode && (
          <span className={`sl-lineup-slot-badge ${isLatestInLineup ? 'is-spotlight' : ''}`}>
            {slotLabel}
          </span>
        )}
      </div>

      <div className="card-content-layer">
        <div className="card-meta-row">
          <div className="card-live-dot-wrap">
            <span className="card-live-dot" />
            <span className="card-live-label">LIVE STORY</span>
          </div>
          <div className="ending-progress-pill">
            <span>
              🏆 <strong>{unlockedCount}/{totalEndings}</strong> Endings
            </span>
            <div className="ending-progress-bar-mini">
              <div className="ending-progress-fill-mini" style={{ width: `${percent}%` }} />
            </div>
          </div>
        </div>

        {hasInProgressSession && (
          <div className="sl-session-progress-badge">
            <span>🔖</span>
            <span>In Progress • {visitedCount} scenes explored</span>
          </div>
        )}

        <h2 className="card-title-3d">{story.title}</h2>

        <div className="card-author-line">
          <span>✍️</span>
          <span>
            BY <strong>{(story.author || 'ADMIN').toUpperCase()}</strong>
          </span>
        </div>

        <p className="card-snippet-text">{descSnippet}</p>

        <div className="sl-hover-explore-hint" aria-hidden="true">
          <span>✦</span>
          <span>Click card for synopsis &amp; endings</span>
        </div>

        <div className="card-actions-row" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="card-btn-explore"
            onClick={() => onSelectStory?.(story)}
          >
            📖 DETAILS
          </button>
          <button
            type="button"
            className="card-btn-play"
            onClick={triggerExplore}
          >
            <span className="shimmer-sweep-light" />
            <span style={{ position: 'relative', zIndex: 2 }}>
              {hasInProgressSession ? '⚡ CONTINUE' : '⚡ EXPLORE STORY'}
            </span>
          </button>
        </div>
      </div>
    </article>
  )
}

export default StoryCard
