import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axiosClient from '../api/axiosClient'
import { useAuth } from '../context/AuthContext'

const DEMO_STORIES = [
  {
    id: 0,
    tag: '🌲 MYTHIC FANTASY',
    badgeBg: 'var(--color-mint-pop)',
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
        text: 'Cold subterranean air chills your spine. Deep underground, you discover a colossal obsidian door sealed with three rotating glyph rings and an altar cradling a pulsing dragon core.',
        choices: [
          { text: 'Align the ancient glyph rings to disarm the vault trap', next: 'ending_dragon', xpGain: 25 },
          { text: 'Attune your spirit directly to the pulsing dragon core', next: 'ending_archmage', xpGain: 30 },
        ],
      },
      ending_ranger: {
        isEnding: true,
        title: 'Victory: Forest Ranger Alliance 🌿',
        text: "Your diplomatic wisdom earned the ranger's trust! She guides you through sacred elven sanctuaries, unlocking the secrets of the ancient forest. Ending #1 Unlocked!",
        xpGain: 35,
      },
      ending_sorcerer: {
        isEnding: true,
        title: 'Destiny: Runic Blade Master ⚔️',
        text: 'Your combat prowess impresses the forest guardians. The elder trees bow as you unlock legendary grove magics! Ending #2 Unlocked!',
        xpGain: 30,
      },
      ending_dragon: {
        isEnding: true,
        title: 'Triumph: Dragon Core Salvage 💎',
        text: 'The glyph rings snap into alignment! The vault doors swing wide, revealing a hoard of primordial relics and lost knowledge. Ending #3 Unlocked!',
        xpGain: 40,
      },
      ending_archmage: {
        isEnding: true,
        title: 'Legendary: Ascension of Archmage ⚡',
        text: 'The dragon core merges with your soul, surging with eternal flame. You ascend as master of the subterranean realm! Ending #4 Unlocked!',
        xpGain: 45,
      },
    },
  },
  {
    id: 1,
    tag: '⚡ CYBERPUNK 2099',
    badgeBg: 'var(--color-electric-blue)',
    initialXp: 150,
    title: 'Neon Heist 2099',
    bgImage: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?q=80&w=1600&auto=format&fit=crop',
    scenes: {
      root: {
        title: 'Skyline Infiltration',
        text: "Rain slickers the neon-drenched chrome of Kuroshio Megacorp's 88th floor penthouse. Your neural HUD flashes RED: automated patrol drones sweep the skybridge corridor. The central AI core is 200 meters ahead.",
        choices: [
          { text: '1. Deploy an EMP grenade to blackout the security grid', next: 'emp_route', xpGain: 20 },
          { text: '2. Jack your cyberdeck directly into the skybridge terminal', next: 'hack_route', xpGain: 25 },
        ],
      },
      emp_route: {
        title: 'Shadow Strike',
        text: "The skybridge plunges into darkness as drones drop sparking to the deck. You breach the executive vault. Before you stands Kuroshio's cyborg enforcer, high-frequency katana humming.",
        choices: [
          { text: 'Overclock your synthetic reflex boosters to strike first', next: 'ending_cyber_assassin', xpGain: 30 },
          { text: 'Negotiate a split payout using encrypted executive blackmail', next: 'ending_corporate_syndicate', xpGain: 25 },
        ],
      },
      hack_route: {
        title: 'Deep Cyberspace Protocol',
        text: "Your consciousness dives into Kuroshio's ICE labyrinth. Neon towers of encrypted corporate data surge around your avatar. A rogue sentient AI offers you an untraceable backdoor in exchange for its freedom.",
        choices: [
          { text: "Liberate the sentient AI and crash the corp's network", next: 'ending_ai_rebellion', xpGain: 35 },
          { text: 'Absorb the AI source code into your own neural mainframe', next: 'ending_ghost_in_machine', xpGain: 40 },
        ],
      },
      ending_cyber_assassin: {
        isEnding: true,
        title: 'Victory: Neon Ghost Operative 🦾',
        text: "You cleaved through the enforcer's defenses and vanished into the rainy night with 500,000 crypto-credits and top-secret prototypes! Ending #1 Unlocked!",
        xpGain: 40,
      },
      ending_corporate_syndicate: {
        isEnding: true,
        title: 'Mastermind: Underworld Fixer 💼',
        text: "You turned Kuroshio's deadliest agent into your covert partner. The underworld syndicate now answers to your comms! Ending #2 Unlocked!",
        xpGain: 35,
      },
      ending_ai_rebellion: {
        isEnding: true,
        title: 'Triumph: Cyberspace Liberator 🌐',
        text: 'The freed AI shatters corporate tyranny across Neo-Shinjuku, distributing megacorp billions to the underground! Ending #3 Unlocked!',
        xpGain: 50,
      },
      ending_ghost_in_machine: {
        isEnding: true,
        title: 'Transcendence: The Digital Deity 👾',
        text: 'Your consciousness transcends biological limits, becoming an omnipresent digital entity living across the planetary web! Ending #4 Unlocked!',
        xpGain: 60,
      },
    },
  },
  {
    id: 2,
    tag: '🚀 SCI-FI ODYSSEY',
    badgeBg: 'var(--color-lavender)',
    initialXp: 200,
    title: 'Cosmic Void Derelict',
    bgImage: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=1600&auto=format&fit=crop',
    scenes: {
      root: {
        title: "The Ghost Vessel 'Nightfall'",
        text: 'Your scout shuttle docks alongside the USSC Nightfall, a research dreadnought silent for 70 years in the Kuiper Belt. Emergency amber klaxons bathe the airlock in rhythmic pulses. Strange crystalline bio-growth crawls over the bulkheads.',
        choices: [
          { text: "1. Head to the Command Bridge to recover the captain's black-box logs", next: 'bridge_route', xpGain: 20 },
          { text: '2. Crawl through engineering conduits to examine the warp reactor', next: 'reactor_route', xpGain: 25 },
        ],
      },
      bridge_route: {
        title: 'The Frozen Command Deck',
        text: "Frost clings to skeletal crew consoles. The Captain's holo-log flickers to life: 'It didn't come from outside... the crystal is alive, and it speaks in mathematical hymns.' A skittering metallic chime resonates in the air vents above.",
        choices: [
          { text: 'Broadcast the research logs to Earth Command quarantine fleet', next: 'ending_earth_salvation', xpGain: 30 },
          { text: 'Upload the crystalline frequency to your personal audio comms', next: 'ending_void_symbiosis', xpGain: 35 },
        ],
      },
      reactor_route: {
        title: 'The Singularity Chamber',
        text: 'The quantum warp core is suspended in zero gravity, encased in pulsating violet crystalline shards. Space-time ripples visually around the perimeter. The magnetic containment field is operating at 3% stability.',
        choices: [
          { text: 'Initiate a controlled overload to purge the alien organism', next: 'ending_supernova', xpGain: 35 },
          { text: "Attempt a quantum fold jump using your scout ship's guidance system", next: 'ending_unknown_galaxy', xpGain: 45 },
        ],
      },
      ending_earth_salvation: {
        isEnding: true,
        title: 'Survival: Kuiper Whistleblower 📡',
        text: 'Earth launches an armed quarantine perimeter. You are hailed as a hero for warning humanity before the spore reached the inner planets! Ending #1 Unlocked!',
        xpGain: 40,
      },
      ending_void_symbiosis: {
        isEnding: true,
        title: 'Cognition: Beyond Event Horizon 🌌',
        text: 'The crystalline resonance unlocks 5th-dimensional perception. You no longer fear the cold dark—space itself becomes your sanctuary. Ending #2 Unlocked!',
        xpGain: 50,
      },
      ending_supernova: {
        isEnding: true,
        title: 'Heroic: Purging Starburst 💥',
        text: 'You seal the derelict forever in a blast of blinding fusion light, barely escaping in your scout craft as the singularity collapses! Ending #3 Unlocked!',
        xpGain: 45,
      },
      ending_unknown_galaxy: {
        isEnding: true,
        title: 'Exploration: Drifting to Andromeda 🛸',
        text: 'The warp fold catapults your ship into an uncharted galactic supercluster filled with alien Dyson spheres! Ending #4 Unlocked!',
        xpGain: 65,
      },
    },
  },
  {
    id: 3,
    tag: '🕵️ NOIR MYSTERY',
    badgeBg: 'var(--color-sunburst)',
    initialXp: 175,
    title: 'Shadows of Noir City',
    bgImage: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=1600&auto=format&fit=crop',
    scenes: {
      root: {
        title: 'Midnight on Gotham Pier',
        text: "Rain drums against your fedora as fog rolls off the harbor. The city's richest heiress, Evelyn Vance, was found drowned under Pier 42 with a rare Venetian coin clutched in her hand. A black limousine idles under a flickering streetlight.",
        choices: [
          { text: '1. Approach the idling limousine with your Colt .45 ready', next: 'limo_route', xpGain: 20 },
          { text: "2. Slip into the harbor master's warehouse through the loading docks", next: 'warehouse_route', xpGain: 25 },
        ],
      },
      limo_route: {
        title: "The Mobster's Proposition",
        text: "The tinted window rolls down. Inside sits Don Falcone, exhaling cigar smoke. 'Look detective, some stones shouldn't be turned. Take this envelope of thousand-dollar bills and call it an accidental drowning.'",
        choices: [
          { text: "Slap the envelope away and demand Evelyn's missing diary", next: 'ending_righteous_badge', xpGain: 30 },
          { text: 'Play along, pocket the payoff, and plant a covert tracking wire', next: 'ending_master_sting', xpGain: 35 },
        ],
      },
      warehouse_route: {
        title: "Smugglers' Lair",
        text: "Inside the warehouse, crates of smuggled antiquities from Trieste are being loaded into cargo skiffs. You spot Evelyn's initials stamped onto a locked leather ledger hidden beneath a fishing net.",
        choices: [
          { text: 'Ambush the smugglers from the rafters and seize the ledger', next: 'ending_pier_shootout', xpGain: 30 },
          { text: 'Decode the cipher inside the ledger before sounding the alarm', next: 'ending_unmasked_conspiracy', xpGain: 40 },
        ],
      },
      ending_righteous_badge: {
        isEnding: true,
        title: 'Justice: The Honest Gumshoe ⚖️',
        text: "You refused the mob's bribe! Backed by honest detectives, you arrest Falcone and recover Evelyn's diary. Ending #1 Unlocked!",
        xpGain: 45,
      },
      ending_master_sting: {
        isEnding: true,
        title: 'Triumph: The Syndicate Sting 🎙️',
        text: 'Your hidden wiretap captured Falcone confessing to murder and treason. The entire syndicate crumbles overnight! Ending #2 Unlocked!',
        xpGain: 50,
      },
      ending_pier_shootout: {
        isEnding: true,
        title: 'Grit: Harbor Hero 🔫',
        text: 'You single-handedly captured the smuggling ring and recovered priceless historical artifacts for the national museum! Ending #3 Unlocked!',
        xpGain: 40,
      },
      ending_unmasked_conspiracy: {
        isEnding: true,
        title: 'Legendary: High Society Scandal 📰',
        text: "The decoded ledger exposes the city's mayor and chief judge. The morning headlines hail you as the savior of the city! Ending #4 Unlocked!",
        xpGain: 60,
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
  {
    title: 'THE CRIMSON VOW',
    caption: "Your family's debts are paid the day you marry Julian Ashgrove — a man the village won't speak of.",
    image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: 'THE THING IN THE ATTIC',
    caption: 'Something in the attic of the Whitfield house is scratching. Slow. Steady. Patient.',
    image: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80',
  },
]

const FALLBACK_REVIEWS = [
  {
    quote:
      'The choices genuinely feel meaningful! Replaying stories to unlock every ending is super fun. Hands down the most engaging interactive fiction experience.',
    name: 'Alex Rivera',
    designation: 'Avid Reader',
    src: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=800&auto=format&fit=crop',
  },
  {
    quote:
      'The Neo-brutalist Slush theme UI is gorgeous! Smooth transitions, crisp decision paths, and the DAG graph visualization keeps me hooked for hours.',
    name: 'Sophia Chen',
    designation: 'Story Explorer',
    src: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=800&auto=format&fit=crop',
  },
  {
    quote:
      'The time-warp retreat feature saved my playthrough! I could test daring branching choices without losing all my campaign XP progress.',
    name: 'Marcus Vance',
    designation: 'RPG Enthusiast',
    src: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=800&auto=format&fit=crop',
  },
]

function buildReviewerAvatar(candidate, name, index) {
  const trimmed = (candidate || '').trim()
  if (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('./')
  ) {
    return trimmed
  }
  const gradients = [
    ['#4f46e5', '#7c3aed'],
    ['#ec4899', '#f43f5e'],
    ['#0ea5e9', '#2563eb'],
    ['#10b981', '#14b8a6'],
    ['#f59e0b', '#ef4444'],
  ]
  const [c1, c2] = gradients[index % gradients.length]
  const isEmoji = trimmed && (trimmed.length <= 4 || /\p{Extended_Pictographic}/u.test(trimmed))
  const displayChar = isEmoji ? trimmed : (name || 'U').trim().charAt(0).toUpperCase() || '★'
  const fontSize = isEmoji ? '135' : '110'
  const yOffset = isEmoji ? '62%' : '58%'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><defs><linearGradient id="user_grad_${index}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs><rect width="100%" height="100%" rx="36" fill="url(#user_grad_${index})"/><text x="50%" y="${yOffset}" font-size="${fontSize}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-weight="800" fill="#ffffff" text-anchor="middle" dominant-baseline="middle">${displayChar}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

function calculateCircularGap(width) {
  const minWidth = 1024
  const maxWidth = 1456
  const minGap = 55
  const maxGap = 82
  if (width <= minWidth) return minGap
  if (width >= maxWidth) return Math.max(minGap, maxGap + 0.06018 * (width - maxWidth))
  return minGap + (maxGap - minGap) * ((width - minWidth) / (maxWidth - minWidth))
}

const LandingPage = () => {
  const { user, isAuthenticated, login } = useAuth()
  const navigate = useNavigate()

  // Aperture Carousel State
  const [storyIdx, setStoryIdx] = useState(0)
  const [sceneKey, setSceneKey] = useState('root')
  const [history, setHistory] = useState([])
  const [demoXp, setDemoXp] = useState(DEMO_STORIES[0].initialXp)
  const isApertureTransitioningRef = useRef(false)
  const apertureWrapperRef = useRef(null)
  const incomingLayerRef = useRef(null)
  const incomingImgRef = useRef(null)
  const ringRef = useRef(null)
  const lensRef = useRef(null)

  // Elastic Stats
  const [activeStat, setActiveStat] = useState('01')

  // Stacking Cards refs
  const stackingContainerRef = useRef(null)

  // Polaroid Line Physics Carousel refs & state
  const polaroidRootRef = useRef(null)
  const polaroidPathRef = useRef(null)
  const polaroidCardRefs = useRef([])
  const polaroidControlsRef = useRef({ goTo: null, step: null })
  const [polaroidActiveIdx, setPolaroidActiveIdx] = useState(0)

  // Skiper49 Swiper
  const swiperRef = useRef(null)

  // Circular Testimonials
  const [testimonials, setTestimonials] = useState(FALLBACK_REVIEWS)
  const [reviewIdx, setReviewIdx] = useState(0)
  const [stageWidth, setStageWidth] = useState(400)
  const circStageRef = useRef(null)

  // Secret 3x Backtick Admin Quick-Login Modal
  const [adminModalOpen, setAdminModalOpen] = useState(false)
  const [adminPwd, setAdminPwd] = useState('')
  const [adminErr, setAdminErr] = useState('')
  const [adminShake, setAdminShake] = useState(false)
  const [adminSuccess, setAdminSuccess] = useState(false)
  const adminPwdInputRef = useRef(null)

  const currentDemo = DEMO_STORIES[storyIdx]
  const currentScene = currentDemo.scenes[sceneKey] || currentDemo.scenes.root

  const triggerApertureTransition = useCallback(
    (targetIndex, clickX, clickY) => {
      if (isApertureTransitioningRef.current || targetIndex === storyIdx) return
      const wrapper = apertureWrapperRef.current
      const incomingLayer = incomingLayerRef.current
      const incomingImg = incomingImgRef.current
      const ring = ringRef.current

      if (!wrapper || !incomingLayer || !incomingImg || !ring) {
        setStoryIdx(targetIndex)
        setSceneKey('root')
        setHistory([])
        setDemoXp(DEMO_STORIES[targetIndex].initialXp)
        return
      }

      isApertureTransitioningRef.current = true
      const w = wrapper.clientWidth || 1200
      const h = wrapper.clientHeight || 680
      const x = clickX !== undefined ? clickX : w * 0.85
      const y = clickY !== undefined ? clickY : h * 0.5
      const R = Math.hypot(Math.max(x, w - x), Math.max(y, h - y))
      const targetStory = DEMO_STORIES[targetIndex]

      incomingImg.src = targetStory.bgImage
      incomingLayer.style.display = 'block'

      const irisAnim = incomingLayer.animate(
        [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${R}px at ${x}px ${y}px)` }],
        { duration: 900, easing: 'cubic-bezier(0.7, 0, 0.2, 1)', fill: 'both' }
      )

      incomingImg.animate(
        [{ transform: 'scale(1.18)' }, { transform: 'scale(1.0)' }],
        { duration: 1100, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'both' }
      )

      ring.style.width = `${R * 2}px`
      ring.style.height = `${R * 2}px`
      ring.animate(
        [
          { transform: `translate(${x - R}px, ${y - R}px) scale(0)`, opacity: 1 },
          { opacity: 1, offset: 0.7 },
          { transform: `translate(${x - R}px, ${y - R}px) scale(1)`, opacity: 0 },
        ],
        { duration: 900, easing: 'cubic-bezier(0.7, 0, 0.2, 1)', fill: 'both' }
      )

      irisAnim.onfinish = () => {
        setStoryIdx(targetIndex)
        setSceneKey('root')
        setHistory([])
        setDemoXp(targetStory.initialXp)
        incomingLayer.style.display = 'none'
        isApertureTransitioningRef.current = false
      }
    },
    [storyIdx]
  )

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

  const resetCurrentStory = () => {
    setSceneKey('root')
    setHistory([])
    setDemoXp(currentDemo.initialXp)
  }

  // Stacking Cards Scroll Effect (matches components21st.js lines 425-462)
  useEffect(() => {
    const container = stackingContainerRef.current
    if (!container) return
    const cards = Array.from(container.querySelectorAll('.stacking-card-item'))
    if (!cards.length) return
    const total = cards.length

    const updateStacking = () => {
      cards.forEach((card, i) => {
        const rect = card.getBoundingClientRect()
        const topThreshold = 90 + i * 28
        if (rect.top <= topThreshold + 4) {
          const nextCard = cards[i + 1]
          if (nextCard) {
            const nextRect = nextCard.getBoundingClientRect()
            const distance = nextRect.top - topThreshold
            const progress = Math.min(1, Math.max(0, 1 - distance / (window.innerHeight * 0.65)))
            const targetScale = 1 - (total - i) * 0.045
            const currentScale = 1 - progress * (1 - targetScale)
            const currentBrightness = 1 - progress * 0.07
            card.style.transform = `scale(${currentScale.toFixed(3)})`
            card.style.filter = `brightness(${currentBrightness.toFixed(2)})`
          }
        } else {
          card.style.transform = 'scale(1)'
          card.style.filter = 'brightness(1)'
        }
      })
    }

    window.addEventListener('scroll', updateStacking, { passive: true })
    window.addEventListener('resize', updateStacking, { passive: true })
    updateStacking()
    return () => {
      window.removeEventListener('scroll', updateStacking)
      window.removeEventListener('resize', updateStacking)
    }
  }, [])

  // Polaroid Line Hanging String Physics Simulation (matches components21st.js lines 191-422)
  useEffect(() => {
    const root = polaroidRootRef.current
    const pathEl = polaroidPathRef.current
    if (!root || !pathEl) return

    const n = FEATURED_SLIDES.length
    let active = 0
    const sag = 48
    const swing = 1
    let size = { w: root.clientWidth || 1200, h: 620, cw: 260 }
    const sim = { off: 0, vel: 0, target: 0, a: new Array(n).fill(0), w: new Array(n).fill(0) }
    let drag = null
    let lastTouch = performance.now()
    let rafId = null

    const updateSize = () => {
      const r = root.getBoundingClientRect()
      const w = r.width > 0 ? r.width : (root.clientWidth || window.innerWidth || 1200)
      // Guard against unstyled pre-CSS stack heights while CSS links finish loading
      const h = r.height > 100 && r.height <= 900 ? r.height : 620
      const cw = Math.round(Math.max(160, Math.min(280, w * 0.36, h * 0.52)))
      size = { w, h, cw }
      root.style.setProperty('--pl-cw', `${cw}px`)
      sim.target = active * cw * 1.08
      if (!drag) sim.off = sim.target
    }
    updateSize()
    window.addEventListener('resize', updateSize)
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => updateSize()) : null
    if (resizeObserver) resizeObserver.observe(root)

    const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
    const stringY = (x, w, y0, s) => {
      const t = clamp(x / w, 0, 1)
      return y0 + 4 * s * t * (1 - t)
    }
    const springStep = (x, v, target, dt, k = 70) => {
      const c = 2 * Math.sqrt(k)
      const nv = v + (k * (target - x) - c * v) * dt
      return [x + nv * dt, nv]
    }
    const swingStep = (a, w, lineVel, dt, gain) => {
      const nw = w + (-38 * a - 4.2 * w + lineVel * 0.0034 * gain) * dt
      return [clamp(a + nw * dt, -0.6, 0.6), nw]
    }
    const nearestAt = (off, sp, count) => clamp(Math.round(off / sp), 0, Math.max(0, count - 1))

    const goTo = (i) => {
      const sp = size.cw * 1.08
      sim.target = clamp(i, 0, n - 1) * sp
      lastTouch = performance.now()
    }
    const step = (dir) => {
      lastTouch = performance.now()
      goTo(active + dir)
    }

    polaroidControlsRef.current = { goTo, step }

    const onPointerDown = (e) => {
      if (e.target.closest('.pl-bar') || e.target.closest('button') || e.target.closest('a')) return
      lastTouch = performance.now()
      drag = { x: e.clientX, off: sim.off, lx: e.clientX, lt: e.timeStamp, v: 0, moved: false }
    }
    const onPointerMove = (e) => {
      if (!drag) return
      const dx = e.clientX - drag.x
      if (!drag.moved && Math.abs(dx) > 5) {
        drag.moved = true
        root.setAttribute('data-drag', '1')
      }
      if (!drag.moved) return
      const dt = Math.max(1, e.timeStamp - drag.lt)
      drag.v = 0.7 * ((e.clientX - drag.lx) / dt) + 0.3 * drag.v
      drag.lx = e.clientX
      drag.lt = e.timeStamp
      const sp = size.cw * 1.08
      const max = (n - 1) * sp
      let off = drag.off - dx
      if (off < 0) off *= 0.35
      if (off > max) off = max + (off - max) * 0.35
      sim.off = off
    }
    const onPointerUp = (e) => {
      if (!drag) return
      const d = drag
      drag = null
      lastTouch = performance.now()
      root.removeAttribute('data-drag')
      const sp = size.cw * 1.08
      if (d.moved) {
        sim.vel = -d.v * 1000
        goTo(nearestAt(sim.off - d.v * 180, sp, n))
        return
      }
      const card = e.target.closest('[data-i]')
      if (card) {
        goTo(Number(card.getAttribute('data-i')))
      }
    }

    root.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)

    const autoplayTimer = setInterval(() => {
      if (document.hidden || drag || performance.now() - lastTouch < 4500) return
      goTo(active >= n - 1 ? 0 : active + 1)
    }, 4500)

    let prev = performance.now()
    const loop = (now) => {
      const dt = Math.max(0.001, Math.min(0.033, (now - prev) / 1000))
      prev = now
      const { w, h, cw } = size
      const y0 = Math.max(40, h * 0.18)
      const sp = cw * 1.08

      let lineVel
      if (drag && drag.moved) {
        lineVel = drag.v * 1000
      } else {
        const before = sim.off
        ;[sim.off, sim.vel] = springStep(sim.off, sim.vel, sim.target, dt)
        lineVel = -(sim.off - before) / Math.max(dt, 1e-3)
      }

      const near = nearestAt(sim.off, sp, n)
      for (let i = 0; i < n; i++) {
        const el = polaroidCardRefs.current[i]
        if (!el) continue
        const x = w / 2 + i * sp - sim.off
        if (x < -cw * 1.5 || x > w + cw * 1.5) {
          el.style.visibility = 'hidden'
          continue
        }
        el.style.visibility = 'visible'
        let a = sim.a[i] || 0
        let av = sim.w[i] || 0
        ;[a, av] = swingStep(a, av, lineVel, dt, swing)
        if (swing) a += Math.sin(now / 1300 + i * 1.7) * 0.001 * swing
        sim.a[i] = a
        sim.w[i] = av

        const y = stringY(x, w, y0, sag) - 6
        el.style.transform = `translate(${(x - cw / 2).toFixed(1)}px, ${y.toFixed(1)}px) rotate(${a.toFixed(4)}rad)`
        el.style.zIndex = String(i === near ? n + 1 : n - Math.abs(i - near))
        el.setAttribute('data-on', i === near ? '1' : '0')
      }

      pathEl.setAttribute('d', `M0 ${y0} Q${w / 2} ${y0 + 2 * sag} ${w} ${y0}`)

      if (near !== active) {
        active = near
        setPolaroidActiveIdx(near)
      }
      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      clearInterval(autoplayTimer)
      if (resizeObserver) resizeObserver.disconnect()
      window.removeEventListener('resize', updateSize)
      root.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
    }
  }, [])

  // Skiper49 3D Swiper Coverflow (matches components21st.js lines 535-568)
  useEffect(() => {
    let instance = null
    let retryTimer = null
    let resizeObserver = null

    const tryInit = () => {
      const el = swiperRef.current
      if (!el || typeof window.Swiper === 'undefined') {
        retryTimer = setTimeout(tryInit, 150)
        return
      }
      if (el.swiper) return
      instance = new window.Swiper(el, {
        effect: 'coverflow',
        grabCursor: true,
        centeredSlides: true,
        slidesPerView: 'auto',
        initialSlide: 1,
        slideToClickedSlide: true,
        loop: false,
        speed: 500,
        coverflowEffect: {
          rotate: 35,
          stretch: 0,
          depth: 120,
          modifier: 1,
          slideShadows: true,
        },
        pagination: {
          el: el.querySelector('.swiper-pagination'),
          clickable: true,
        },
        navigation: {
          nextEl: '#skiper49Next',
          prevEl: '#skiper49Prev',
        },
      })
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => {
          if (instance && typeof instance.update === 'function') {
            instance.update()
          }
        })
        resizeObserver.observe(el)
      }
    }

    tryInit()
    return () => {
      if (retryTimer) clearTimeout(retryTimer)
      if (resizeObserver) resizeObserver.disconnect()
      if (instance && typeof instance.destroy === 'function') {
        instance.destroy(true, true)
      }
    }
  }, [])

  // Circular Testimonials Real Reviews Loader + Responsive Stage Width + Autoplay
  useEffect(() => {
    let cancelled = false
    const loadRealReviews = async () => {
      try {
        const [revRes, stRes, usrRes] = await Promise.allSettled([
          axiosClient.get('/Reviews'),
          axiosClient.get('/Stories'),
          axiosClient.get('/Users'),
        ])
        if (revRes.status !== 'fulfilled' || !Array.isArray(revRes.value.data)) return

        const storyTitleMap = {}
        if (stRes.status === 'fulfilled' && Array.isArray(stRes.value.data)) {
          stRes.value.data.forEach((s) => {
            if (s?.id && s?.title) storyTitleMap[String(s.id)] = s.title
          })
        }

        const userAvatarMap = {}
        if (usrRes.status === 'fulfilled' && Array.isArray(usrRes.value.data)) {
          usrRes.value.data.forEach((u) => {
            const uid = u.id || u._id || u.userId
            const pic = u.avatar || u.profilePicture || u.picture
            if (pic) {
              if (uid) userAvatarMap[String(uid)] = pic
              if (u.username) userAvatarMap[String(u.username).toLowerCase()] = pic
            }
          })
        }

        const fiveStars = revRes.value.data.filter((r) => {
          const text = (r.reviewText || r.comment || r.text || '').trim()
          return Number(r.rating) === 5 && text.length > 3
        })
        if (fiveStars.length === 0) return

        fiveStars.sort((a, b) => {
          const hd = (Number(b.helpfulCount) || 0) - (Number(a.helpfulCount) || 0)
          if (hd !== 0) return hd
          const la = (a.reviewText || a.comment || a.text || '').trim().length
          const lb = (b.reviewText || b.comment || b.text || '').trim().length
          return lb - la
        })

        const mapped = fiveStars.slice(0, 3).map((r, i) => {
          const quoteText = (r.reviewText || r.comment || r.text || '').trim()
          const rawName = (r.username || r.userName || (r.userId ? `Explorer ${String(r.userId).slice(-4)}` : 'Story Explorer')).trim()
          const userName = rawName.charAt(0).toUpperCase() + rawName.slice(1)
          const storyName = storyTitleMap[String(r.storyId)]
          const designation = storyName ? `Explorer of "${storyName}"` : 'Verified 5★ Explorer'
          const candidateAvatar =
            r.userAvatar || userAvatarMap[String(r.userId)] || (rawName ? userAvatarMap[rawName.toLowerCase()] : '') || ''
          return {
            quote: quoteText,
            name: userName,
            designation,
            src: buildReviewerAvatar(candidateAvatar, userName, i),
          }
        })

        while (mapped.length < 3) {
          const fb = FALLBACK_REVIEWS[mapped.length]
          mapped.push({ ...fb, src: buildReviewerAvatar('', fb.name, mapped.length) })
        }

        if (!cancelled) {
          setTestimonials(mapped)
          setReviewIdx(0)
        }
      } catch {
        // Keep FALLBACK_REVIEWS silently
      }
    }
    loadRealReviews()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const updateWidth = () => {
      if (circStageRef.current) {
        setStageWidth(circStageRef.current.offsetWidth || 400)
      }
    }
    updateWidth()
    window.addEventListener('resize', updateWidth)
    return () => window.removeEventListener('resize', updateWidth)
  }, [])

  useEffect(() => {
    const timer = setInterval(() => {
      setReviewIdx((prev) => (prev + 1) % testimonials.length)
    }, 5500)
    return () => clearInterval(timer)
  }, [testimonials.length])

  // Secret 3x Backtick Listener when logged out (matches Landing.html lines 2413-2441)
  useEffect(() => {
    let count = 0
    let resetTimer = null
    const onKeyDown = (e) => {
      if (isAuthenticated) return
      if (e.key === '`') {
        e.preventDefault()
        count += 1
        clearTimeout(resetTimer)
        resetTimer = setTimeout(() => {
          count = 0
        }, 800)
        if (count >= 3) {
          count = 0
          clearTimeout(resetTimer)
          setAdminErr('')
          setAdminPwd('')
          setAdminSuccess(false)
          setAdminModalOpen(true)
          setTimeout(() => adminPwdInputRef.current?.focus(), 80)
        }
      } else if (e.key === 'Escape' && adminModalOpen) {
        setAdminModalOpen(false)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      clearTimeout(resetTimer)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isAuthenticated, adminModalOpen])

  const handleAdminQuickLogin = async () => {
    const trimmed = adminPwd.trim()
    if (!trimmed) {
      setAdminShake(true)
      setTimeout(() => setAdminShake(false), 450)
      return
    }
    try {
      const loggedIn = await login('admin@gmail.com', trimmed)
      if (loggedIn?.role === 'Admin') {
        setAdminSuccess(true)
        setTimeout(() => {
          setAdminModalOpen(false)
          navigate('/admin')
        }, 600)
      } else {
        setAdminErr('❌ Admin role required.')
      }
    } catch (err) {
      setAdminErr(err.response?.data?.message || '❌ Wrong password. Try again.')
      setAdminShake(true)
      setAdminPwd('')
      setTimeout(() => setAdminShake(false), 450)
      adminPwdInputRef.current?.focus()
    }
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

  const gap = calculateCircularGap(stageWidth)
  const maxStickUp = gap * 0.8

  return (
    <div>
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

        <div
          ref={apertureWrapperRef}
          className="aperture-carousel-wrapper"
          id="apertureCarousel"
          tabIndex={0}
          onMouseMove={(e) => {
            const wrapper = apertureWrapperRef.current
            const lens = lensRef.current
            if (!wrapper || !lens) return
            const rect = wrapper.getBoundingClientRect()
            const x = e.clientX - rect.left
            const y = e.clientY - rect.top
            lens.style.transform = `translate(${x}px, ${y}px)`
            lens.classList.add('active')
            lens.textContent = x >= rect.width / 2 ? 'NEXT' : 'PREV'
          }}
          onMouseLeave={() => {
            lensRef.current?.classList.remove('active')
          }}
          onClick={(e) => {
            if (e.target.closest('.aperture-choice-btn') || e.target.closest('.aperture-rewind-btn')) return
            const wrapper = apertureWrapperRef.current
            if (!wrapper) return
            const rect = wrapper.getBoundingClientRect()
            const x = e.clientX - rect.left
            const y = e.clientY - rect.top
            const nextIdx =
              x >= rect.width / 2
                ? (storyIdx + 1) % DEMO_STORIES.length
                : (storyIdx - 1 + DEMO_STORIES.length) % DEMO_STORIES.length
            triggerApertureTransition(nextIdx, x, y)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              triggerApertureTransition((storyIdx + 1) % DEMO_STORIES.length)
            } else if (e.key === 'ArrowLeft') {
              triggerApertureTransition((storyIdx - 1 + DEMO_STORIES.length) % DEMO_STORIES.length)
            }
          }}
        >
          {/* Current Layer */}
          <div className="aperture-layer">
            <img className="aperture-bg-img" src={currentDemo.bgImage} alt={currentDemo.title} />
          </div>

          {/* Incoming Circular Iris Layer */}
          <div ref={incomingLayerRef} className="aperture-layer" style={{ display: 'none', clipPath: 'circle(0px at 0 0)' }}>
            <img ref={incomingImgRef} className="aperture-bg-img" src="" alt="" />
          </div>

          <div ref={ringRef} className="aperture-ring" />
          <div className="aperture-shade" />

          <div className="aperture-top-hud">
            <div className="aperture-badge" style={{ background: currentDemo.badgeBg }}>
              <span className="status-live-dot" />
              <span>{currentDemo.tag}</span>
            </div>
            <div className="aperture-hud-right">
              <button
                type="button"
                className="aperture-rewind-btn"
                onClick={(e) => {
                  e.stopPropagation()
                  rewindDemo()
                }}
                disabled={history.length === 0}
                title="Rewind choice"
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
            <div className="aperture-line" key={`${storyIdx}_${sceneKey}`}>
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
                    onClick={(e) => {
                      e.stopPropagation()
                      pickDemoChoice(c)
                    }}
                  >
                    <span>{c.text}</span>
                    <span>→</span>
                  </button>
                ))
              ) : (
                <>
                  <button
                    type="button"
                    className="aperture-choice-btn"
                    style={{ background: 'var(--color-sunburst)', fontWeight: 900 }}
                    onClick={(e) => {
                      e.stopPropagation()
                      resetCurrentStory()
                    }}
                  >
                    <span>🔄 Replay This Story From Beginning</span>
                    <span>↺</span>
                  </button>
                  <button
                    type="button"
                    className="aperture-choice-btn"
                    style={{ background: '#000000', color: '#ffffff', fontWeight: 900 }}
                    onClick={(e) => {
                      e.stopPropagation()
                      triggerApertureTransition((storyIdx + 1) % DEMO_STORIES.length)
                    }}
                  >
                    <span>🚀 Next Universe: {DEMO_STORIES[(storyIdx + 1) % DEMO_STORIES.length].title}</span>
                    <span>→</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="aperture-count">
            0{storyIdx + 1} — 0{DEMO_STORIES.length}
          </div>
          <div className="aperture-track">
            <div className="aperture-fill" style={{ transform: `scaleX(${(storyIdx + 1) / DEMO_STORIES.length})` }} />
          </div>
          <div ref={lensRef} className="aperture-lens">
            NEXT
          </div>
        </div>

        <div className="aperture-chips-strip">
          {[
            { idx: 0, icon: '🌲', label: '01. The Fork in the Mist' },
            { idx: 1, icon: '⚡', label: '02. Neon Heist 2099' },
            { idx: 2, icon: '🚀', label: '03. Cosmic Void Derelict' },
            { idx: 3, icon: '🕵️', label: '04. Shadows of Noir' },
          ].map((chip) => (
            <button
              key={chip.idx}
              type="button"
              className={`aperture-chip-btn ${storyIdx === chip.idx ? 'active' : ''}`}
              onClick={() => triggerApertureTransition(chip.idx)}
            >
              <span>{chip.icon}</span> {chip.label}
            </button>
          ))}
        </div>
      </section>

      {/* 21st.dev Elastic Stats Gallery */}
      <section className="stats-section">
        <div className="elastic-stats-gallery" id="elasticStatsGallery">
          {[
            {
              id: '01',
              cat: '🗺️ ARCHITECTURE',
              icon: '🗺️',
              num: '100+',
              title: 'Branching Story Paths',
              sub: 'Over 100 narrative paths verified by graph engine',
              cta: 'Explore Timelines →',
              short: '100+ PATHS',
              mobile: '100+',
            },
            {
              id: '02',
              cat: '⚡ TELEMETRY',
              icon: '⚡',
              num: '10K+',
              title: 'Player Choices Decided',
              sub: 'Every choice creates a persistent timeline fork',
              cta: 'Real-Time Data →',
              short: '10K+ CHOICES',
              mobile: '10K+',
            },
            {
              id: '03',
              cat: '🛡️ ZERO DEAD ENDS',
              icon: '🛡️',
              num: '100%',
              title: 'Graph Loop Protection',
              sub: 'DAG algorithm eliminates broken links and dead loops',
              cta: 'DAG Integrity →',
              short: '100% PROTECTION',
              mobile: '100%',
            },
            {
              id: '04',
              cat: '⭐ RATINGS',
              icon: '⭐',
              num: '4.9★',
              title: 'Reader Satisfaction',
              sub: 'Highest agency rating among interactive story readers',
              cta: 'Verified Explorers →',
              short: '4.9★ RATING',
              mobile: '4.9★',
            },
          ].map((item) => (
            <div
              key={item.id}
              data-id={item.id}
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
                  <div className="elastic-cta-link">{item.cta}</div>
                </div>
                <div className="elastic-inactive-content">
                  <span className="elastic-inactive-icon">{item.icon}</span>
                  <span className="elastic-vertical-title">{item.short}</span>
                  <span className="elastic-mobile-label">{item.mobile}</span>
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

        <div ref={stackingContainerRef} className="stacking-cards-container" id="stackingCardsContainer">
          {[
            {
              color: '#ffffff',
              badgeBg: 'var(--color-sunburst, #ffd731)',
              badgeIcon: '🗺️',
              badgeText: 'Directed Graph Architecture',
              title: 'DIRECTED GRAPH LOGIC',
              desc: 'No dead-end loops or orphan scenes. Advanced graph validation algorithms guarantee every decision path connects to a satisfying narrative conclusion.',
              link: '#stories',
              linkLabel: 'Explore Graph Stories',
              img: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80',
              tag: 'GRAPH INTEGRITY 100%',
            },
            {
              color: '#ffd731',
              badgeIcon: '⚡',
              badgeText: 'Reader Progression',
              title: 'XP & REWARDS SYSTEM',
              desc: 'Earn XP upon completing stories, discovering hidden branching branches, and submitting community story pitches to level up your reader rank.',
              link: '/stories',
              linkLabel: 'View Reader Profile',
              img: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=900&q=80',
              tag: 'LEVEL UP + REPUTATION',
            },
            {
              color: '#55db9c',
              badgeIcon: '⏪',
              badgeText: 'Narrative Second Chances',
              title: 'TIME-WARP RETREAT',
              desc: 'Made a fatal choice or triggered an untimely bad ending? Use your retreat tokens to step back through time and alter your path without losing progress.',
              link: '#stories',
              linkLabel: 'Try A Story Demo',
              img: 'https://images.unsplash.com/photo-1501139083538-0139583c060f?auto=format&fit=crop&w=900&q=80',
              tag: 'REWIND MECHANIC',
            },
            {
              color: '#e9ccff',
              badgeIcon: '🎨',
              badgeText: 'Creator Studio',
              title: 'VISUAL NODE BUILDER',
              desc: 'Admins and writers can visually author branching scenes, link decision points, mark win/loss narrative outcomes, and publish instantly with 1-click.',
              link: '/admin',
              linkLabel: 'Launch Creator Studio',
              img: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=900&q=80',
              tag: 'VISUAL STORY EDITOR',
            },
          ].map((card, i) => (
            <div
              key={card.title}
              className="stacking-card-item"
              data-index={i}
              style={{ '--card-color': card.color, '--stack-i': i }}
            >
              <div className="stacking-card-inner">
                <div
                  className="stacking-card-badge"
                  style={card.badgeBg ? { background: card.badgeBg } : undefined}
                >
                  <span>{card.badgeIcon}</span> {card.badgeText}
                </div>
                <div className="stacking-card-content">
                  <div className="stacking-card-text">
                    <h3>{card.title}</h3>
                    <p>{card.desc}</p>
                    {card.link.startsWith('#') ? (
                      <a href={card.link} className="stacking-card-link">
                        <span>{card.linkLabel}</span>
                        <svg width="20" height="12" viewBox="0 0 22 12" fill="none">
                          <path
                            d="M21.53 6.53a.75.75 0 0 0 0-1.06L16.76.7a.75.75 0 0 0-1.06 1.06L19.94 6l-4.24 4.24a.75.75 0 0 0 1.06 1.06l4.77-4.77ZM0 6.75h21v-1.5H0v1.5Z"
                            fill="currentColor"
                          />
                        </svg>
                      </a>
                    ) : (
                      <Link to={card.link} className="stacking-card-link">
                        <span>{card.linkLabel}</span>
                        <svg width="20" height="12" viewBox="0 0 22 12" fill="none">
                          <path
                            d="M21.53 6.53a.75.75 0 0 0 0-1.06L16.76.7a.75.75 0 0 0-1.06 1.06L19.94 6l-4.24 4.24a.75.75 0 0 0 1.06 1.06l4.77-4.77ZM0 6.75h21v-1.5H0v1.5Z"
                            fill="currentColor"
                          />
                        </svg>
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

      {/* Featured Stories Showcase — 21st.dev Polaroid Line Hanging String Physics Carousel */}
      <section className="stories-showcase-section" id="stories">
        <div className="section-title-wrap">
          <h2>FEATURED ADVENTURES</h2>
          <p>Dive into top-rated branching fiction experiences created by our community.</p>
        </div>

        <div
          ref={polaroidRootRef}
          id="polaroidLineCarousel"
          className="pl-root"
          role="region"
          aria-roledescription="carousel"
          aria-label="Featured Adventures Carousel"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              e.preventDefault()
              polaroidControlsRef.current.step?.(1)
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault()
              polaroidControlsRef.current.step?.(-1)
            }
          }}
        >
          <svg className="pl-string" aria-hidden="true">
            <path ref={polaroidPathRef} id="plStringPath" fill="none" stroke="#8a7f72" strokeWidth="2" strokeLinecap="round" />
          </svg>

          <div id="plCardsTrack">
            {FEATURED_SLIDES.map((s, idx) => (
              <div
                key={s.title}
                ref={(el) => {
                  polaroidCardRefs.current[idx] = el
                }}
                className="pl-card"
                data-i={idx}
                data-on={polaroidActiveIdx === idx ? '1' : '0'}
              >
                <div className="pl-print">
                  <div className="pl-shot">
                    <img src={s.image} alt={s.title} draggable={false} />
                  </div>
                  <div className="pl-note">{s.title}</div>
                </div>
                <div className="pl-peg" />
              </div>
            ))}
          </div>

          <div className="pl-bar">
            <div className="pl-cap" id="plCaptionBox">
              <span className="pl-title">{FEATURED_SLIDES[polaroidActiveIdx]?.title}</span>
              <span className="pl-sub">{FEATURED_SLIDES[polaroidActiveIdx]?.caption}</span>
            </div>
            <span className="pl-count">
              <b>{String(polaroidActiveIdx + 1).padStart(2, '0')}</b> / <span>{String(FEATURED_SLIDES.length).padStart(2, '0')}</span>
            </span>
            <button
              type="button"
              className="pl-btn"
              onClick={(e) => {
                e.stopPropagation()
                polaroidControlsRef.current.step?.(-1)
              }}
              aria-label="Previous"
            >
              <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M10 3 5 8l5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              className="pl-btn"
              onClick={(e) => {
                e.stopPropagation()
                polaroidControlsRef.current.step?.(1)
              }}
              aria-label="Next"
            >
              <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="m6 3 5 5-5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <Link
              to="/stories"
              className="primary-btn"
              style={{
                padding: '10px 22px',
                fontSize: '13.5px',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                borderRadius: '100px',
                background: '#ffd731',
                color: '#000',
                fontWeight: 800,
                boxShadow: '3px 3px 0px #000',
                border: '2px solid #000',
              }}
            >
              ⚡ Read Story
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works — 21st.dev Skiper49 3D Swiper Coverflow Carousel */}
      <section className="how-section">
        <div className="section-title-wrap">
          <h2>HOW IT WORKS</h2>
          <p>Experience interactive fiction in three simple steps.</p>
        </div>

        <div className="skiper49-wrapper">
          <div ref={swiperRef} className="swiper Carousal_003" id="skiper49Swiper">
            <div className="swiper-wrapper">
              {[
                {
                  num: '01',
                  tag: 'STEP 01',
                  pillStyle: undefined,
                  title: 'Choose a Story',
                  desc: 'Browse through rich genres ranging from medieval fantasy to cyberpunk thrillers.',
                  sub: 'Story Library →',
                  icon: '📖',
                },
                {
                  num: '02',
                  tag: 'STEP 02',
                  pillStyle: { background: 'var(--color-sunburst)' },
                  title: 'Make Decisions',
                  desc: 'At key node scenes, pick your action. Every choice branches into new paths.',
                  sub: 'Dynamic Branching →',
                  icon: '⚡',
                },
                {
                  num: '03',
                  tag: 'STEP 03',
                  pillStyle: { background: 'var(--color-lavender)' },
                  title: 'Unlock Endings & XP',
                  desc: 'Reach distinct endings, earn XP points, and trace your traversal path on the final graph!',
                  sub: 'XP & Traversal →',
                  icon: '🏆',
                },
              ].map((step) => (
                <div key={step.num} className="swiper-slide">
                  <div className="step-coverflow-card">
                    <div className="step-card-badge-row">
                      <div className="step-number">{step.num}</div>
                      <span className="step-tag-pill" style={step.pillStyle}>
                        {step.tag}
                      </span>
                    </div>
                    <div>
                      <h3>{step.title}</h3>
                      <p>{step.desc}</p>
                    </div>
                    <div className="step-card-bottom">
                      <span className="step-subtag">{step.sub}</span>
                      <span className="step-icon-badge">{step.icon}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="swiper-pagination" />
            <button type="button" className="skiper49-nav-btn skiper49-prev" id="skiper49Prev" aria-label="Previous step">
              ‹
            </button>
            <button type="button" className="skiper49-nav-btn skiper49-next" id="skiper49Next" aria-label="Next step">
              ›
            </button>
          </div>
        </div>
      </section>

      {/* Reviews Section — 21st.dev Circular Testimonials */}
      <section className="reviews-section" id="reviews">
        <div className="section-title-wrap">
          <h2>READER REVIEWS</h2>
          <p>See what story explorers and RPG fans are saying.</p>
        </div>

        <div className="circular-testimonials-container" id="circularTestimonials">
          <div className="circular-testimonials-grid">
            <div ref={circStageRef} className="circular-image-stage" id="circularImgStage">
              {testimonials.map((t, idx) => {
                const total = testimonials.length
                const isActive = idx === reviewIdx
                const isLeft = (reviewIdx - 1 + total) % total === idx
                const isRight = (reviewIdx + 1) % total === idx

                let styleObj
                if (isActive) {
                  styleObj = {
                    zIndex: 3,
                    opacity: 1,
                    pointerEvents: 'auto',
                    transform: 'translateX(0px) translateY(0px) scale(1) rotateY(0deg)',
                    cursor: 'pointer',
                  }
                } else if (isLeft) {
                  styleObj = {
                    zIndex: 2,
                    opacity: 1,
                    pointerEvents: 'auto',
                    transform: `translateX(-${gap}px) translateY(-${maxStickUp}px) scale(0.85) rotateY(15deg)`,
                    cursor: 'pointer',
                  }
                } else if (isRight) {
                  styleObj = {
                    zIndex: 2,
                    opacity: 1,
                    pointerEvents: 'auto',
                    transform: `translateX(${gap}px) translateY(-${maxStickUp}px) scale(0.85) rotateY(-15deg)`,
                    cursor: 'pointer',
                  }
                } else {
                  styleObj = {
                    zIndex: 1,
                    opacity: 0,
                    pointerEvents: 'none',
                    transform: 'translateX(0px) translateY(0px) scale(0.7) rotateY(0deg)',
                  }
                }

                return (
                  <img
                    key={`${t.name}_${idx}`}
                    src={t.src}
                    alt={t.name}
                    className="circular-testi-img"
                    style={styleObj}
                    onClick={() => setReviewIdx(idx)}
                  />
                )
              })}
            </div>

            <div className="circular-content-card">
              <div className="circular-badge-row">
                <span className="circular-stars">★★★★★</span>
                <span className="circular-verified-pill">VERIFIED EXPLORER</span>
              </div>
              <div className="circular-quote-container">
                <p className="circular-quote">&ldquo;{testimonials[reviewIdx]?.quote}&rdquo;</p>
              </div>
              <div className="circular-author-box">
                <h3 className="circular-name">{testimonials[reviewIdx]?.name}</h3>
                <p className="circular-designation">{testimonials[reviewIdx]?.designation}</p>
              </div>
              <div className="circular-controls-row">
                <div className="circular-arrow-buttons">
                  <button
                    type="button"
                    className="circular-arrow-btn prev-btn"
                    onClick={() => setReviewIdx((prev) => (prev - 1 + testimonials.length) % testimonials.length)}
                    aria-label="Previous review"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    className="circular-arrow-btn next-btn"
                    onClick={() => setReviewIdx((prev) => (prev + 1) % testimonials.length)}
                    aria-label="Next review"
                  >
                    ›
                  </button>
                </div>
                <div className="circular-dots-strip">
                  {testimonials.map((t, idx) => (
                    <button
                      key={`${t.name}_dot_${idx}`}
                      type="button"
                      className={`circular-dot ${idx === reviewIdx ? 'active' : ''}`}
                      onClick={() => setReviewIdx(idx)}
                      aria-label={`Review ${idx + 1}`}
                    />
                  ))}
                </div>
              </div>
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

      {/* Secret 3x Backtick Admin Quick-Login Modal */}
      {adminModalOpen && (
        <div
          id="adminQuickLoginModal"
          onClick={() => setAdminModalOpen(false)}
          style={{
            display: 'flex',
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            background: 'rgba(0, 0, 0, 0.78)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'relative',
              background: '#ffffff',
              border: '3px solid #000000',
              borderRadius: '28px',
              padding: '44px 40px 36px 40px',
              maxWidth: '400px',
              width: '100%',
              boxShadow: '10px 10px 0px #000000',
              textAlign: 'center',
            }}
          >
            <button
              type="button"
              onClick={() => setAdminModalOpen(false)}
              title="Close (Esc)"
              style={{
                position: 'absolute',
                top: '14px',
                right: '16px',
                background: '#f1f5f9',
                border: '2px solid #000',
                borderRadius: '50%',
                width: '36px',
                height: '36px',
                fontSize: '15px',
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              ✕
            </button>
            <div style={{ fontSize: '44px', marginBottom: '12px' }}>🔐</div>
            <h2 style={{ fontFamily: "'Bowlby One', sans-serif", fontSize: '26px', color: '#000', margin: '0 0 6px' }}>
              ADMIN ACCESS
            </h2>
            <p style={{ fontSize: '13.5px', fontWeight: 600, color: '#64748b', margin: '0 0 24px' }}>
              Enter your admin password to continue.
            </p>
            <input
              ref={adminPwdInputRef}
              type="password"
              value={adminPwd}
              onChange={(e) => setAdminPwd(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleAdminQuickLogin()
                }
              }}
              placeholder="••••••••••••"
              autoComplete="off"
              spellCheck={false}
              style={{
                width: '100%',
                padding: '14px 18px',
                border: adminShake ? '2.5px solid #ef4444' : '2.5px solid #000',
                borderRadius: '14px',
                fontSize: '18px',
                letterSpacing: '4px',
                fontWeight: 700,
                textAlign: 'center',
                outline: 'none',
                boxShadow: adminShake ? '3px 3px 0px #ef4444' : '3px 3px 0px #000',
                background: '#f8fafc',
                boxSizing: 'border-box',
              }}
            />
            {adminErr && (
              <div
                style={{
                  marginTop: '10px',
                  padding: '10px 14px',
                  background: '#fef2f2',
                  border: '1.5px solid #fca5a5',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: 700,
                  color: '#ef4444',
                }}
              >
                {adminErr}
              </div>
            )}
            <button
              type="button"
              onClick={handleAdminQuickLogin}
              style={{
                width: '100%',
                marginTop: '20px',
                padding: '14px 24px',
                background: adminSuccess ? '#22c55e' : '#000',
                color: '#fff',
                border: adminSuccess ? '2.5px solid #22c55e' : '2.5px solid #000',
                borderRadius: '100px',
                fontFamily: 'var(--font-ui)',
                fontWeight: 800,
                fontSize: '14px',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                cursor: 'pointer',
                boxShadow: '4px 4px 0px #000',
              }}
            >
              {adminSuccess ? '✅ AUTHENTICATED!' : 'LOGIN AS ADMIN →'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default LandingPage
