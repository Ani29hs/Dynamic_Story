import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import '../styles/legacy/landing.css'
import '../styles/legacy/components21st.css'

const DEMO_STORIES = [
  {
    id: 0,
    tag: '🌲 MYTHIC FANTASY',
    initialXp: 100,
    title: 'The Fork in the Mist',
    bgImage: 'https://images.unsplash.com/photo-1448375240586-882707db888b?q=80&w=1600&auto=format&fit=crop',
    scenes: {
      root: {
        title: 'The Fork in the Mist',
        text: 'You stand before an ancient moss-covered stone archway shrouded in silver fog. To your left, a narrow cobblestone path leads into the Whispering Forest. To your right, a torchlit spiral staircase descends into the subterranean Runed Vaults.',
        choices: [
          { text: '1. Follow the cobblestone path into the Whispering Forest', next: 'forest', xpGain: 15 },
          { text: '2. Descend the torchlit staircase into the Runed Vaults', next: 'vaults', xpGain: 15 },
        ],
      },
      forest: {
        title: 'The Whispering Forest',
        text: "Ancient luminescent oaks hum with arcane vibrations. An elven ranger materializes from the canopy shadows: 'Halt, wanderer. Speak your intent or face the forest trial!'",
        choices: [
          { text: 'Speak the truth and offer peaceful companionship', next: 'ending_ranger', xpGain: 25 },
          { text: 'Draw your runic blade and channel arcane ward', next: 'ending_sorcerer', xpGain: 20 },
        ],
      },
      vaults: {
        title: 'The Runed Vaults',
        text: 'Deep underground, you discover a colossal obsidian door sealed with three rotating glyph rings and an altar cradling a pulsing dragon core.',
        choices: [
          { text: 'Align the ancient glyph rings to disarm the vault trap', next: 'ending_dragon', xpGain: 25 },
          { text: 'Attune your spirit directly to the pulsing dragon core', next: 'ending_archmage', xpGain: 30 },
        ],
      },
      ending_ranger: {
        isEnding: true,
        title: 'Victory: Forest Ranger Alliance 🌿',
        text: "Your diplomatic wisdom earned the ranger's trust! She guides you through sacred elven sanctuaries, unlocking the secrets of the ancient forest. Ending #1 Unlocked!",
      },
      ending_sorcerer: {
        isEnding: true,
        title: 'Destiny: Runic Blade Master ⚔️',
        text: 'Your combat prowess impresses the forest guardians. The elder trees bow as you unlock legendary grove magics! Ending #2 Unlocked!',
      },
      ending_dragon: {
        isEnding: true,
        title: 'Triumph: Dragon Core Salvage 💎',
        text: 'The glyph rings snap into alignment! The vault doors swing wide, revealing primordial relics and lost knowledge. Ending #3 Unlocked!',
      },
      ending_archmage: {
        isEnding: true,
        title: 'Legendary: Ascension of Archmage ⚡',
        text: 'The dragon core merges with your soul, surging with eternal flame. You ascend as master of the realm! Ending #4 Unlocked!',
      },
    },
  },
  {
    id: 1,
    tag: '⚡ CYBERPUNK 2099',
    initialXp: 150,
    title: 'Neon Heist 2099',
    bgImage: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?q=80&w=1600&auto=format&fit=crop',
    scenes: {
      root: {
        title: 'Skyline Infiltration',
        text: "Rain slickers the neon-drenched chrome of Kuroshio Megacorp's 88th floor penthouse. Automated patrol drones sweep the skybridge corridor.",
        choices: [
          { text: '1. Deploy an EMP grenade to blackout the security grid', next: 'emp_route', xpGain: 20 },
          { text: '2. Jack your cyberdeck directly into the skybridge terminal', next: 'hack_route', xpGain: 25 },
        ],
      },
      emp_route: {
        isEnding: true,
        title: 'Ghost Protocol Complete 🕶️',
        text: 'The grid goes dark for 12 seconds—just enough time to extract the encrypted AI shard and vanish into the rain!',
      },
      hack_route: {
        isEnding: true,
        title: 'Mainframe Override 💻',
        text: 'You rewrite the drone patrol routes mid-flight and walk right into the vault untouched. Cleanest heist in Neo-Kyoto!',
      },
    },
  },
]

const FEATURED_SLIDES = [
  {
    title: 'THE LOST KINGDOM',
    caption: 'A fantasy branching adventure where your decisions determine the fate of an ancient realm.',
    image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: 'NEON REBELLION 2099',
    caption: 'Navigate a futuristic metropolis as a rogue hacker infiltrating corporate mainframe systems.',
    image: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: 'SHADOWS OF ELDORIA',
    caption: 'Uncover secrets hidden in dark forests where every choice triggers unforeseen consequences.',
    image: 'https://images.unsplash.com/photo-1514539079130-25950c84af65?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: 'COLD BONE MINE',
    caption: 'Four friends are trapped in a freezing mine shaft hunted by a skinless blind stalker.',
    image: 'https://images.unsplash.com/photo-1509248961158-e54f6934749c?auto=format&fit=crop&w=800&q=80',
  },
]

const TESTIMONIALS = [
  {
    quote:
      'Time-Warp Retreat completely changed how I read interactive fiction. Making a bold choice and rewinding to explore alternate fates feels magical.',
    name: 'Aarav Mehta',
    designation: 'Mythic Reader • 1,420 XP',
  },
  {
    quote:
      'The directed graph validation guarantees zero dead ends. Every story I pitch and play connects cleanly to satisfying endings.',
    name: 'Sofia Chen',
    designation: 'Community Pitch Author',
  },
  {
    quote:
      'The 2D/3D reading activity skyline and badge unlocks keep me coming back every day like a coding streak for fiction.',
    name: 'Liam Carter',
    designation: 'Lore Hunter • 14-Day Streak',
  },
]

const LandingPage = () => {
  const { user, isAuthenticated } = useAuth()

  const [storyIdx, setStoryIdx] = useState(0)
  const [sceneKey, setSceneKey] = useState('root')
  const [history, setHistory] = useState([])
  const [demoXp, setDemoXp] = useState(DEMO_STORIES[0].initialXp)
  const [activeStat, setActiveStat] = useState('01')
  const [polaroidIdx, setPolaroidIdx] = useState(0)
  const [reviewIdx, setReviewIdx] = useState(0)

  const currentDemo = DEMO_STORIES[storyIdx]
  const currentScene = currentDemo.scenes[sceneKey] || currentDemo.scenes.root

  const selectDemoStory = (idx) => {
    setStoryIdx(idx)
    setSceneKey('root')
    setHistory([])
    setDemoXp(DEMO_STORIES[idx].initialXp)
  }

  const pickDemoChoice = (choice) => {
    setHistory((prev) => [...prev, { sceneKey, xp: demoXp }])
    setSceneKey(choice.next)
    setDemoXp((prev) => prev + (choice.xpGain || 15))
  }

  const rewindDemo = () => {
    if (history.length === 0) return
    const last = history[history.length - 1]
    setHistory((prev) => prev.slice(0, -1))
    setSceneKey(last.sceneKey)
    setDemoXp(last.xp)
  }

  const primaryCtaPath = !isAuthenticated
    ? '/login'
    : user?.role === 'Admin'
      ? '/admin'
      : '/stories'

  const primaryCtaLabel = !isAuthenticated
    ? '🔑 Sign In to Start →'
    : user?.role === 'Admin'
      ? '🛠️ Admin Dashboard →'
      : '🚀 Launch Story Library →'

  return (
    <div>
      {/* Rolling Announcement Ticker */}
      <div className="marquee-strip">
        <div className="marquee-content">
          ⚡ INTERACTIVE STORY ENGINE &bull; BRANCHING NARRATIVES &bull; TIME-WARP RETREAT &bull; EARN XP &amp; UNLOCK ENDINGS &bull;&nbsp;
          ⚡ INTERACTIVE STORY ENGINE &bull; BRANCHING NARRATIVES &bull; TIME-WARP RETREAT &bull; EARN XP &amp; UNLOCK ENDINGS &bull;&nbsp;
        </div>
      </div>

      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">
          <div className="hero-badge">⚡ INTERACTIVE BRANCHING FICTION ENGINE</div>
          <h1>
            YOUR CHOICES.
            <br />
            YOUR DESTINY.
          </h1>
          <p className="hero-subtitle">
            Immerse yourself in dynamic choose-your-own-adventure narratives where every decision creates a new
            reality. Explore multiple endings, earn XP, and retreat through time!
          </p>

          <div className="hero-cta">
            <Link to={primaryCtaPath} className="primary-btn">
              {primaryCtaLabel}
            </Link>
            <a href="#sandbox" className="secondary-btn">
              ✨ Try Live Demo
            </a>
          </div>

          <div className="video-showcase-box" style={{ marginBottom: '44px', maxWidth: '100%', width: '100%' }}>
            <div className="video-window-bar">
              <div className="window-dots">
                <span className="window-dot" style={{ background: 'var(--color-ember)' }} />
                <span className="window-dot" style={{ background: 'var(--color-sunburst)' }} />
                <span className="window-dot" style={{ background: 'var(--color-mint-pop)' }} />
              </div>
              <span>✦ REAL-TIME NARRATIVE ENGINE STREAM</span>
              <span>LIVE 1080P</span>
            </div>
            <div className="video-frame-container" style={{ height: '520px' }}>
              <video autoPlay loop muted playsInline className="dedicated-video">
                <source src="/media/hero-demo.mp4" type="video/mp4" />
              </video>
            </div>
          </div>
        </div>
      </section>

      {/* 21st.dev Aperture Carousel Interactive Story Engine */}
      <section className="aperture-story-section" id="sandbox">
        <div className="aperture-section-header">
          <div className="aperture-header-pill">
            <span>✨ NOW IT&apos;S YOUR TURN</span>
          </div>
          <h2 className="aperture-section-title">TRY THE STORY ENGINE YOURSELF</h2>
          <p className="aperture-section-desc">
            Read the scene below, then pick a choice — watch how the story branches in real time. This is
            exactly how the full game works.
          </p>
        </div>

        <div className="aperture-carousel-wrapper">
          <div className="aperture-layer">
            <img className="aperture-bg-img" src={currentDemo.bgImage} alt={currentDemo.title} />
          </div>
          <div className="aperture-shade" />

          <div className="aperture-top-hud">
            <div className="aperture-badge">
              <span className="status-live-dot" />
              <span>{currentDemo.tag}</span>
            </div>
            <div className="aperture-hud-right">
              <button
                type="button"
                className="aperture-rewind-btn"
                onClick={rewindDemo}
                disabled={history.length === 0}
              >
                <span>⏪</span> RETREAT
              </button>
              <div className="aperture-xp-pill">
                <span>⭐</span>
                <span>{demoXp}</span> XP
              </div>
            </div>
          </div>

          <div className="aperture-content">
            <div className="aperture-line">
              <span className="aperture-title">{currentScene.title}</span>
            </div>
            <p className="aperture-caption">{currentScene.text}</p>
            <div className="aperture-choices-row">
              {!currentScene.isEnding ? (
                currentScene.choices.map((c) => (
                  <button
                    key={c.next}
                    type="button"
                    className="aperture-choice-btn"
                    onClick={() => pickDemoChoice(c)}
                  >
                    ➜ {c.text}
                  </button>
                ))
              ) : (
                <button type="button" className="aperture-choice-btn" onClick={() => selectDemoStory(storyIdx)}>
                  ↻ Replay Demo Story
                </button>
              )}
            </div>
          </div>

          <div className="aperture-count">
            0{storyIdx + 1} — 0{DEMO_STORIES.length}
          </div>
          <div className="aperture-track">
            <div className="aperture-fill" style={{ transform: `scaleX(${(storyIdx + 1) / DEMO_STORIES.length})` }} />
          </div>
        </div>

        <div className="aperture-chips-strip">
          {DEMO_STORIES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              className={`aperture-chip-btn ${storyIdx === idx ? 'active' : ''}`}
              onClick={() => selectDemoStory(idx)}
            >
              <span>0{idx + 1}. {s.title}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 21st.dev Elastic Stats */}
      <section className="stats-strip-section">
        <div className="elastic-stats-container">
          {[
            { id: '01', cat: '🗺️ STORY TREE', num: '100+', title: 'Branching Pathways', sub: 'Deep narrative graphs', short: '100+ PATHS' },
            { id: '02', cat: '⚡ TELEMETRY', num: '10K+', title: 'Player Choices Decided', sub: 'Persistent timeline forks', short: '10K+ CHOICES' },
            { id: '03', cat: '🛡️ ZERO DEAD ENDS', num: '100%', title: 'Graph Loop Protection', sub: 'DAG integrity guaranteed', short: '100% SAFE' },
            { id: '04', cat: '⭐ RATINGS', num: '4.9★', title: 'Reader Satisfaction', sub: 'Verified community score', short: '4.9★ RATING' },
          ].map((item) => (
            <div
              key={item.id}
              className={`elastic-stat-item ${activeStat === item.id ? 'active' : ''}`}
              onMouseEnter={() => setActiveStat(item.id)}
              onClick={() => setActiveStat(item.id)}
            >
              <div className="elastic-content-container">
                <div className="elastic-active-content">
                  <div className="elastic-badge-row">
                    <span className="elastic-category-tag">{item.cat}</span>
                    <span className="elastic-id-tag">#{item.id}</span>
                  </div>
                  <div className="elastic-stat-number">{item.num}</div>
                  <div className="elastic-stat-title">{item.title}</div>
                  <div className="elastic-stat-subtext">{item.sub}</div>
                </div>
                <div className="elastic-inactive-content">
                  <span className="elastic-vertical-title">{item.short}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Features Stacking Cards */}
      <section className="features-section" id="features">
        <div className="section-title-wrap">
          <h2>BUILT FOR READERS &amp; CREATORS</h2>
          <p>Engineered with state-of-the-art directed graph validation and interactive choice mechanics.</p>
        </div>

        <div className="stacking-cards-container">
          {[
            {
              color: '#ffffff',
              badge: '🗺️ Directed Graph Architecture',
              title: 'DIRECTED GRAPH LOGIC',
              desc: 'No dead-end loops or orphan scenes. Graph validation guarantees every decision path connects to a satisfying narrative conclusion.',
              link: '#stories',
              linkLabel: 'Explore Graph Stories',
              img: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80',
              tag: 'GRAPH INTEGRITY 100%',
            },
            {
              color: '#ffd731',
              badge: '⚡ Reader Progression',
              title: 'XP & REWARDS SYSTEM',
              desc: 'Earn XP upon completing stories, discovering hidden branches, and submitting community story pitches to level up your reader rank.',
              link: '/stories',
              linkLabel: 'View Reader Library',
              img: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=900&q=80',
              tag: 'LEVEL UP + REPUTATION',
            },
            {
              color: '#55db9c',
              badge: '⏪ Narrative Second Chances',
              title: 'TIME-WARP RETREAT',
              desc: 'Made a fatal choice or triggered an untimely bad ending? Use your retreat tokens to step back through time and alter your path.',
              link: '#sandbox',
              linkLabel: 'Try A Story Demo',
              img: 'https://images.unsplash.com/photo-1501139083538-0139583c060f?auto=format&fit=crop&w=900&q=80',
              tag: 'REWIND MECHANIC',
            },
            {
              color: '#e9ccff',
              badge: '🎨 Creator Studio',
              title: 'VISUAL NODE BUILDER',
              desc: 'Admins and writers can visually author branching scenes, link decision points, mark win/loss outcomes, and publish with 1 click.',
              link: '/admin',
              linkLabel: 'Launch Creator Studio',
              img: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=900&q=80',
              tag: 'VISUAL STORY EDITOR',
            },
          ].map((card, i) => (
            <div
              key={card.title}
              className="stacking-card-item"
              style={{ '--card-color': card.color, '--stack-i': i }}
            >
              <div className="stacking-card-inner">
                <div className="stacking-card-badge">{card.badge}</div>
                <div className="stacking-card-content">
                  <div className="stacking-card-text">
                    <h3>{card.title}</h3>
                    <p>{card.desc}</p>
                    {card.link.startsWith('#') ? (
                      <a href={card.link} className="stacking-card-link">
                        <span>{card.linkLabel} →</span>
                      </a>
                    ) : (
                      <Link to={card.link} className="stacking-card-link">
                        <span>{card.linkLabel} →</span>
                      </Link>
                    )}
                  </div>
                  <div className="stacking-card-media">
                    <img src={card.img} alt={card.title} />
                    <div className="stacking-card-tag">{card.tag}</div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Stories Showcase */}
      <section className="stories-showcase-section" id="stories">
        <div className="section-title-wrap">
          <h2>FEATURED ADVENTURES</h2>
          <p>Dive into top-rated branching fiction experiences created by our community.</p>
        </div>

        <div className="pl-root">
          <div style={{ display: 'flex', gap: '20px', overflowX: 'auto', padding: '16px 8px', justifyContent: 'center', flexWrap: 'wrap' }}>
            {FEATURED_SLIDES.map((s, idx) => (
              <div
                key={s.title}
                onClick={() => setPolaroidIdx(idx)}
                className="pl-card"
                data-on={polaroidIdx === idx ? '1' : '0'}
                style={{ position: 'relative', cursor: 'pointer', width: '240px' }}
              >
                <div className="pl-print">
                  <div className="pl-shot">
                    <img src={s.image} alt={s.title} />
                  </div>
                  <div className="pl-note">{s.title}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="pl-bar">
            <div className="pl-cap">
              <span className="pl-title">{FEATURED_SLIDES[polaroidIdx].title}</span>
              <span className="pl-sub">{FEATURED_SLIDES[polaroidIdx].caption}</span>
            </div>
            <span className="pl-count">
              <b>0{polaroidIdx + 1}</b> / <span>0{FEATURED_SLIDES.length}</span>
            </span>
            <button
              type="button"
              className="pl-btn"
              onClick={() => setPolaroidIdx((prev) => (prev - 1 + FEATURED_SLIDES.length) % FEATURED_SLIDES.length)}
              aria-label="Previous"
            >
              ‹
            </button>
            <button
              type="button"
              className="pl-btn"
              onClick={() => setPolaroidIdx((prev) => (prev + 1) % FEATURED_SLIDES.length)}
              aria-label="Next"
            >
              ›
            </button>
            <Link to="/stories" className="primary-btn" style={{ padding: '10px 22px', fontSize: '13.5px' }}>
              ⚡ Read Story
            </Link>
          </div>
        </div>
      </section>

      {/* Reader Reviews */}
      <section className="reviews-section" id="reviews" style={{ padding: '60px 20px' }}>
        <div className="section-title-wrap">
          <h2>LOVED BY READERS</h2>
          <p>See what interactive fiction explorers say about the Dynamic Story Engine.</p>
        </div>

        <div className="circular-testimonials-box" style={{ maxWidth: '820px', margin: '0 auto', background: '#fff', border: '3px solid #000', borderRadius: '24px', padding: '32px', boxShadow: '6px 6px 0 #000' }}>
          <p className="circular-quote" style={{ fontSize: '18px', fontWeight: 700, marginBottom: '18px' }}>
            &ldquo;{TESTIMONIALS[reviewIdx].quote}&rdquo;
          </p>
          <div className="circular-author-box">
            <h3 className="circular-name">{TESTIMONIALS[reviewIdx].name}</h3>
            <p className="circular-designation">{TESTIMONIALS[reviewIdx].designation}</p>
          </div>
          <div className="circular-controls-row" style={{ marginTop: '18px' }}>
            <div className="circular-arrow-buttons">
              <button
                type="button"
                className="circular-arrow-btn prev-btn"
                onClick={() => setReviewIdx((prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)}
                aria-label="Previous review"
              >
                ‹
              </button>
              <button
                type="button"
                className="circular-arrow-btn next-btn"
                onClick={() => setReviewIdx((prev) => (prev + 1) % TESTIMONIALS.length)}
                aria-label="Next review"
              >
                ›
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="cta-banner">
        <h2>READY TO BEGIN YOUR JOURNEY?</h2>
        <p>Explore hundreds of branching narrative pathways or create your own adventure today.</p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <Link to={primaryCtaPath} className="primary-btn" style={{ background: '#000', color: '#fff' }}>
            🚀 Start Reading Now
          </Link>
          <Link to="/signup" className="secondary-btn">
            ✨ Create Free Account
          </Link>
        </div>
      </section>

      <footer>⚡ Dynamic Story Engine &bull; Interactive Reader Portal &bull; Slush Theme Design</footer>
    </div>
  )
}

export default LandingPage
