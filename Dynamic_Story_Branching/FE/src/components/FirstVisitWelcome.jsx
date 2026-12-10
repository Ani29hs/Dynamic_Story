import React from 'react'

const FirstVisitWelcome = ({ userName, storiesCount, loading, onDiscover, onSkipToLibrary }) => {
  const displayName = (userName || 'Story Explorer').trim().split(/\s+/)[0]

  return (
    <section className="sl-welcome-stage" aria-labelledby="welcome-library-heading">
      <div className="sl-welcome-card">
        <div className="sl-welcome-greeting">
          <span>✦</span>
          <span>WELCOME, {displayName.toUpperCase()}</span>
        </div>

        <h1 id="welcome-library-heading" className="sl-welcome-heading">
          Welcome to your world of stories.
        </h1>

        <p className="sl-welcome-copy">
          Every story begins with a choice. Explore different worlds, discover unexpected paths, and create your own
          journey.
        </p>

        <div className="sl-welcome-archive-pill">
          <span>📚</span>
          <span>
            {loading
              ? 'Preparing your curated story archive...'
              : `${storiesCount} interactive ${storiesCount === 1 ? 'world' : 'worlds'} waiting inside`}
          </span>
        </div>

        <div className="sl-welcome-actions">
          <button type="button" className="sl-welcome-cta" onClick={onDiscover}>
            <span>Discover Your Stories</span>
            <span aria-hidden="true">→</span>
          </button>

          <button type="button" className="sl-ghost-link-btn" onClick={onSkipToLibrary}>
            Skip intro &amp; view all stories directly
          </button>
        </div>
      </div>
    </section>
  )
}

export default FirstVisitWelcome
