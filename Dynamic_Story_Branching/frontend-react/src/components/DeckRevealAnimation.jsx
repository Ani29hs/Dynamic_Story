import React from 'react'

/**
 * Renders either:
 * 1) True 3D Movable Metallic Collectible Pack (`stagePhase === 'sealed' | 'tearing'`)
 *    with 3D front/back/side faces, metallic crimped seals, interactive 3D tilt/drag,
 *    and tear-to-open animation.
 * 2) Unsealed Stacked Story Deck (`stagePhase === 'deck'`) ready to deal
 *    stories one by one into a Cricket Team Lineup formation.
 */
const DeckRevealAnimation = ({
  stagePhase = 'sealed',
  storiesCount = 0,
  loading = false,
  tilt = { rx: 4, ry: -6, gx: 50, gy: 35 },
  isDragging = false,
  onPackPointerDown,
  onPackPointerMove,
  onPackPointerUp,
  onPackPointerLeave,
  onActivate,
  onKeyDown,
}) => {
  if (stagePhase === 'sealed' || stagePhase === 'tearing') {
    const isTearing = stagePhase === 'tearing'
    const worldsLabel = loading
      ? 'LOADING STORY WORLDS...'
      : `${storiesCount} INTERACTIVE ${storiesCount === 1 ? 'WORLD' : 'WORLDS'}`

    return (
      <div className="sl-deck-perspective">
        <div className={`sl-pack-wrapper sl-3d-pack-stage ${isTearing ? 'is-tearing' : ''}`}>
          {/* Deck resting inside the 3D pack — emerges as wrapper tears away */}
          <div className="sl-emerged-preview-deck" aria-hidden="true" />

          <div
            role="button"
            tabIndex={0}
            className={`sl-3d-pack-rig ${isDragging ? 'is-dragging' : ''}`}
            onClick={onActivate}
            onKeyDown={onKeyDown}
            onPointerDown={onPackPointerDown}
            onPointerMove={onPackPointerMove}
            onPointerUp={onPackPointerUp}
            onPointerCancel={onPackPointerLeave}
            onPointerLeave={onPackPointerLeave}
            aria-label="3D Stories collectible pack. Move or drag to rotate in 3D, click to tear open."
            aria-disabled={isTearing}
            style={{
              transform: isTearing
                ? 'rotateX(0deg) rotateY(0deg)'
                : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              '--shine-x': `${tilt.gx}%`,
              '--shine-y': `${tilt.gy}%`,
            }}
          >
            {/* 3D Side Thickness Faces (visible when tilted/rotated) */}
            <div className="sl-3d-pack-side sl-3d-pack-left" aria-hidden="true" />
            <div className="sl-3d-pack-side sl-3d-pack-right" aria-hidden="true" />

            {/* 3D Back Face */}
            <div className="sl-3d-pack-back" aria-hidden="true">
              <div className="sl-3d-crimp-bar">★ DYNAMIC STORY ENGINE ★</div>
              <div className="sl-3d-back-emblem">
                <div className="sl-3d-back-crest">✦</div>
                <div className="sl-3d-back-title">STORIES</div>
                <div className="sl-3d-back-sub">CHOOSE • BRANCH • UNLOCK</div>
              </div>
              <div className="sl-3d-crimp-bar">SEALED EDITION</div>
            </div>

            {/* Golden tear flash across the seam */}
            <div className="sl-pack-tear-flash" style={{ top: '54px', transform: 'translateZ(20px)' }} aria-hidden="true" />

            {/* Top Crimped Metallic Tear Strip */}
            <div className="sl-3d-pack-top-strip">
              <span className="sl-3d-crimp-stars">★ STORIES ★</span>
              <span className="sl-3d-tear-badge">✂ TEAR</span>
            </div>

            {/* Main 3D Front Foil Pouch */}
            <div className="sl-3d-pack-front">
              <div className="sl-3d-foil-sheen" aria-hidden="true" />
              <div className="sl-3d-foil-glare" aria-hidden="true" />

              <div className="sl-3d-front-content">
                <div className="sl-3d-brand-header">
                  <div className="sl-3d-logo-title">STORIES</div>
                  <div className="sl-3d-edition-ribbon">COLLECTIBLE STORY ENGINE</div>
                </div>

                {/* Floating 3D Centerpiece Emblem */}
                <div className="sl-3d-centerpiece">
                  <div className="sl-3d-aura-ring" />
                  <div className="sl-3d-core-medallion">
                    <svg
                      width="48"
                      height="48"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                    >
                      <circle cx="5" cy="12" r="2.8" fill="currentColor" />
                      <path d="M7.5 12H13" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                      <path d="M8 12C10.5 12 11.5 6 14.5 6H17.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                      <path d="M8 12C10.5 12 11.5 18 14.5 18H17.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                      <circle cx="18.5" cy="6" r="2.3" fill="currentColor" />
                      <circle cx="15" cy="12" r="2.3" fill="currentColor" />
                      <circle cx="18.5" cy="18" r="2.3" fill="currentColor" />
                    </svg>
                  </div>
                </div>

                <div className="sl-3d-pack-footer-info">
                  <div className="sl-3d-worlds-count">{worldsLabel}</div>
                  <div className="sl-3d-tear-cta">
                    {isTearing ? 'TEARING OPEN...' : 'CLICK TO TEAR OPEN ✂'}
                  </div>
                </div>
              </div>

              <div className="sl-3d-bottom-crimp">STORIES • COLLECT • PLAY</div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Stage C: Pack torn -> crisp Unsealed Deck resting ready for lineup reveal
  return (
    <div className="sl-deck-perspective">
      <div className="sl-deck-stack">
        <div className="sl-deck-back-card slot-1" aria-hidden="true" />
        <div className="sl-deck-back-card slot-2" aria-hidden="true" />
        <div className="sl-deck-back-card slot-3" aria-hidden="true" />

        <div
          role="button"
          tabIndex={0}
          className="sl-deck-trigger"
          onClick={onActivate}
          onKeyDown={onKeyDown}
          aria-label="Unsealed Story Deck. Click to reveal each story card one by one."
        >
          <div className="sl-deck-cover-frame">
            <div className="sl-deck-seal-badge">
              <span>✓</span>
              <span>PACK OPENED • {storiesCount} CARDS</span>
            </div>

            <div>
              <div className="sl-deck-emblem-ring" style={{ margin: '0 auto 18px' }}>
                <span style={{ fontSize: '32px' }} aria-hidden="true">
                  🃏
                </span>
              </div>

              <h2 className="sl-deck-cover-title" style={{ color: '#0f172a' }}>
                STORY DECK READY
              </h2>
              <p className="sl-deck-cover-subtitle" style={{ color: '#475569' }}>
                Click the deck to deal all stories into lineup one by one
              </p>
            </div>

            <div className="sl-deck-hint-pill">
              <span>Click to reveal cards</span>
              <span aria-hidden="true">⚡</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DeckRevealAnimation
