import React from 'react'

const GUIDANCE_HINTS = [
  {
    icon: '🌍',
    text: 'Explore a story to enter its world.',
  },
  {
    icon: '🧭',
    text: 'Your choices shape how the story unfolds.',
  },
  {
    icon: '🔖',
    text: 'Continue reading anytime from your saved progress.',
  },
]

const StoryLibraryGuidance = ({ onDismiss }) => {
  return (
    <aside className="sl-guidance-banner" aria-label="Story Library Quick Guide">
      <div className="sl-guidance-header">
        <div className="sl-guidance-title">
          <span>✨</span>
          <span>How Your Story Library Works</span>
        </div>
        <button
          type="button"
          className="sl-guidance-dismiss"
          onClick={onDismiss}
          aria-label="Dismiss story library guide"
        >
          Got it ×
        </button>
      </div>

      <div className="sl-guidance-grid">
        {GUIDANCE_HINTS.map((hint) => (
          <div key={hint.text} className="sl-guidance-tip">
            <span style={{ fontSize: '18px', lineHeight: 1 }} aria-hidden="true">
              {hint.icon}
            </span>
            <span>{hint.text}</span>
          </div>
        ))}
      </div>
    </aside>
  )
}

export default StoryLibraryGuidance
