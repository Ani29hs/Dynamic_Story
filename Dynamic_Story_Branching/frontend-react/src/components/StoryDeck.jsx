import React, { useEffect, useRef, useState } from 'react'
import DeckRevealAnimation from './DeckRevealAnimation'

const RESTING_TILT = { rx: 4, ry: -7, gx: 42, gy: 32 }

const StoryDeck = ({ stories = [], loading, onStartLineup, onViewAllStories, onReplayWelcome }) => {
  // 'sealed' (3D movable pack) -> 'tearing' -> 'deck' (unwrapped deck ready for 2nd click)
  const [stagePhase, setStagePhase] = useState('sealed')
  const [tilt, setTilt] = useState(RESTING_TILT)
  const [isDragging, setIsDragging] = useState(false)
  const dragRef = useRef({ active: false, startX: 0, startY: 0, baseRx: 4, baseRy: -7, moved: false })
  const timersRef = useRef([])
  const busyRef = useRef(false)

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id))
      timersRef.current = []
    }
  }, [])

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const handlePackPointerDown = (e) => {
    if (stagePhase !== 'sealed' || busyRef.current) return
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      baseRx: tilt.rx,
      baseRy: tilt.ry,
      moved: false,
    }
    setIsDragging(true)
  }

  const handlePackPointerMove = (e) => {
    if (stagePhase !== 'sealed' || busyRef.current || prefersReducedMotion()) return
    const rect = e.currentTarget.getBoundingClientRect()
    const xPct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    const yPct = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))

    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX
      const dy = e.clientY - dragRef.current.startY
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
        dragRef.current.moved = true
      }
      setTilt({
        rx: Number(Math.max(-35, Math.min(35, dragRef.current.baseRx - dy * 0.25)).toFixed(2)),
        ry: Number(Math.max(-180, Math.min(180, dragRef.current.baseRy + dx * 0.45)).toFixed(2)),
        gx: Math.round(xPct * 100),
        gy: Math.round(yPct * 100),
      })
      return
    }

    // Hover 3D tilt
    setTilt({
      rx: Number(((0.5 - yPct) * 20).toFixed(2)),
      ry: Number(((xPct - 0.5) * 24).toFixed(2)),
      gx: Math.round(xPct * 100),
      gy: Math.round(yPct * 100),
    })
  }

  const handlePackPointerUp = () => {
    dragRef.current.active = false
    setIsDragging(false)
    window.setTimeout(() => {
      dragRef.current.moved = false
    }, 50)
  }

  const handlePackPointerLeave = () => {
    dragRef.current.active = false
    setIsDragging(false)
    dragRef.current.moved = false
    if (stagePhase === 'sealed') {
      setTilt(RESTING_TILT)
    }
  }

  const handleActivate = () => {
    if (busyRef.current || dragRef.current.moved) return

    if (stagePhase === 'sealed') {
      busyRef.current = true
      setIsDragging(false)
      setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 })

      if (prefersReducedMotion()) {
        setStagePhase('deck')
        busyRef.current = false
        return
      }

      setStagePhase('tearing')
      const t = window.setTimeout(() => {
        setStagePhase('deck')
        busyRef.current = false
      }, 780)
      timersRef.current.push(t)
      return
    }

    if (stagePhase === 'deck') {
      busyRef.current = true
      onStartLineup?.()
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      handleActivate()
    }
  }

  return (
    <section className="sl-deck-stage" aria-label="3D Story Pack and Deck Reveal">
      <div className="sl-deck-topbar">
        <div className="sl-deck-status-pill">
          <span>{stagePhase === 'deck' ? '🃏' : '📦'}</span>
          <span>
            {loading
              ? 'Loading your collection...'
              : stagePhase === 'deck'
                ? `Deck Unsealed • ${stories.length} ${stories.length === 1 ? 'Story' : 'Stories'} Ready`
                : `3D Sealed Pack • ${stories.length} ${stories.length === 1 ? 'Story' : 'Stories'} Inside`}
          </span>
        </div>

        <div className="sl-deck-quick-actions">
          {onReplayWelcome && (
            <button
              type="button"
              className="sl-deck-utility-btn"
              onClick={onReplayWelcome}
              disabled={stagePhase === 'tearing'}
            >
              <span>✨</span>
              <span>Welcome Intro</span>
            </button>
          )}
          <button
            type="button"
            className="sl-deck-utility-btn"
            onClick={onViewAllStories}
            disabled={stagePhase === 'tearing'}
          >
            <span>View All Stories</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>

      <DeckRevealAnimation
        stagePhase={stagePhase}
        storiesCount={stories.length}
        loading={loading}
        tilt={tilt}
        isDragging={isDragging}
        onPackPointerDown={handlePackPointerDown}
        onPackPointerMove={handlePackPointerMove}
        onPackPointerUp={handlePackPointerUp}
        onPackPointerLeave={handlePackPointerLeave}
        onActivate={handleActivate}
        onKeyDown={handleKeyDown}
      />

      <p className="sl-deck-step-caption">
        {stagePhase === 'sealed'
          ? '✦ Move or drag the 3D pack to rotate it • Click to tear open ✦'
          : stagePhase === 'tearing'
            ? 'Unsealing your story collection...'
            : 'Step 2 of 2 — Click the deck to line up your stories one by one.'}
      </p>
    </section>
  )
}

export default StoryDeck
