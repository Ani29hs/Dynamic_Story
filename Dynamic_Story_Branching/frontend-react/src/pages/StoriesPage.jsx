import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axiosClient from '../api/axiosClient'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { calculateRatingStats } from '../utils/storyHelpers'
import ReviewsComments from '../components/ReviewsComments'
import '../styles/legacy/reader.css'
import '../styles/legacy/components21st.css'

const GENRE_OPTIONS = ['All', 'Fantasy', 'Sci-Fi', 'Mystery', 'Horror', 'Adventure', 'Romance', 'Thriller']

const StoriesPage = () => {
  const { user, updateUserState } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState('library')
  const [stories, setStories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Search & Filter
  const [search, setSearch] = useState('')
  const [genreFilter, setGenreFilter] = useState('All')

  // Story Detail Modal
  const [selectedStory, setSelectedStory] = useState(null)

  // Pitch Submission Form
  const [pitchTitle, setPitchTitle] = useState('')
  const [pitchGenre, setPitchGenre] = useState('Fantasy')
  const [pitchDesc, setPitchDesc] = useState('')
  const [pitchSubmitting, setPitchSubmitting] = useState(false)
  const [pitchError, setPitchError] = useState('')

  // My Pitches
  const [myPitches, setMyPitches] = useState([])
  const [pitchesLoading, setPitchesLoading] = useState(false)

  const fetchStories = async () => {
    try {
      setLoading(true)
      setError('')
      const res = await axiosClient.get('/Stories')
      const all = Array.isArray(res.data) ? res.data : []
      setStories(all.filter((s) => s.status === 'published'))
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load stories')
    } finally {
      setLoading(false)
    }
  }

  const fetchMyPitches = async () => {
    try {
      setPitchesLoading(true)
      const res = await axiosClient.get('/ReaderStories')
      setMyPitches(Array.isArray(res.data) ? res.data : [])
    } catch {
      setMyPitches([])
    } finally {
      setPitchesLoading(false)
    }
  }

  useEffect(() => {
    fetchStories()
  }, [])

  useEffect(() => {
    if (activeTab === 'mypitches') {
      fetchMyPitches()
    }
  }, [activeTab])

  const filteredStories = stories.filter((story) => {
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      (story.title || '').toLowerCase().includes(q) ||
      (story.author || '').toLowerCase().includes(q)
    const matchesGenre =
      genreFilter === 'All' || (story.genre || '').toLowerCase() === genreFilter.toLowerCase()
    return matchesSearch && matchesGenre
  })

  const wordCount = pitchDesc.trim().split(/\s+/).filter(Boolean).length

  const handleSubmitPitch = async (e) => {
    e.preventDefault()
    setPitchError('')

    if (!pitchTitle.trim() || !pitchGenre.trim() || !pitchDesc.trim()) {
      setPitchError('Please fill in all fields before submitting.')
      return
    }

    if (wordCount < 30) {
      setPitchError(
        `Your pitch description must be at least 30 words long! (Currently ${wordCount}/30 words — add ${30 - wordCount} more words).`
      )
      return
    }

    try {
      setPitchSubmitting(true)
      const res = await axiosClient.post('/ReaderStories', {
        title: pitchTitle.trim(),
        genre: pitchGenre.trim(),
        description: pitchDesc.trim(),
        submittedBy: user?.name || 'Reader',
        submittedById: user?.id || null,
        authorName: user?.name || 'Reader',
        authorId: user?.id || null,
        status: 'pending',
      })

      const data = res.data || {}
      if (data.xpAwarded && data.xpAwarded > 0) {
        updateUserState({ ...user, xp: data.newXp ?? (user?.xp || 100) + data.xpAwarded })
        showToast('PITCH SUBMITTED! 📝', `Pitch sent for review! +${data.xpAwarded} XP earned (monthly bonus)! ⭐`, '🎉')
      } else {
        showToast('PITCH SUBMITTED! 📝', 'Your story pitch has been sent to the admin for review!', '📝')
      }

      setPitchTitle('')
      setPitchDesc('')
      setActiveTab('mypitches')
    } catch (err) {
      setPitchError(err.response?.data?.error || err.response?.data?.message || 'Failed to submit pitch.')
    } finally {
      setPitchSubmitting(false)
    }
  }

  const handleDeletePitch = async (pitchId) => {
    if (!window.confirm('Are you sure you want to delete this pitch?')) return
    try {
      await axiosClient.delete(`/ReaderStories/${pitchId}`)
      setMyPitches((prev) => prev.filter((p) => p.id !== pitchId))
      showToast('PITCH DELETED', 'Your story pitch was removed.', '🗑️')
    } catch {
      showToast('DELETE FAILED', 'Could not delete pitch.', '⚠️')
    }
  }

  const unlockedEndingsMap = user?.unlockedEndings || {}

  return (
    <div className="min-h-screen bg-amber-50 pb-16">
      {/* Marquee */}
      <div className="w-full bg-black text-yellow-300 py-2 px-4 text-xs font-black tracking-widest uppercase text-center">
        ⚡ INTERACTIVE STORY LIBRARY &bull; CHOOSE YOUR DESTINY &bull; TRAVERSE BRANCHING PATHS &bull; UNLOCK ENDINGS
      </div>

      <main className="max-w-6xl mx-auto px-4 md:px-6 pt-8">
        {/* View Tabs */}
        <div className="flex flex-wrap items-center gap-3 mb-8">
          {[
            { id: 'library', label: '📚 Story Library', activeBg: 'bg-yellow-300' },
            { id: 'pitch', label: '✍️ Submit a Pitch', activeBg: 'bg-emerald-300' },
            { id: 'mypitches', label: '📋 My Pitches', activeBg: 'bg-sky-300' },
            { id: 'gallery', label: '🏆 Endings Trophy Room', activeBg: 'bg-purple-300' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-2.5 rounded-full border-2 border-black font-black text-sm cursor-pointer transition ${
                activeTab === tab.id
                  ? `${tab.activeBg} shadow-[3px_3px_0px_#000]`
                  : 'bg-white hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: STORY LIBRARY */}
        {activeTab === 'library' && (
          <section>
            {/* Search & Genre Controls */}
            <div className="bg-white border-3 border-black rounded-2xl p-4 mb-8 shadow-[4px_4px_0px_#000] flex flex-col md:flex-row gap-3">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="🔍 Search stories by title or author..."
                className="flex-1 px-4 py-2.5 border-2 border-black rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-yellow-400"
              />
              <select
                value={genreFilter}
                onChange={(e) => setGenreFilter(e.target.value)}
                className="px-4 py-2.5 border-2 border-black rounded-xl font-black bg-yellow-100 focus:outline-none cursor-pointer"
              >
                {GENRE_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g === 'All' ? 'All Genres' : g}
                  </option>
                ))}
              </select>
            </div>

            {loading && (
              <div className="p-10 bg-white border-3 border-black rounded-3xl text-center font-black">
                Loading published stories from MongoDB Atlas...
              </div>
            )}

            {!loading && error && (
              <div className="p-8 bg-red-100 border-3 border-black rounded-3xl text-center">
                <p className="font-black text-red-900 mb-3">⚠️ {error}</p>
                <button
                  type="button"
                  onClick={fetchStories}
                  className="px-5 py-2 bg-white border-2 border-black rounded-xl font-black cursor-pointer"
                >
                  🔄 Retry
                </button>
              </div>
            )}

            {!loading && !error && filteredStories.length === 0 && (
              <div className="p-12 bg-white border-3 border-dashed border-black rounded-3xl text-center">
                <h2 className="text-2xl font-black mb-2">NO MATCHING STORIES</h2>
                <p className="font-semibold text-slate-600">Try clearing your search or choosing another genre.</p>
              </div>
            )}

            {!loading && !error && filteredStories.length > 0 && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredStories.map((story) => {
                  const ratingStats = calculateRatingStats(story)
                  const nodes = Array.isArray(story.nodes) ? story.nodes : []
                  const totalEndings = nodes.filter((n) => n.isEnding).length
                  const unlocked = Array.isArray(unlockedEndingsMap[story.id])
                    ? unlockedEndingsMap[story.id].length
                    : 0

                  return (
                    <div
                      key={story.id}
                      className="bg-white border-3 border-black rounded-3xl overflow-hidden shadow-[6px_6px_0px_#000] flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative h-48 bg-slate-200 border-b-3 border-black">
                          {story.imageURL ? (
                            <img
                              src={story.imageURL}
                              alt={story.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-4xl">📖</div>
                          )}
                          <span className="absolute top-3 left-3 bg-yellow-300 border-2 border-black rounded-full px-3 py-1 text-[11px] font-black uppercase">
                            {story.genre || 'Adventure'}
                          </span>
                        </div>

                        <div className="p-5">
                          <h3 className="text-xl font-black text-black mb-1">{story.title}</h3>
                          <p className="text-xs font-bold text-slate-500 mb-3">
                            by {story.author || 'Anonymous'}
                          </p>
                          <p className="text-sm font-medium text-slate-700 line-clamp-3 mb-4">
                            {story.description || 'Embark on an interactive branching journey.'}
                          </p>
                        </div>
                      </div>

                      <div className="px-5 pb-5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black text-slate-700 mb-4">
                          <span>{ratingStats.display}</span>
                          <span>🧩 {nodes.length} Scenes</span>
                          <span>
                            🏆 {unlocked}/{totalEndings} Endings
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedStory(story)}
                          className="w-full py-2.5 bg-yellow-300 hover:bg-yellow-400 border-2 border-black rounded-xl font-black text-sm shadow-[3px_3px_0px_#000] transition cursor-pointer"
                        >
                          VIEW DETAILS & READ →
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: SUBMIT PITCH */}
        {activeTab === 'pitch' && (
          <section className="max-w-2xl mx-auto bg-white border-4 border-black rounded-3xl p-8 shadow-[8px_8px_0px_#000]">
            <span className="inline-block bg-emerald-300 border-2 border-black rounded-full px-3 py-1 text-xs font-black uppercase mb-3">
              +20 XP Monthly Bounty
            </span>
            <h1 className="text-3xl font-black mb-2">Submit a Story Pitch</h1>
            <p className="text-sm font-semibold text-slate-600 mb-6">
              Propose a branching narrative concept to the admin team. Earn +20 XP once per month when submitting, plus +30 XP if approved!
            </p>

            {pitchError && (
              <div className="mb-4 p-3 bg-red-100 border-2 border-black rounded-xl text-sm font-bold text-red-900">
                ⚠️ {pitchError}
              </div>
            )}

            <form onSubmit={handleSubmitPitch} className="space-y-4">
              <div>
                <label className="block text-xs font-black uppercase mb-1">Story Title</label>
                <input
                  type="text"
                  value={pitchTitle}
                  onChange={(e) => setPitchTitle(e.target.value)}
                  placeholder="e.g. Protocol Zero: Cyberpunk Heist"
                  className="w-full px-4 py-3 border-2 border-black rounded-xl font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase mb-1">Genre</label>
                <select
                  value={pitchGenre}
                  onChange={(e) => setPitchGenre(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-black rounded-xl font-bold bg-white"
                >
                  {GENRE_OPTIONS.filter((g) => g !== 'All').map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-black uppercase">Synopsis & Branching Concept</label>
                  <span
                    className={`text-xs font-black ${
                      wordCount >= 30 ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {wordCount} / 30 words min
                  </span>
                </div>
                <textarea
                  rows={5}
                  value={pitchDesc}
                  onChange={(e) => setPitchDesc(e.target.value)}
                  placeholder="Describe the premise, main character choices, and possible endings (at least 30 words)..."
                  className="w-full px-4 py-3 border-2 border-black rounded-xl font-semibold"
                />
              </div>

              <button
                type="submit"
                disabled={pitchSubmitting}
                className="w-full py-3 bg-emerald-300 hover:bg-emerald-400 border-2 border-black rounded-xl font-black shadow-[4px_4px_0px_#000] transition cursor-pointer"
              >
                {pitchSubmitting ? 'SUBMITTING...' : '🚀 SUBMIT PITCH FOR REVIEW'}
              </button>
            </form>
          </section>
        )}

        {/* TAB 3: MY PITCHES */}
        {activeTab === 'mypitches' && (
          <section className="max-w-4xl mx-auto">
            <h1 className="text-3xl font-black mb-6">My Submitted Pitches</h1>
            {pitchesLoading ? (
              <div className="p-8 bg-white border-3 border-black rounded-2xl font-bold">
                Loading your pitches...
              </div>
            ) : myPitches.length === 0 ? (
              <div className="p-10 bg-white border-3 border-dashed border-black rounded-3xl text-center">
                <h2 className="text-xl font-black mb-2">NO PITCHES YET</h2>
                <p className="font-semibold text-slate-600 mb-4">
                  You haven&apos;t submitted any story pitches yet.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('pitch')}
                  className="px-5 py-2.5 bg-emerald-300 border-2 border-black rounded-xl font-black cursor-pointer"
                >
                  ✍️ Submit Your First Pitch
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {myPitches.map((p) => {
                  const statusColor =
                    p.status === 'approved'
                      ? 'bg-emerald-200 text-emerald-950'
                      : p.status === 'rejected'
                        ? 'bg-red-200 text-red-950'
                        : 'bg-yellow-200 text-yellow-950'

                  return (
                    <div
                      key={p.id}
                      className="bg-white border-3 border-black rounded-2xl p-6 shadow-[4px_4px_0px_#000]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2">
                          <span className="bg-slate-100 border-2 border-black rounded-full px-3 py-0.5 text-xs font-black">
                            {p.genre}
                          </span>
                          <span className={`${statusColor} border-2 border-black rounded-full px-3 py-0.5 text-xs font-black uppercase`}>
                            {p.status || 'pending'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeletePitch(p.id)}
                          className="px-3 py-1 bg-red-100 hover:bg-red-200 border-2 border-black rounded-lg text-xs font-black cursor-pointer"
                        >
                          🗑️ Delete
                        </button>
                      </div>

                      <h3 className="text-xl font-black mb-2">{p.title}</h3>
                      <p className="text-sm font-medium text-slate-700 mb-3">{p.description}</p>

                      <div className="p-3 bg-slate-50 border-2 border-black rounded-xl text-xs font-bold">
                        Admin Feedback: {p.adminComment || 'Awaiting review...'}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 4: ENDINGS TROPHY ROOM */}
        {activeTab === 'gallery' && (
          <section className="max-w-5xl mx-auto">
            <div className="bg-purple-200 border-4 border-black rounded-3xl p-7 mb-8 shadow-[6px_6px_0px_#000]">
              <h1 className="text-3xl font-black mb-1">🏆 ENDINGS TROPHY ROOM</h1>
              <p className="font-bold text-slate-800">
                Track all branching story fates you have unlocked across the library.
              </p>
            </div>

            <div className="space-y-6">
              {stories.map((story) => {
                const endings = (Array.isArray(story.nodes) ? story.nodes : []).filter((n) => n.isEnding)
                if (endings.length === 0) return null
                const unlockedIds = unlockedEndingsMap[story.id] || []

                return (
                  <div
                    key={story.id}
                    className="bg-white border-3 border-black rounded-3xl p-6 shadow-[5px_5px_0px_#000]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <h2 className="text-xl font-black">{story.title}</h2>
                      <span className="bg-yellow-300 border-2 border-black rounded-full px-3 py-1 text-xs font-black">
                        {unlockedIds.length} / {endings.length} Unlocked
                      </span>
                    </div>

                    <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {endings.map((end) => {
                        const isUnlocked = unlockedIds.includes(end.id)
                        return (
                          <div
                            key={end.id}
                            className={`p-4 border-2 border-black rounded-2xl ${
                              isUnlocked ? 'bg-emerald-100' : 'bg-slate-100 opacity-70'
                            }`}
                          >
                            <div className="text-xs font-black uppercase mb-1">
                              {isUnlocked ? `✅ ${end.endingType || 'Unlocked'}` : '🔒 Locked Ending'}
                            </div>
                            <div className="font-black text-sm">
                              {isUnlocked ? end.title : 'Discover this fate in the story'}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )}
      </main>

      {/* STORY DETAIL MODAL */}
      {selectedStory && (
        <div
          onClick={() => setSelectedStory(null)}
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border-4 border-black rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-[10px_10px_0px_#000]"
          >
            {selectedStory.imageURL && (
              <img
                src={selectedStory.imageURL}
                alt={selectedStory.title}
                className="w-full h-56 object-cover border-b-4 border-black"
              />
            )}
            <div className="p-6">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="bg-yellow-300 border-2 border-black rounded-full px-3 py-0.5 text-xs font-black uppercase">
                  {selectedStory.genre || 'Adventure'}
                </span>
                <span className="text-xs font-black text-slate-600">
                  {calculateRatingStats(selectedStory).starText}
                </span>
              </div>
              <h2 className="text-2xl font-black mb-1">{selectedStory.title}</h2>
              <p className="text-xs font-bold text-slate-500 mb-4">
                by {selectedStory.author || 'Anonymous'}
              </p>
              <p className="text-sm font-medium text-slate-700 mb-6">{selectedStory.description}</p>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => navigate(`/play/${encodeURIComponent(selectedStory.id)}`)}
                  className="flex-1 py-3 bg-yellow-300 hover:bg-yellow-400 border-2 border-black rounded-xl font-black shadow-[4px_4px_0px_#000] cursor-pointer"
                >
                  🚀 Enter Story World →
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedStory(null)}
                  className="px-5 py-3 bg-white hover:bg-slate-100 border-2 border-black rounded-xl font-black cursor-pointer"
                >
                  Close
                </button>
              </div>

              <ReviewsComments storyId={selectedStory.id} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default StoriesPage
