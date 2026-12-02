import React, { useEffect, useState } from 'react'
import axiosClient from '../api/axiosClient'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import '../styles/legacy/reviewsComments.css'

const ReviewsComments = ({ storyId }) => {
  const { user } = useAuth()
  const { showToast } = useToast()

  const [tab, setTab] = useState('reviews')

  // Reviews state
  const [reviewData, setReviewData] = useState({
    total: 0,
    average: '0.0',
    breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    percentages: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    reviews: [],
  })
  const [ratingFilter, setRatingFilter] = useState(null)
  const [ratingInput, setRatingInput] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [reviewSubmitting, setReviewSubmitting] = useState(false)

  // Comments state
  const [commentsData, setCommentsData] = useState({ total: 0, comments: [] })
  const [commentText, setCommentText] = useState('')
  const [replyTargetId, setReplyTargetId] = useState(null)
  const [replyText, setReplyText] = useState('')
  const [commentSubmitting, setCommentSubmitting] = useState(false)

  const fetchReviews = async (starFilter = ratingFilter) => {
    try {
      const qs = starFilter ? `&rating=${starFilter}` : ''
      const res = await axiosClient.get(`/Reviews?storyId=${encodeURIComponent(storyId)}${qs}`)
      if (res.data && typeof res.data === 'object') {
        setReviewData({
          total: res.data.total || 0,
          average: res.data.average || '0.0',
          breakdown: res.data.breakdown || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
          percentages: res.data.percentages || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
          reviews: Array.isArray(res.data.reviews) ? res.data.reviews : [],
        })
      }
    } catch {
      // Non-blocking
    }
  }

  const fetchComments = async () => {
    try {
      const res = await axiosClient.get(`/Comments?storyId=${encodeURIComponent(storyId)}`)
      if (res.data && typeof res.data === 'object') {
        setCommentsData({
          total: res.data.total || 0,
          comments: Array.isArray(res.data.comments) ? res.data.comments : [],
        })
      }
    } catch {
      // Non-blocking
    }
  }

  useEffect(() => {
    if (!storyId) return
    fetchReviews(null)
    fetchComments()
  }, [storyId])

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    if (!reviewText.trim()) {
      showToast('EMPTY REVIEW', 'Please write a short review before submitting.', '⚠️')
      return
    }
    try {
      setReviewSubmitting(true)
      await axiosClient.post('/Reviews', {
        storyId,
        rating: ratingInput,
        reviewText: reviewText.trim(),
      })
      setReviewText('')
      await fetchReviews(ratingFilter)
      showToast('REVIEW SAVED', 'Thank you for rating this story!', '⭐')
    } catch (err) {
      showToast('REVIEW FAILED', err.response?.data?.error || 'Could not post review.', '⚠️')
    } finally {
      setReviewSubmitting(false)
    }
  }

  const handleDeleteReview = async (reviewId) => {
    try {
      await axiosClient.delete(`/Reviews/${reviewId}`)
      await fetchReviews(ratingFilter)
      showToast('REVIEW REMOVED', 'Your review has been deleted.', '🗑️')
    } catch {
      showToast('DELETE FAILED', 'Could not delete review.', '⚠️')
    }
  }

  const handleCommentSubmit = async (e) => {
    e.preventDefault()
    if (!commentText.trim()) return
    try {
      setCommentSubmitting(true)
      await axiosClient.post('/Comments', {
        storyId,
        text: commentText.trim(),
        parentId: null,
      })
      setCommentText('')
      await fetchComments()
      showToast('COMMENT POSTED', 'Your comment was added to the discussion.', '💬')
    } catch (err) {
      showToast('COMMENT FAILED', err.response?.data?.error || 'Could not post comment.', '⚠️')
    } finally {
      setCommentSubmitting(false)
    }
  }

  const handleReplySubmit = async (parentId) => {
    if (!replyText.trim()) return
    try {
      await axiosClient.post('/Comments', {
        storyId,
        text: replyText.trim(),
        parentId,
      })
      setReplyTargetId(null)
      setReplyText('')
      await fetchComments()
    } catch {
      showToast('REPLY FAILED', 'Could not post reply.', '⚠️')
    }
  }

  const handleToggleLike = async (commentId) => {
    try {
      await axiosClient.post(`/Comments/${commentId}/like`)
      await fetchComments()
    } catch {
      // Ignore
    }
  }

  const handleDeleteComment = async (commentId) => {
    try {
      await axiosClient.delete(`/Comments/${commentId}`)
      await fetchComments()
    } catch {
      showToast('DELETE FAILED', 'Could not delete comment.', '⚠️')
    }
  }

  const uid = user?.id ? String(user.id) : null

  return (
    <div className="mt-6 border-t-3 border-black pt-5">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-4">
        <button
          type="button"
          onClick={() => setTab('reviews')}
          className={`px-4 py-1.5 rounded-full border-2 border-black text-xs font-black cursor-pointer ${
            tab === 'reviews' ? 'bg-yellow-300 shadow-[2px_2px_0px_#000]' : 'bg-white'
          }`}
        >
          ⭐ Reviews & Ratings ({reviewData.total})
        </button>
        <button
          type="button"
          onClick={() => setTab('comments')}
          className={`px-4 py-1.5 rounded-full border-2 border-black text-xs font-black cursor-pointer ${
            tab === 'comments' ? 'bg-sky-300 shadow-[2px_2px_0px_#000]' : 'bg-white'
          }`}
        >
          💬 Community Comments ({commentsData.total})
        </button>
      </div>

      {/* REVIEWS TAB */}
      {tab === 'reviews' && (
        <div className="space-y-4">
          {/* Analytics Summary */}
          <div className="bg-amber-50 border-2 border-black rounded-2xl p-4 flex flex-col sm:flex-row gap-4 items-center">
            <div className="text-center sm:pr-4 sm:border-r-2 sm:border-black">
              <div className="text-3xl font-black">{reviewData.average}</div>
              <div className="text-xs font-bold text-slate-600">{reviewData.total} reviews</div>
            </div>
            <div className="flex-1 w-full space-y-1">
              {[5, 4, 3, 2, 1].map((star) => {
                const pct = reviewData.percentages?.[star] || 0
                const isSelected = ratingFilter === star
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => {
                      const next = isSelected ? null : star
                      setRatingFilter(next)
                      fetchReviews(next)
                    }}
                    className={`w-full flex items-center gap-2 text-xs font-bold cursor-pointer px-1 rounded ${
                      isSelected ? 'bg-yellow-200' : ''
                    }`}
                  >
                    <span className="w-8 text-left">{star}★</span>
                    <div className="flex-1 h-2.5 bg-white border border-black rounded-full overflow-hidden">
                      <div className="h-full bg-yellow-400" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-8 text-right">{reviewData.breakdown?.[star] || 0}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Write Review Form */}
          <form onSubmit={handleReviewSubmit} className="bg-white border-2 border-black rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase">Rate this story</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRatingInput(star)}
                    className={`text-lg cursor-pointer ${
                      star <= ratingInput ? 'text-yellow-500' : 'text-slate-300'
                    }`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={2}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Share what you loved about the story branches..."
              className="w-full px-3 py-2 border-2 border-black rounded-xl text-sm font-semibold"
            />
            <button
              type="submit"
              disabled={reviewSubmitting}
              className="px-4 py-2 bg-yellow-300 hover:bg-yellow-400 border-2 border-black rounded-xl text-xs font-black cursor-pointer"
            >
              {reviewSubmitting ? 'Saving...' : 'Submit Review'}
            </button>
          </form>

          {/* Reviews List */}
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {reviewData.reviews.length === 0 ? (
              <p className="text-xs font-bold text-slate-500 text-center py-4">
                No reviews yet. Be the first to review!
              </p>
            ) : (
              reviewData.reviews.map((rev) => (
                <div key={rev.id} className="p-3 bg-slate-50 border-2 border-black rounded-xl">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-black text-xs">
                      {rev.username || 'Reader'} • {'★'.repeat(rev.rating)}
                    </span>
                    {uid && String(rev.userId) === uid && (
                      <button
                        type="button"
                        onClick={() => handleDeleteReview(rev.id)}
                        className="text-[11px] font-black text-red-600 cursor-pointer"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                  <p className="text-xs font-medium text-slate-700">{rev.reviewText}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* COMMENTS TAB */}
      {tab === 'comments' && (
        <div className="space-y-4">
          <form onSubmit={handleCommentSubmit} className="flex gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Ask a question or discuss an ending..."
              className="flex-1 px-3 py-2 border-2 border-black rounded-xl text-sm font-semibold"
            />
            <button
              type="submit"
              disabled={commentSubmitting}
              className="px-4 py-2 bg-sky-300 hover:bg-sky-400 border-2 border-black rounded-xl text-xs font-black cursor-pointer"
            >
              Post
            </button>
          </form>

          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {commentsData.comments.length === 0 ? (
              <p className="text-xs font-bold text-slate-500 text-center py-4">
                No comments yet. Start the conversation!
              </p>
            ) : (
              commentsData.comments.map((c) => (
                <div key={c.id} className="p-3 bg-slate-50 border-2 border-black rounded-xl space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-xs">{c.username || 'Reader'}</span>
                    <div className="flex items-center gap-2 text-[11px] font-black">
                      <button
                        type="button"
                        onClick={() => handleToggleLike(c.id)}
                        className="cursor-pointer hover:text-indigo-600"
                      >
                        👍 {(c.likes || []).length}
                      </button>
                      <button
                        type="button"
                        onClick={() => setReplyTargetId(replyTargetId === c.id ? null : c.id)}
                        className="cursor-pointer hover:text-indigo-600"
                      >
                        Reply
                      </button>
                      {uid && String(c.userId) === uid && (
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(c.id)}
                          className="text-red-600 cursor-pointer"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs font-medium text-slate-800">{c.text}</p>

                  {replyTargetId === c.id && (
                    <div className="flex gap-2 mt-2">
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write a reply..."
                        className="flex-1 px-2.5 py-1.5 border-2 border-black rounded-lg text-xs font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() => handleReplySubmit(c.id)}
                        className="px-3 py-1 bg-yellow-300 border-2 border-black rounded-lg text-xs font-black cursor-pointer"
                      >
                        Send
                      </button>
                    </div>
                  )}

                  {Array.isArray(c.replies) && c.replies.length > 0 && (
                    <div className="pl-4 border-l-2 border-black space-y-1.5 mt-2">
                      {c.replies.map((rep) => (
                        <div key={rep.id} className="p-2 bg-white border border-black rounded-lg text-xs">
                          <div className="flex justify-between font-black mb-0.5">
                            <span>{rep.username || 'Reader'}</span>
                            {uid && String(rep.userId) === uid && (
                              <button
                                type="button"
                                onClick={() => handleDeleteComment(rep.id)}
                                className="text-red-600 text-[10px] cursor-pointer"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                          <p className="font-medium text-slate-700">{rep.text}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default ReviewsComments
