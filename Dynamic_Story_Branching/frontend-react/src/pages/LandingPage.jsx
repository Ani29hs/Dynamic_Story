import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const DEMO_STORIES = [
  {
    id: 0,
    tag: '🌲 MYTHIC FANTASY',
    initialXp: 100,
    title: 'The Fork in the Mist',
    bgImage: 'https://images.unsplash.com/photo-1448375240586-882707db888b?q=80&w=1400&auto=format&fit=crop',
    scenes: {
      root: {
        title: 'The Fork in the Mist',
        text: 'You stand before an ancient moss-covered stone archway shrouded in silver fog. To your left, a narrow cobblestone path leads into the Whispering Forest. To your right, a torchlit spiral staircase descends into the subterranean Runed Vaults.',
        choices: [
          { text: 'Follow the cobblestone path into the Whispering Forest', next: 'forest', xpGain: 15 },
          { text: 'Descend the torchlit staircase into the Runed Vaults', next: 'vaults', xpGain: 15 },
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
        text: "Your diplomatic wisdom earned the ranger's trust! She guides you through sacred elven sanctuaries. Ending #1 Unlocked!",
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
    bgImage: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?q=80&w=1400&auto=format&fit=crop',
    scenes: {
      root: {
        title: 'Skyline Infiltration',
        text: "Rain slickers the neon-drenched chrome of Kuroshio Megacorp's 88th floor penthouse. Automated patrol drones sweep the skybridge corridor.",
        choices: [
          { text: 'Deploy an EMP grenade to blackout the security grid', next: 'emp_route', xpGain: 20 },
          { text: 'Jack your cyberdeck directly into the skybridge terminal', next: 'hack_route', xpGain: 25 },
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

const FEATURED_STORIES = [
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
    quote: 'Time-Warp Retreat completely changed how I read interactive fiction. Making a bold choice and rewinding to explore alternate fates feels magical.',
    name: 'Aarav Mehta',
    role: 'Mythic Reader • 1,420 XP',
  },
  {
    quote: 'The directed graph validation guarantees zero dead ends. Every story I pitch and play connects cleanly to satisfying endings.',
    name: 'Sofia Chen',
    role: 'Community Pitch Author',
  },
  {
    quote: 'The 2D/3D reading activity skyline and badge unlocks keep me coming back every day like a coding streak for fiction.',
    name: 'Liam Carter',
    role: 'Lore Hunter • 14-Day Streak',
  },
]

const LandingPage = () => {
  const { user, isAuthenticated } = useAuth()

  // Demo Sandbox State
  const [storyIdx, setStoryIdx] = useState(0)
  const [sceneKey, setSceneKey] = useState('root')
  const [history, setHistory] = useState([])
  const [demoXp, setDemoXp] = useState(DEMO_STORIES[0].initialXp)

  // Featured & Testimonials State
  const [featuredIdx, setFeaturedIdx] = useState(0)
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
    <div className="bg-amber-50 text-black">
      {/* Rolling Marquee Strip */}
      <div className="w-full bg-black text-yellow-300 py-2 px-4 text-xs font-black tracking-widest uppercase text-center border-b-2 border-black">
        ⚡ INTERACTIVE STORY ENGINE &bull; BRANCHING NARRATIVES &bull; TIME-WARP RETREAT &bull; EARN XP & BADGES
      </div>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-6 pt-14 pb-16 text-center">
        <div className="inline-block bg-yellow-300 border-2 border-black rounded-full px-4 py-1.5 text-xs font-black uppercase tracking-wider shadow-[3px_3px_0px_#000] mb-6">
          ⚡ INTERACTIVE BRANCHING FICTION ENGINE
        </div>

        <h1 className="text-5xl md:text-7xl font-black tracking-tight leading-none mb-6">
          YOUR CHOICES.
          <br />
          YOUR DESTINY.
        </h1>

        <p className="max-w-2xl mx-auto text-base md:text-lg font-semibold text-slate-700 mb-8">
          Immerse yourself in dynamic choose-your-own-adventure narratives where every decision creates a new
          reality. Explore multiple endings, earn XP, and retreat through time!
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 mb-12">
          <Link
            to={primaryCtaPath}
            className="px-7 py-3.5 bg-yellow-300 hover:bg-yellow-400 border-3 border-black rounded-2xl font-black text-base shadow-[5px_5px_0px_#000] transition"
          >
            {primaryCtaLabel}
          </Link>
          <a
            href="#sandbox"
            className="px-7 py-3.5 bg-white hover:bg-slate-100 border-3 border-black rounded-2xl font-black text-base shadow-[5px_5px_0px_#000] transition"
          >
            ✨ Try Live Demo
          </a>
        </div>

        {/* Dedicated Video Showcase Box */}
        <div className="max-w-5xl mx-auto bg-white border-4 border-black rounded-3xl overflow-hidden shadow-[8px_8px_0px_#000]">
          <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between border-b-4 border-black text-xs font-black">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500 border border-black" />
              <span className="w-3 h-3 rounded-full bg-yellow-400 border border-black" />
              <span className="w-3 h-3 rounded-full bg-emerald-400 border border-black" />
            </div>
            <span>✦ REAL-TIME NARRATIVE ENGINE STREAM</span>
            <span className="text-emerald-300">LIVE 1080P</span>
          </div>
          <div className="w-full h-[320px] md:h-[460px] bg-black">
            <video autoPlay loop muted playsInline className="w-full h-full object-cover">
              <source src="/media/hero-demo.mp4" type="video/mp4" />
            </video>
          </div>
        </div>
      </section>

      {/* Interactive Story Sandbox */}
      <section id="sandbox" className="bg-slate-950 text-white py-16 px-6 border-y-4 border-black">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <span className="inline-block bg-emerald-300 text-black border-2 border-black rounded-full px-4 py-1 text-xs font-black uppercase mb-3">
              ✨ NOW IT&apos;S YOUR TURN
            </span>
            <h2 className="text-3xl md:text-4xl font-black">TRY THE STORY ENGINE YOURSELF</h2>
            <p className="text-slate-300 font-medium mt-2 max-w-2xl mx-auto">
              Read the scene below, pick a choice, and watch how the story branches in real time.
            </p>
          </div>

          <div
            className="relative rounded-3xl border-4 border-white/20 overflow-hidden min-h-[420px] flex flex-col justify-between p-6 md:p-10 bg-cover bg-center shadow-2xl"
            style={{ backgroundImage: `linear-gradient(rgba(15,23,42,0.72), rgba(15,23,42,0.88)), url(${currentDemo.bgImage})` }}
          >
            {/* Top HUD */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="bg-emerald-300 text-black border-2 border-black rounded-full px-4 py-1 text-xs font-black">
                {currentDemo.tag}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={rewindDemo}
                  disabled={history.length === 0}
                  className="px-4 py-1.5 bg-white text-black border-2 border-black rounded-full text-xs font-black disabled:opacity-40 cursor-pointer"
                >
                  ⏪ RETREAT
                </button>
                <span className="bg-yellow-300 text-black border-2 border-black rounded-full px-4 py-1 text-xs font-black">
                  ⭐ {demoXp} XP
                </span>
              </div>
            </div>

            {/* Scene & Choices */}
            <div className="my-8">
              <h3 className="text-2xl md:text-3xl font-black mb-3">{currentScene.title}</h3>
              <p className="text-slate-200 text-base md:text-lg leading-relaxed max-w-3xl mb-6">
                {currentScene.text}
              </p>

              {!currentScene.isEnding ? (
                <div className="grid md:grid-cols-2 gap-3">
                  {currentScene.choices.map((choice) => (
                    <button
                      key={choice.next}
                      type="button"
                      onClick={() => pickDemoChoice(choice)}
                      className="text-left p-4 bg-white/10 hover:bg-yellow-300 hover:text-black border-2 border-white/40 hover:border-black rounded-2xl font-bold transition cursor-pointer"
                    >
                      ➜ {choice.text}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => selectDemoStory(storyIdx)}
                    className="px-5 py-2.5 bg-yellow-300 text-black border-2 border-black rounded-xl font-black cursor-pointer"
                  >
                    ↻ Replay Demo
                  </button>
                  <button
                    type="button"
                    onClick={rewindDemo}
                    className="px-5 py-2.5 bg-white text-black border-2 border-black rounded-xl font-black cursor-pointer"
                  >
                    ⏪ Try Other Branch
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Demo Story Switcher Chips */}
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            {DEMO_STORIES.map((story, idx) => (
              <button
                key={story.id}
                type="button"
                onClick={() => selectDemoStory(idx)}
                className={`px-4 py-2 rounded-full border-2 border-black font-black text-xs cursor-pointer transition ${
                  storyIdx === idx ? 'bg-yellow-300 text-black' : 'bg-slate-800 text-white hover:bg-slate-700'
                }`}
              >
                {story.tag} — {story.title}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Strip */}
      <section className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { num: '100+', label: 'Branching Pathways', bg: 'bg-white' },
            { num: '10K+', label: 'Player Choices Decided', bg: 'bg-yellow-200' },
            { num: '100%', label: 'Graph Loop Protection', bg: 'bg-emerald-200' },
            { num: '4.9★', label: 'Reader Satisfaction', bg: 'bg-violet-200' },
          ].map((stat) => (
            <div
              key={stat.label}
              className={`${stat.bg} border-3 border-black rounded-2xl p-5 shadow-[4px_4px_0px_#000]`}
            >
              <div className="text-3xl font-black">{stat.num}</div>
              <div className="text-xs font-extrabold uppercase text-slate-700 mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-12">
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-black">BUILT FOR READERS & CREATORS</h2>
          <p className="text-slate-700 font-semibold mt-2">
            Engineered with directed graph validation and interactive choice mechanics.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {[
            {
              badge: '🗺️ Directed Graph Architecture',
              title: 'DIRECTED GRAPH LOGIC',
              desc: 'No dead-end loops or orphan scenes. Graph validation guarantees every decision path connects to a satisfying conclusion.',
              bg: 'bg-white',
            },
            {
              badge: '⚡ Reader Progression',
              title: 'XP & REWARDS SYSTEM',
              desc: 'Earn XP upon completing stories, discovering hidden branches, and submitting community story pitches.',
              bg: 'bg-yellow-300',
            },
            {
              badge: '⏪ Narrative Second Chances',
              title: 'TIME-WARP RETREAT',
              desc: 'Triggered an untimely bad ending? Use retreat tokens to step back through time and alter your path.',
              bg: 'bg-emerald-300',
            },
            {
              badge: '🎨 Creator Studio',
              title: 'VISUAL NODE BUILDER',
              desc: 'Admins can visually author branching scenes, link decision points, mark win/loss endings, and publish with 1 click.',
              bg: 'bg-purple-200',
            },
          ].map((feat) => (
            <div
              key={feat.title}
              className={`${feat.bg} border-4 border-black rounded-3xl p-7 shadow-[6px_6px_0px_#000]`}
            >
              <span className="inline-block bg-white border-2 border-black rounded-full px-3 py-1 text-xs font-black mb-4">
                {feat.badge}
              </span>
              <h3 className="text-2xl font-black mb-2">{feat.title}</h3>
              <p className="font-semibold text-slate-800">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Adventures Carousel */}
      <section id="stories" className="max-w-6xl mx-auto px-6 py-12">
        <div className="text-center mb-8">
          <h2 className="text-3xl md:text-4xl font-black">FEATURED ADVENTURES</h2>
          <p className="text-slate-700 font-semibold mt-2">
            Dive into top-rated branching fiction experiences created by our community.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURED_STORIES.map((story, idx) => (
            <div
              key={story.title}
              onClick={() => setFeaturedIdx(idx)}
              className={`bg-white border-3 border-black rounded-2xl overflow-hidden cursor-pointer transition ${
                featuredIdx === idx
                  ? 'shadow-[6px_6px_0px_#000] -translate-y-1 ring-2 ring-yellow-400'
                  : 'shadow-[3px_3px_0px_#000] opacity-90 hover:opacity-100'
              }`}
            >
              <img src={story.image} alt={story.title} className="w-full h-44 object-cover border-b-3 border-black" />
              <div className="p-4">
                <h3 className="font-black text-base mb-1">{story.title}</h3>
                <p className="text-xs font-semibold text-slate-600">{story.caption}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="reviews" className="max-w-4xl mx-auto px-6 py-12">
        <div className="bg-white border-4 border-black rounded-3xl p-8 shadow-[8px_8px_0px_#000] text-center">
          <span className="inline-block bg-yellow-300 border-2 border-black rounded-full px-3 py-1 text-xs font-black uppercase mb-4">
            ⭐ Reader Reviews
          </span>
          <p className="text-lg md:text-xl font-bold text-slate-800 mb-6">
            &ldquo;{TESTIMONIALS[reviewIdx].quote}&rdquo;
          </p>
          <div className="font-black text-base">{TESTIMONIALS[reviewIdx].name}</div>
          <div className="text-xs font-bold text-indigo-700 mb-6">{TESTIMONIALS[reviewIdx].role}</div>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setReviewIdx((prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)}
              className="w-10 h-10 bg-white hover:bg-yellow-200 border-2 border-black rounded-full font-black cursor-pointer"
              aria-label="Previous review"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => setReviewIdx((prev) => (prev + 1) % TESTIMONIALS.length)}
              className="w-10 h-10 bg-white hover:bg-yellow-200 border-2 border-black rounded-full font-black cursor-pointer"
              aria-label="Next review"
            >
              ›
            </button>
          </div>
        </div>
      </section>

      {/* Final CTA Banner */}
      <section className="max-w-5xl mx-auto px-6 py-12">
        <div className="bg-yellow-300 border-4 border-black rounded-3xl p-10 text-center shadow-[8px_8px_0px_#000]">
          <h2 className="text-3xl md:text-4xl font-black mb-3">READY TO BEGIN YOUR JOURNEY?</h2>
          <p className="font-bold text-slate-800 mb-6">
            Explore branching narrative pathways or create your own adventure today.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              to={primaryCtaPath}
              className="px-6 py-3 bg-black text-white border-2 border-black rounded-2xl font-black hover:bg-slate-800 transition"
            >
              🚀 Start Reading Now
            </Link>
            <Link
              to="/signup"
              className="px-6 py-3 bg-white text-black border-2 border-black rounded-2xl font-black hover:bg-slate-100 transition"
            >
              ✨ Create Free Account
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t-4 border-black bg-white py-6 px-6 text-center text-xs font-black uppercase tracking-wider">
        ⚡ Dynamic Story Engine &bull; Interactive Reader Portal &bull; React + Tailwind Edition
      </footer>
    </div>
  )
}

export default LandingPage
