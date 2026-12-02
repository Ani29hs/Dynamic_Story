import React, { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import axiosClient from '../api/axiosClient'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { cleanSpeechText, recordDailyStoryRead } from '../utils/storyHelpers'
import '../styles/legacy/reader.css'
import '../styles/legacy/components21st.css'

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

    const initPlayer = async () => {
      try {
        setLoading(true)
        setError('')

        const res = await axiosClient.get(`/Stories/${encodeURIComponent(storyId)}`)
        const loadedStory = res.data
        if (!Array.isArray(loadedStory.nodes)) {
          loadedStory.nodes = loadedStory.nodes ? Object.values(loadedStory.nodes) : []
        }

        if (loadedStory.nodes.length === 0) {
          if (!cancelled) setError('This story has no scenes yet.')
          return
        }

        const startNode =
          loadedStory.nodes.find((n) => n.id === loadedStory.startNodeId) || loadedStory.nodes[0]

        const uid = user?.id || user?.name || 'guest'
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

        try {
          const sessRes = await axiosClient.get(
            `/StorySessions?userId=${encodeURIComponent(uid)}&storyId=${encodeURIComponent(storyId)}`
          )
          const sessions = Array.isArray(sessRes.data) ? sessRes.data : []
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
              await persistSession(activeSession)
            } else {
              const foundNode = loadedStory.nodes.find((n) => n.id === latest.currentNodeId)
              if (foundNode) {
                activeNode = foundNode
                activePath = Array.isArray(latest.traversalPath) && latest.traversalPath.length > 0
                  ? latest.traversalPath
                  : activePath
                activeSession = {
                  ...latest,
                  visitedNodeIds: Array.from(historicalVisited),
                }
              }
            }
          }
        } catch {
          // Fall through to creating new session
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
          try {
            const created = await axiosClient.post('/StorySessions', newSessPayload)
            activeSession = created.data || newSessPayload
          } catch {
            activeSession = newSessPayload
          }
        }

        if (!cancelled) {
          setStory(loadedStory)
          setSession(activeSession)
          setCurrentNode(activeNode)
          setTraversalPath(activePath)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.error || err.message || 'Could not load story.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    initPlayer()
    return () => {
      cancelled = true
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

    await persistSession(updatedSession)
    setIsTransitioning(false)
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
      <main className="max-w-3xl mx-auto px-6 py-16 text-center">
        <div className="bg-white border-4 border-black rounded-3xl p-10 shadow-[8px_8px_0px_#000] font-black text-lg">
          ⏳ Loading story world...
        </div>
      </main>
    )
  }

  if (error || !story || !currentNode) {
    return (
      <main className="max-w-xl mx-auto px-6 py-16 text-center">
        <div className="bg-white border-4 border-black rounded-3xl p-10 shadow-[8px_8px_0px_#000]">
          <div className="text-4xl mb-3">⚠️</div>
          <h1 className="text-2xl font-black mb-2">Story Could Not Load</h1>
          <p className="font-semibold text-slate-600 mb-6">{error || 'Story not found.'}</p>
          <Link
            to="/stories"
            className="inline-block px-6 py-3 bg-yellow-300 border-2 border-black rounded-xl font-black shadow-[4px_4px_0px_#000]"
          >
            ← Back to Story Library
          </Link>
        </div>
      </main>
    )
  }

  const visitedIds = session?.visitedNodeIds || []
  const freeRetreatAvailable =
    !(user?.usedFreeRetreatStories || []).includes(storyId) && !session?.freeRetreatUsed

  return (
    <div className="min-h-screen bg-amber-50 pb-16">
      <main className="max-w-4xl mx-auto px-4 md:px-6 pt-8">
        {/* Top Story HUD */}
        <div className="bg-white border-3 border-black rounded-2xl p-4 mb-6 shadow-[4px_4px_0px_#000] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/stories"
              className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 border-2 border-black rounded-full text-xs font-black"
            >
              ← Library
            </Link>
            <div>
              <h1 className="font-black text-base md:text-lg leading-tight">{story.title}</h1>
              <span className="text-xs font-bold text-slate-500">by {story.author || 'Anonymous'}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-yellow-300 border-2 border-black rounded-full px-3 py-1 text-xs font-black">
              ⭐ {user?.xp ?? session?.xp ?? STARTING_XP} XP
            </span>
            <button
              type="button"
              onClick={handleRetreat}
              disabled={traversalPath.length <= 1 || isTransitioning}
              className="px-3.5 py-1.5 bg-sky-200 hover:bg-sky-300 disabled:opacity-40 border-2 border-black rounded-full text-xs font-black cursor-pointer"
            >
              ⏪ Retreat ({freeRetreatAvailable ? 'FREE' : `${RETREAT_COST} XP`})
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="px-3.5 py-1.5 bg-white hover:bg-slate-100 border-2 border-black rounded-full text-xs font-black cursor-pointer"
            >
              ↻ Restart
            </button>
          </div>
        </div>

        {/* Audio Narrator Controls */}
        <div className="bg-slate-900 text-white border-3 border-black rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-3 shadow-[4px_4px_0px_#000]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleAudio}
              className={`px-4 py-2 rounded-xl border-2 border-black font-black text-xs cursor-pointer transition ${
                audioEnabled ? 'bg-emerald-400 text-black' : 'bg-yellow-300 text-black'
              }`}
            >
              {audioEnabled ? (isSpeaking ? '🔊 Narrating... (Stop)' : '🔊 Narrator ON') : '🔈 Listen to Scene'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={speechRate}
              onChange={(e) => setSpeechRate(Number(e.target.value))}
              className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-1.5 font-bold"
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
                className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-1.5 font-bold max-w-[180px]"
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

        {/* Scene Card */}
        <div className="bg-white border-4 border-black rounded-3xl p-6 md:p-10 shadow-[8px_8px_0px_#000] mb-6">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="bg-indigo-200 border-2 border-black rounded-full px-3 py-1 text-xs font-black">
              📍 {currentNode.location || 'Unknown Location'}
            </span>
            {currentNode.isEnding && (
              <span className="bg-emerald-300 border-2 border-black rounded-full px-3 py-1 text-xs font-black uppercase">
                🏆 {currentNode.endingType || 'Story Ending'}
              </span>
            )}
          </div>

          <h2 className="text-2xl md:text-3xl font-black text-black mb-4">
            {currentNode.title || 'Scene'}
          </h2>

          <p className="text-base md:text-lg font-medium text-slate-800 leading-relaxed whitespace-pre-line mb-8">
            {currentNode.text}
          </p>

          {!currentNode.isEnding ? (
            <div className="space-y-3">
              <div className="text-xs font-black uppercase text-slate-500 mb-2">Choose Your Path:</div>
              {(currentNode.choices || []).map((choice) => {
                const alreadyVisited = visitedIds.includes(choice.targetNodeId)
                return (
                  <button
                    key={choice.id || choice.targetNodeId}
                    type="button"
                    disabled={isTransitioning}
                    onClick={() => handleSelectChoice(choice)}
                    className="w-full text-left p-4 bg-amber-100 hover:bg-yellow-300 border-3 border-black rounded-2xl font-black text-sm md:text-base shadow-[4px_4px_0px_#000] transition flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <span>➜ {choice.text}</span>
                    {alreadyVisited && (
                      <span className="shrink-0 bg-emerald-200 border-2 border-black rounded-full px-2.5 py-0.5 text-[10px] font-black">
                        ✓ VISITED
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="p-6 bg-emerald-100 border-3 border-black rounded-2xl">
              <h3 className="text-xl font-black mb-1">
                You Reached an Ending! ({currentNode.endingType || 'Complete'})
              </h3>
              {currentNode.endingTeaser && (
                <p className="text-sm font-bold text-emerald-900 mb-4">{currentNode.endingTeaser}</p>
              )}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="px-5 py-2.5 bg-yellow-300 hover:bg-yellow-400 border-2 border-black rounded-xl font-black text-sm cursor-pointer"
                >
                  ↻ Play Again for Other Endings
                </button>
                <button
                  type="button"
                  onClick={handleRetreat}
                  className="px-5 py-2.5 bg-white hover:bg-slate-100 border-2 border-black rounded-xl font-black text-sm cursor-pointer"
                >
                  ⏪ Time-Warp Back 1 Step
                </button>
                <Link
                  to="/stories"
                  className="px-5 py-2.5 bg-black text-white border-2 border-black rounded-xl font-black text-sm"
                >
                  📚 Back to Library
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Traversal History */}
        <div className="bg-white border-3 border-black rounded-2xl p-5 shadow-[4px_4px_0px_#000]">
          <div className="text-xs font-black uppercase text-slate-600 mb-3">
            🧭 Your Journey Path ({traversalPath.length} {traversalPath.length === 1 ? 'Step' : 'Steps'})
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {traversalPath.map((step, idx) => (
              <React.Fragment key={`${step.nodeId}_${idx}`}>
                <span className="px-3 py-1 bg-slate-100 border-2 border-black rounded-full text-xs font-bold">
                  {idx + 1}. {step.title}
                </span>
                {idx < traversalPath.length - 1 && <span className="font-black text-slate-400">→</span>}
              </React.Fragment>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}

export default PlayPage
