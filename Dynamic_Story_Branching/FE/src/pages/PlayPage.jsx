import React, { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import axiosClient from '../api/axiosClient'
import { cachedGet, invalidateCache } from '../api/queryCache'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { cleanSpeechText, recordDailyStoryRead } from '../utils/storyHelpers'
import { runWithLottie } from '../utils/scriptLoader'
import ReviewsComments from '../components/ReviewsComments'

const RETREAT_COST = 20
const ENDING_XP_REWARD = 20
const STARTING_XP = 100

const PlayPage = () => {
  const { storyId } = useParams()
  const { user, updateUserState } = useAuth()
  const { showToast } = useToast()

  const [story, setStory] = useState(null)
  const [session, setSession] = useState(null)
  const [currentNode, setCurrentNode] = useState(null)
  const [traversalPath, setTraversalPath] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [showHintBanner, setShowHintBanner] = useState(true)
  const endingLottieRef = useRef(null)

  useEffect(() => {
    if (!currentNode?.isEnding) return undefined
    return runWithLottie((lottie) => {
      if (!endingLottieRef.current) return null
      const container = endingLottieRef.current
      container.innerHTML = ''
      const anim = lottie.loadAnimation({
        container,
        renderer: 'svg',
        loop: false,
        autoplay: true,
        path: '/lottie/Top Badge animation.json',
      })
      return () => anim.destroy()
    })
  }, [currentNode?.id, currentNode?.isEnding])

  // Web Speech API Narrator State
  const [audioEnabled, setAudioEnabled] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [speechRate, setSpeechRate] = useState(1.0)
  const [voices, setVoices] = useState([])
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('')
  const audioEnabledRef = useRef(false)

  useEffect(() => {
    audioEnabledRef.current = audioEnabled
  }, [audioEnabled])

  // Load browser speech voices & cancel speech on unmount
  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices().filter((v) => v.lang && v.lang.startsWith('en'))
      setVoices(available)
    }
    loadVoices()
    window.speechSynthesis.onvoiceschanged = loadVoices

    return () => {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // Ignore cleanup errors
      }
    }
  }, [])

  const stopAudio = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // Ignore
      }
    }
    setIsSpeaking(false)
  }

  const narrateNode = (node, path, storyObj, force = false) => {
    if (!audioEnabledRef.current && !force) return
    if (typeof window === 'undefined' || !window.speechSynthesis || !node) return

    window.speechSynthesis.cancel()

    const isFirstScene = !path || path.length <= 1
    let prevLoc = ''
    if (path && path.length >= 2) {
      const prevStep = path[path.length - 2]
      if (prevStep?.location) {
        prevLoc = cleanSpeechText(prevStep.location).toLowerCase()
      } else if (prevStep?.nodeId && Array.isArray(storyObj?.nodes)) {
        const prevNode = storyObj.nodes.find((n) => String(n.id) === String(prevStep.nodeId))
        if (prevNode?.location) prevLoc = cleanSpeechText(prevNode.location).toLowerCase()
      }
    }

    const currLocClean = cleanSpeechText(node.location || '')
    const currLocNorm = currLocClean.toLowerCase()
    const shouldSpeakLocation = Boolean(currLocClean && (isFirstScene || !prevLoc || currLocNorm !== prevLoc))

    const parts = []
    if (node.title) {
      const t = cleanSpeechText(node.title)
      if (t) parts.push(t)
    }
    if (node.isEnding) {
      parts.push(cleanSpeechText(`${(node.endingType || 'good').toUpperCase()} Ending achieved`))
    } else if (shouldSpeakLocation) {
      parts.push(`Location: ${currLocClean}`)
    }
    if (node.text) {
      const desc = cleanSpeechText(node.text)
      if (desc) parts.push(desc)
    }

    const textToNarrate = parts.filter(Boolean).join('. ').trim()
    if (!textToNarrate) return

    const utterance = new SpeechSynthesisUtterance(textToNarrate)
    utterance.rate = speechRate || 1.0
    utterance.pitch = 1.0

    if (voices.length > 0) {
      const chosen =
        voices.find((v) => v.voiceURI === selectedVoiceURI) ||
        voices.find((v) => v.name.includes('Google') || v.name.includes('Natural')) ||
        voices[0]
      if (chosen) utterance.voice = chosen
    }

    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend = () => setIsSpeaking(false)
    utterance.onerror = () => setIsSpeaking(false)

    window.speechSynthesis.speak(utterance)
  }

  const persistSession = async (updatedSession) => {
    if (!updatedSession?.id) return
    try {
      await axiosClient.patch(`/StorySessions/${updatedSession.id}`, updatedSession)
    } catch {
      // Non-blocking session save
    }
  }

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()

    const initPlayer = async () => {
      try {
        setLoading(true)
        setError('')

        const uid = user?.id || user?.name || 'guest'

        // Fetch story details AND reading sessions in parallel instead of sequentially
        const [storyResult, sessResult] = await Promise.allSettled([
          cachedGet(`/Stories/${encodeURIComponent(storyId)}`, { ttlMs: 30000, signal: controller.signal }),
          axiosClient.get(
            `/StorySessions?userId=${encodeURIComponent(uid)}&storyId=${encodeURIComponent(storyId)}`,
            { signal: controller.signal }
          ),
        ])

        if (storyResult.status !== 'fulfilled') {
          throw storyResult.reason || new Error('Could not load story.')
        }

        const loadedStory = { ...storyResult.value }
        if (!Array.isArray(loadedStory.nodes)) {
          loadedStory.nodes = loadedStory.nodes ? Object.values(loadedStory.nodes) : []
        }

        if (loadedStory.nodes.length === 0) {
          if (!cancelled) setError('This story has no scenes yet.')
          return
        }

        // Record unique story view in background without blocking scene render
        axiosClient
          .post(`/Stories/${encodeURIComponent(storyId)}/view`, { userId: uid })
          .then((res) => {
            if (res.data?.isNewView) {
              invalidateCache('/Stories')
            }
          })
          .catch(() => {})

        const startNode =
          loadedStory.nodes.find((n) => n.id === loadedStory.startNodeId) || loadedStory.nodes[0]

        const historicalVisited = new Set()
        const unlockedForStory = user?.unlockedEndings?.[storyId] || []
        if (Array.isArray(unlockedForStory)) {
          unlockedForStory.forEach((id) => historicalVisited.add(id))
        }

        let activeSession = null
        let activeNode = startNode
        let activePath = [
          {
            nodeId: startNode.id,
            title: startNode.title || 'Scene',
            location: startNode.location || '',
            choiceText: null,
          },
        ]

        const sessions =
          sessResult.status === 'fulfilled' && Array.isArray(sessResult.value?.data)
            ? sessResult.value.data
            : []

        sessions.forEach((s) => {
          if (Array.isArray(s.visitedNodeIds)) {
            s.visitedNodeIds.forEach((id) => historicalVisited.add(id))
          }
        })

        if (sessions.length > 0) {
          const latest = sessions[sessions.length - 1]
          if (latest.ended) {
            historicalVisited.add(startNode.id)
            activeSession = {
              ...latest,
              ended: false,
              endingType: null,
              currentNodeId: startNode.id,
              traversalPath: activePath,
              visitedNodeIds: Array.from(historicalVisited),
            }
            persistSession(activeSession)
          } else {
            const foundNode = loadedStory.nodes.find((n) => n.id === latest.currentNodeId)
            if (foundNode) {
              activeNode = foundNode
              activePath =
                Array.isArray(latest.traversalPath) && latest.traversalPath.length > 0
                  ? latest.traversalPath
                  : activePath
              activeSession = {
                ...latest,
                visitedNodeIds: Array.from(historicalVisited),
              }
            }
          }
        }

        if (!activeSession) {
          historicalVisited.add(startNode.id)
          const newSessPayload = {
            id: crypto.randomUUID ? crypto.randomUUID() : `sess_${Date.now()}`,
            userId: String(uid),
            storyId: String(storyId),
            currentNodeId: startNode.id,
            traversalPath: activePath,
            visitedNodeIds: Array.from(historicalVisited),
            freeRetreatUsed: Boolean(user?.usedFreeRetreatStories?.includes(storyId)),
            xp: user?.xp ?? STARTING_XP,
            ended: Boolean(startNode.isEnding),
            endingType: startNode.isEnding ? startNode.endingType : null,
          }
          activeSession = newSessPayload
          axiosClient.post('/StorySessions', newSessPayload).catch(() => {})
        }

        if (!cancelled) {
          setStory(loadedStory)
          setSession(activeSession)
          setCurrentNode(activeNode)
          setTraversalPath(activePath)
        }
      } catch (err) {
        if (cancelled || err?.name === 'CanceledError') return
        setError(err.response?.data?.error || err.message || 'Could not load story.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    initPlayer()
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [storyId])

  const handleSelectChoice = async (choice) => {
    if (isTransitioning || !story || !currentNode) return
    const nextNode = story.nodes.find((n) => n.id === choice.targetNodeId)
    if (!nextNode) {
      showToast('SCENE MISSING', `Destination scene "${choice.targetNodeId}" not found.`, '⚠️')
      return
    }

    setIsTransitioning(true)
    stopAudio()

    const newPath = [
      ...traversalPath,
      {
        nodeId: nextNode.id,
        title: nextNode.title || 'Scene',
        location: nextNode.location || '',
        choiceText: choice.text,
      },
    ]

    const visitedSet = new Set(session?.visitedNodeIds || [])
    visitedSet.add(nextNode.id)

    let updatedXp = user?.xp ?? session?.xp ?? STARTING_XP
    const updatedUser = { ...user }

    // Ending reward check
    if (nextNode.isEnding && user) {
      const unlockedMap = { ...(user.unlockedEndings || {}) }
      const storyEndings = Array.isArray(unlockedMap[storyId]) ? [...unlockedMap[storyId]] : []
      if (!storyEndings.includes(nextNode.id)) {
        storyEndings.push(nextNode.id)
        unlockedMap[storyId] = storyEndings
        updatedXp += ENDING_XP_REWARD
        updatedUser.xp = updatedXp
        updatedUser.unlockedEndings = unlockedMap

        const completed = Array.isArray(user.completedStories) ? [...user.completedStories] : []
        if (!completed.includes(storyId)) {
          completed.push(storyId)
          updatedUser.completedStories = completed
        }

        updateUserState(updatedUser)
        showToast('ENDING UNLOCKED! 🏆', `You discovered "${nextNode.title}"! +${ENDING_XP_REWARD} XP earned!`, '🎉')

        if (user.id) {
          axiosClient
            .patch(`/Users/${user.id}`, {
              xp: updatedXp,
              unlockedEndings: unlockedMap,
              completedStories: updatedUser.completedStories,
            })
            .catch(() => {})
        }
      }
    }

    const updatedSession = {
      ...session,
      currentNodeId: nextNode.id,
      traversalPath: newPath,
      visitedNodeIds: Array.from(visitedSet),
      xp: updatedXp,
      ended: Boolean(nextNode.isEnding),
      endingType: nextNode.isEnding ? nextNode.endingType : null,
    }

    recordDailyStoryRead(user?.id, storyId)
    setCurrentNode(nextNode)
    setTraversalPath(newPath)
    setSession(updatedSession)

    if (audioEnabledRef.current) {
      narrateNode(nextNode, newPath, story, true)
    }

    setIsTransitioning(false)
    persistSession(updatedSession)
  }

  const handleRetreat = async () => {
    if (isTransitioning || traversalPath.length <= 1 || !story) {
      showToast('AT BEGINNING', 'You are already at the starting scene.', 'ℹ️')
      return
    }

    stopAudio()
    setIsTransitioning(true)

    let activeXp = user?.xp ?? session?.xp ?? STARTING_XP
    const usedFreeList = Array.isArray(user?.usedFreeRetreatStories) ? [...user.usedFreeRetreatStories] : []
    const freeAlreadyUsed = usedFreeList.includes(storyId) || Boolean(session?.freeRetreatUsed)

    let nextFreeList = usedFreeList
    if (!freeAlreadyUsed) {
      nextFreeList = [...usedFreeList, storyId]
      showToast('FREE RETREAT USED!', 'You rewound 1 scene back using your free retreat token! ⏪', '⚡')
    } else {
      if (activeXp < RETREAT_COST) {
        showToast('INSUFFICIENT XP', 'Not enough XP! Read other stories to earn XP.', '⚠️')
        setIsTransitioning(false)
        return
      }
      activeXp -= RETREAT_COST
      showToast('TIME-WARP RETREAT!', `Rewound 1 scene back! -${RETREAT_COST} XP used. ⭐`, '⏪')
    }

    if (user) {
      const updatedUser = { ...user, xp: activeXp, usedFreeRetreatStories: nextFreeList }
      updateUserState(updatedUser)
      if (user.id) {
        axiosClient
          .patch(`/Users/${user.id}`, {
            xp: activeXp,
            usedFreeRetreatStories: nextFreeList,
          })
          .catch(() => {})
      }
    }

    const newPath = traversalPath.slice(0, -1)
    const prevStep = newPath[newPath.length - 1]
    const prevNode = story.nodes.find((n) => n.id === prevStep.nodeId) || story.nodes[0]

    const updatedSession = {
      ...session,
      ended: false,
      endingType: null,
      freeRetreatUsed: true,
      xp: activeXp,
      currentNodeId: prevNode.id,
      traversalPath: newPath,
    }

    setCurrentNode(prevNode)
    setTraversalPath(newPath)
    setSession(updatedSession)

    if (audioEnabledRef.current) {
      narrateNode(prevNode, newPath, story, true)
    }

    await persistSession(updatedSession)
    setIsTransitioning(false)
  }

  const handleRestart = async () => {
    if (!story) return
    stopAudio()
    const startNode = story.nodes.find((n) => n.id === story.startNodeId) || story.nodes[0]
    const newPath = [
      {
        nodeId: startNode.id,
        title: startNode.title || 'Scene',
        location: startNode.location || '',
        choiceText: null,
      },
    ]
    const visitedSet = new Set(session?.visitedNodeIds || [])
    visitedSet.add(startNode.id)

    const updatedSession = {
      ...session,
      currentNodeId: startNode.id,
      traversalPath: newPath,
      visitedNodeIds: Array.from(visitedSet),
      ended: Boolean(startNode.isEnding),
      endingType: startNode.isEnding ? startNode.endingType : null,
    }

    setCurrentNode(startNode)
    setTraversalPath(newPath)
    setSession(updatedSession)
    await persistSession(updatedSession)
  }

  const toggleAudio = () => {
    if (audioEnabled) {
      setAudioEnabled(false)
      stopAudio()
    } else {
      setAudioEnabled(true)
      narrateNode(currentNode, traversalPath, story, true)
    }
  }

  if (loading) {
    return (
      <main className="reader-container" style={{ maxWidth: '720px', margin: '48px auto', padding: '0 20px' }}>
        <div
          className="story-card"
          style={{
            background: '#ffffff',
            border: '3px solid #000000',
            borderRadius: '24px',
            padding: '44px 32px',
            boxShadow: '8px 8px 0px #000000',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '36px', marginBottom: '12px' }}>📖</div>
          <div
            style={{
              fontFamily: 'var(--font-display, sans-serif)',
              fontSize: '24px',
              textTransform: 'uppercase',
              marginBottom: '8px',
              color: '#000000',
            }}
          >
            ⏳ Loading Story World...
          </div>
          <p style={{ fontWeight: 700, fontSize: '14px', color: '#475569', margin: 0 }}>
            Preparing scenes, branching paths, and saved progress.
          </p>
        </div>
      </main>
    )
  }

  if (error || !story || !currentNode) {
    return (
      <main className="reader-container" style={{ maxWidth: '620px', margin: '48px auto', padding: '0 20px' }}>
        <div
          className="story-card"
          style={{
            background: '#ffffff',
            border: '3px solid #000000',
            borderRadius: '24px',
            padding: '44px 32px',
            boxShadow: '8px 8px 0px #000000',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>⚠️</div>
          <h1
            style={{
              fontFamily: 'var(--font-display, sans-serif)',
              fontSize: '26px',
              textTransform: 'uppercase',
              marginBottom: '10px',
              color: '#000000',
            }}
          >
            Story Could Not Load
          </h1>
          <p style={{ fontWeight: 700, fontSize: '15px', color: '#475569', marginBottom: '24px' }}>
            {error || 'Story not found.'}
          </p>
          <Link to="/stories" className="primary-btn" style={{ display: 'inline-flex', width: 'auto', textDecoration: 'none' }}>
            ← Back to Story Library
          </Link>
        </div>
      </main>
    )
  }

  const visitedIds = session?.visitedNodeIds || []
  const freeRetreatAvailable =
    !(user?.usedFreeRetreatStories || []).includes(storyId) && !session?.freeRetreatUsed
  const activeXp = user?.xp ?? session?.xp ?? STARTING_XP
  const decisions = Math.max(traversalPath.length - 1, 0)
  const pathLength = traversalPath.length
  const charsText = currentNode.characters
    ? `👥 PRESENT: ${(Array.isArray(currentNode.characters) ? currentNode.characters.join(', ') : currentNode.characters).toUpperCase()}`
    : ''

  if (currentNode.isEnding) {
    const endType = (currentNode.endingType || 'good').toLowerCase()
    const endingBg =
      endType === 'good'
        ? '#55db9c'
        : endType === 'mixed' || endType === 'neutral'
          ? '#ffd731'
          : endType === 'tragic'
            ? '#fb923c'
            : '#ff5c5c'
    const endingEmoji =
      endType === 'good' ? '🏆' : endType === 'mixed' || endType === 'neutral' ? '⚖️' : endType === 'tragic' ? '😢' : '💀'

    return (
      <main className="reader-container">
        <div id="choicesContainer">
          <div
            className="story-card ending-card"
            style={{
              border: '3.5px solid #000',
              borderRadius: '24px',
              padding: '36px 32px',
              boxShadow: '8px 8px 0px #000',
              background: '#ffffff',
              width: '100%',
              boxSizing: 'border-box',
            }}
          >
            <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div ref={endingLottieRef} style={{ width: '120px', height: '120px', margin: '0 auto 8px' }} />

              <div
                style={{
                  background: endingBg,
                  border: '3px solid #000',
                  borderRadius: '100px',
                  padding: '10px 28px',
                  fontWeight: 900,
                  fontSize: '20px',
                  marginBottom: '20px',
                  boxShadow: '4px 4px 0px #000',
                  letterSpacing: '0.03em',
                }}
              >
                {endingEmoji} {endType.toUpperCase()} ENDING
              </div>

              <h1
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(24px, 4vw, 38px)',
                  textTransform: 'uppercase',
                  marginBottom: '16px',
                  wordBreak: 'break-word',
                  lineHeight: 1.1,
                }}
              >
                {story.title}
              </h1>

              <div
                style={{
                  background: 'var(--color-sky-wash, #dceeff)',
                  border: '2px solid #000',
                  borderRadius: '16px',
                  padding: '22px 24px',
                  marginBottom: '20px',
                  boxShadow: '4px 4px 0px #000',
                  textAlign: 'left',
                  width: '100%',
                  boxSizing: 'border-box',
                }}
              >
                <p style={{ fontSize: '16px', lineHeight: 1.7, fontWeight: 600, color: '#000', margin: 0, whiteSpace: 'pre-line' }}>
                  {currentNode.text}
                </p>
              </div>

              {currentNode.endingTeaser && (
                <p style={{ fontSize: '14px', fontWeight: 700, color: '#065f46', marginBottom: '16px' }}>
                  {currentNode.endingTeaser}
                </p>
              )}

              {/* Community Reviews & Comments Hub — ONLY at Ending Screen (reader.js line 1459) */}
              <div id="endingCommunityHubContainer" style={{ width: '100%', maxWidth: '680px', margin: '16px 0 24px', textAlign: 'left' }}>
                <ReviewsComments storyId={story.id} />
              </div>

              {/* Final Traversal Path & Decisions Showcase (reader.js lines 1415-1436) */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '2.5px solid #000',
                  borderRadius: '20px',
                  padding: '22px 24px',
                  margin: '16px 0 24px',
                  boxShadow: '4px 4px 0px #000',
                  textAlign: 'left',
                  width: '100%',
                  boxSizing: 'border-box',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: '13px', color: '#000', letterSpacing: '1px', textTransform: 'uppercase' }}>
                    🗺️ YOUR FINAL TRAVERSAL PATH &amp; DECISIONS
                  </span>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ background: '#ffde59', border: '2px solid #000', borderRadius: '100px', padding: '3px 12px', fontWeight: 900, fontSize: '11.5px', color: '#000', boxShadow: '2px 2px 0px #000' }}>
                      DECISIONS MADE: {decisions}
                    </span>
                    <span style={{ background: '#34d399', border: '2px solid #000', borderRadius: '100px', padding: '3px 12px', fontWeight: 900, fontSize: '11.5px', color: '#000', boxShadow: '2px 2px 0px #000' }}>
                      SCENES VISITED: {pathLength}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {traversalPath.map((item, i) => (
                    <div
                      key={`${item.nodeId}_end_${i}`}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '12px',
                        background: '#ffffff',
                        border: '1.5px solid #000',
                        borderRadius: '14px',
                        padding: '12px 16px',
                        boxShadow: '2px 2px 0px #000',
                      }}
                    >
                      <span style={{ background: '#000', color: '#fff', borderRadius: '100px', padding: '3px 9px', fontSize: '11px', fontWeight: 900, lineHeight: 1.3 }}>
                        {i + 1}
                      </span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 800, fontSize: '14px', color: '#0f172a' }}>{item.title}</div>
                        {item.choiceText ? (
                          <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#64748b', marginTop: '4px' }}>
                            👉 Chosen Path: <span style={{ color: '#6c4cf1', fontWeight: 800 }}>&ldquo;{item.choiceText}&rdquo;</span>
                          </div>
                        ) : (
                          <div style={{ fontSize: '12px', fontWeight: 800, color: '#166534', marginTop: '4px' }}>
                            🏁 Final Ending Reached
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap', width: '100%', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="primary-btn shimmer-btn-21st"
                  style={{ width: 'auto', padding: '14px 32px', fontSize: '14px', background: '#ffde59', color: '#000', border: '2.5px solid #000', borderRadius: '100px', boxShadow: '4px 4px 0px #000', fontWeight: 900, cursor: 'pointer', letterSpacing: '0.5px' }}
                >
                  🔄 RESTART STORY
                </button>
                <Link
                  to="/stories"
                  className="secondary-btn"
                  style={{ width: 'auto', padding: '14px 32px', fontSize: '14px', background: '#ffffff', color: '#000', border: '2.5px solid #000', borderRadius: '100px', boxShadow: '4px 4px 0px #000', fontWeight: 900, textDecoration: 'none', letterSpacing: '0.5px' }}
                >
                  📚 BACK TO LIBRARY
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="reader-container">
      {/* Top Stat Badges & Breadcrumb Path (reader.js lines 1359-1370) */}
      <div id="storyHeader">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
          <span className="stat-pill-yellow">DECISIONS MADE: {decisions}</span>
          <span className="stat-pill-green">SCENE: {pathLength}</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', marginBottom: '16px' }}>
          {traversalPath.map((item, i) => (
            <React.Fragment key={`${item.nodeId}_${i}`}>
              <span style={{ background: '#fff', border: '2px solid #000', borderRadius: '100px', padding: '3px 12px', fontSize: '12px', fontWeight: 800, boxShadow: '2px 2px 0 #000' }}>
                {i + 1}. {item.title}
              </span>
              {i < traversalPath.length - 1 && <span style={{ fontWeight: 900 }}>→</span>}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Audio Narrator Widget (reader.css) */}
      <div className={`audio-narrator-widget ${audioEnabled ? 'active' : ''}`}>
        <div className="narrator-status-group">
          <div className={`soundwave-container ${isSpeaking ? 'speaking' : ''}`}>
            <div className="soundwave-bar" />
            <div className="soundwave-bar" />
            <div className="soundwave-bar" />
            <div className="soundwave-bar" />
          </div>
          <span className="narrator-title">
            {audioEnabled
              ? isSpeaking
                ? '🔊 Narrating Scene...'
                : '🔊 Audio Narrator Ready'
              : '🎧 Listen to Story (Audio Mode)'}
          </span>
        </div>

        <div className="narrator-btn-group">
          <button
            type="button"
            onClick={toggleAudio}
            className={`narrator-toggle-btn ${audioEnabled ? 'on' : 'off'}`}
          >
            {audioEnabled ? '⏹ Stop Audio' : '▶ Listen'}
          </button>

          <select
            value={speechRate}
            onChange={(e) => setSpeechRate(Number(e.target.value))}
            className="narrator-select"
            aria-label="Narration speed"
          >
            <option value={0.85}>0.85x Slow</option>
            <option value={1}>1.0x Normal</option>
            <option value={1.25}>1.25x Fast</option>
          </select>

          {voices.length > 0 && (
            <select
              value={selectedVoiceURI}
              onChange={(e) => setSelectedVoiceURI(e.target.value)}
              className="narrator-select"
              aria-label="Narrator voice"
            >
              <option value="">Default Voice</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name.slice(0, 24)}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* First Scene Immersion Hint Banner */}
      {traversalPath.length === 1 && showHintBanner && (
        <div
          id="immersionHintBanner"
          style={{
            background: '#000',
            color: '#ffde59',
            border: '2.5px solid #000',
            borderRadius: '14px',
            padding: '12px 20px',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            fontWeight: 800,
            fontSize: '13px',
            letterSpacing: '0.3px',
            boxShadow: '4px 4px 0px #ffde59',
          }}
        >
          <span style={{ fontSize: '20px', flexShrink: 0 }}>⚠️</span>
          <span>Every path leads somewhere different. There&apos;s no wrong answer — just your story. 📖</span>
          <button
            type="button"
            onClick={() => setShowHintBanner(false)}
            style={{
              marginLeft: 'auto',
              background: 'transparent',
              border: 'none',
              color: '#ffde59',
              fontSize: '18px',
              cursor: 'pointer',
              fontWeight: 900,
              lineHeight: 1,
              flexShrink: 0,
            }}
            title="Dismiss"
          >
            ✕
          </button>
        </div>
      )}

      {/* Scene Card */}
      <div id="sceneContainer">
        <div
          className="story-card"
          style={{
            border: '3px solid #000',
            borderRadius: '24px',
            padding: '32px',
            boxShadow: '6px 6px 0px #000',
            background: '#fff',
          }}
        >
          <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
            <span className="stat-pill-yellow">📍 {(currentNode.location || 'UNKNOWN').toUpperCase()}</span>
            {charsText && <span className="stat-pill-yellow">{charsText}</span>}
          </div>

          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '32px',
              marginBottom: '18px',
              textTransform: 'uppercase',
              color: '#000',
            }}
          >
            {currentNode.title || 'Scene'}
          </h1>

          <div
            style={{
              background: 'var(--color-sky)',
              border: '2px solid #000',
              borderRadius: '16px',
              padding: '20px',
              marginBottom: '24px',
              boxShadow: '3px 3px 0px #000',
            }}
          >
            <p
              style={{
                fontSize: '16px',
                lineHeight: 1.6,
                fontWeight: 600,
                color: '#000',
                margin: 0,
                whiteSpace: 'pre-line',
              }}
            >
              {currentNode.text}
            </p>
          </div>

          <h3
            style={{
              fontWeight: 800,
              fontSize: '14px',
              textTransform: 'uppercase',
              marginBottom: '16px',
              color: '#000',
            }}
          >
            WHAT DO YOU DO?
          </h3>

          <div id="readerChoices">
            {(currentNode.choices || []).length > 0 ? (
              (currentNode.choices || []).map((choice) => {
                const alreadyVisited = visitedIds.includes(choice.targetNodeId)
                return (
                  <button
                    key={choice.id || choice.targetNodeId}
                    type="button"
                    disabled={isTransitioning}
                    onClick={() => handleSelectChoice(choice)}
                    className="primary-btn choice-btn-slush"
                    style={
                      alreadyVisited
                        ? {
                            background: '#f0f0f0',
                            color: '#555',
                            borderColor: '#999',
                            boxShadow: '2px 2px 0 #999',
                            opacity: 0.85,
                          }
                        : undefined
                    }
                  >
                    <span>
                      {choice.text}
                      {alreadyVisited && (
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 900,
                            background: '#000',
                            color: '#fff',
                            padding: '2px 8px',
                            borderRadius: '100px',
                            marginLeft: '8px',
                            letterSpacing: '0.05em',
                          }}
                        >
                          VISITED
                        </span>
                      )}
                    </span>
                    <span style={{ fontSize: '18px', fontWeight: 900 }}>→</span>
                  </button>
                )
              })
            ) : (
              <p style={{ fontStyle: 'italic', color: '#666', fontWeight: 700, textAlign: 'center', margin: '16px 0' }}>
                No choice options available for this scene yet.
              </p>
            )}

            {traversalPath.length > 1 && (
              <div
                style={{
                  marginTop: '24px',
                  textAlign: 'center',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <button
                  type="button"
                  className="primary-btn"
                  onClick={handleRetreat}
                  disabled={isTransitioning}
                  style={{ width: 'auto', background: 'var(--color-yellow)', padding: '10px 24px' }}
                >
                  ← RETREAT ({freeRetreatAvailable ? 'FREE' : `-${RETREAT_COST} XP`})
                </button>
                <span style={{ fontWeight: 800, fontSize: '13px' }}>⭐ XP: {activeXp}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}

export default PlayPage
