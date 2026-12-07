import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axiosClient from '../api/axiosClient'
import { cachedGet, invalidateCache } from '../api/queryCache'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const RATING_DESCRIPTIONS = {
  1: '1★ Needs Work',
  2: '2★ Fair Experience',
  3: '3★ Good Adventure',
  4: '4★ Great Storytelling!',
  5: '5★ Masterpiece!',
}

function getInitials(name) {
  if (!name) return 'R'
  const parts = String(name).trim().split(/\s+/)
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function timeAgo(dateString) {
  if (!dateString) return 'just now'
  const now = new Date()
  const past = new Date(dateString)
  const elapsedSec = Math.floor((now - past) / 1000)

  if (Number.isNaN(elapsedSec) || elapsedSec < 60) return 'just now'
  const mins = Math.floor(elapsedSec / 60)
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months}mo ago`
  return `${Math.floor(months / 12)}y ago`
}

function AvatarBadge({ name, avatar, extraClass = '' }) {
  const [imgFailed, setImgFailed] = useState(false)
  const isImageAvatar =
    avatar &&
    !imgFailed &&
    (avatar.startsWith('data:image/') ||
      avatar.startsWith('http://') ||
      avatar.startsWith('https://') ||
      avatar.startsWith('/') ||
      avatar.length > 4)

  if (isImageAvatar) {
    return (
      <div
        className={`user-avatar-badge ${extraClass}`.trim()}
        style={{ padding: 0, overflow: 'hidden', background: '#0f172a' }}
      >
        <img
          src={avatar}
          alt={name || 'Avatar'}
          loading="lazy"
          decoding="async"
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          onError={() => setImgFailed(true)}
        />
      </div>
    )
  }

  if (avatar && avatar.length <= 4) {
    return (
      <div
        className={`user-avatar-badge ${extraClass}`.trim()}
        style={{
          fontSize: '19px',
          lineHeight: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {avatar}
      </div>
    )
  }

  return <div className={`user-avatar-badge ${extraClass}`.trim()}>{getInitials(name)}</div>
}

function ThumbIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
    </svg>
  )
}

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
  const [hoveredRating, setHoveredRating] = useState(null)
  const [reviewText, setReviewText] = useState('')
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [editingReviewId, setEditingReviewId] = useState(null)
  const [inlineReviewRating, setInlineReviewRating] = useState(5)
  const [inlineReviewText, setInlineReviewText] = useState('')

  // Comments state
  const [commentsData, setCommentsData] = useState({ total: 0, comments: [], hasMore: false })
  const [commentPage, setCommentPage] = useState(1)
  const [loadingMoreComments, setLoadingMoreComments] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [commentInputActive, setCommentInputActive] = useState(false)
  const [replyTargetId, setReplyTargetId] = useState(null)
  const [replyText, setReplyText] = useState('')
  const [commentSubmitting, setCommentSubmitting] = useState(false)
  const [editingCommentId, setEditingCommentId] = useState(null)
  const [editCommentText, setEditCommentText] = useState('')
  const [expandedReplies, setExpandedReplies] = useState(() => new Set())

  const uid = user?.id ? String(user.id) : null
  const isAdmin = user?.role === 'admin'

  const fetchReviews = async (starFilter = ratingFilter, force = false, signal) => {
    try {
      const qs = starFilter ? `&rating=${starFilter}` : ''
      const data = await cachedGet(`/Reviews?storyId=${encodeURIComponent(storyId)}${qs}`, {
        ttlMs: 15000,
        force,
        signal,
      })
      if (data && typeof data === 'object') {
        const list = Array.isArray(data.reviews) ? data.reviews : []
        setReviewData({
          total: data.total || 0,
          average: data.average || '0.0',
          breakdown: data.breakdown || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
          percentages: data.percentages || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
          reviews: list,
        })
        if (uid) {
          const existing = list.find((r) => String(r.userId) === uid)
          if (existing) {
            setRatingInput(existing.rating || 5)
            setReviewText(existing.reviewText || '')
          }
        }
      }
    } catch {
      // Non-blocking
    }
  }

  const fetchComments = async (page = 1, append = false, force = false, signal) => {
    try {
      const data = await cachedGet(
        `/Comments?storyId=${encodeURIComponent(storyId)}&page=${page}&limit=15`,
        { ttlMs: 15000, force, signal }
      )
      if (data && typeof data === 'object') {
        const incoming = Array.isArray(data.comments) ? data.comments : []
        setCommentsData((prev) => ({
          total: data.total || 0,
          hasMore: Boolean(data.hasMore),
          comments: append ? [...prev.comments, ...incoming] : incoming,
        }))
        setCommentPage(page)
      }
    } catch {
      // Non-blocking
    }
  }

  useEffect(() => {
    if (!storyId) return
    const controller = new AbortController()
    setRatingFilter(null)
    setEditingReviewId(null)
    setEditingCommentId(null)
    setReplyTargetId(null)
    setCommentPage(1)
    fetchReviews(null, false, controller.signal)
    fetchComments(1, false, false, controller.signal)
    return () => controller.abort()
  }, [storyId])

  const existingUserReview = uid ? reviewData.reviews.find((r) => String(r.userId) === uid) : null
  const isEditingMainReview = !!existingUserReview

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    if (!user) {
      showToast('SIGN IN REQUIRED', 'Please sign in to post a review!', '⚠️')
      return
    }
    if (!reviewText.trim()) {
      showToast('EMPTY REVIEW', 'Please write a few words about the story!', '⚠️')
      return
    }
    try {
      setReviewSubmitting(true)
      await axiosClient.post('/Reviews', {
        storyId,
        rating: ratingInput,
        reviewText: reviewText.trim(),
        userId: user.id,
        username: user.name || user.username || 'Reader',
        userAvatar: user.avatar || '',
      })
      invalidateCache('/Reviews')
      invalidateCache('/Stories')
      await fetchReviews(ratingFilter, true)
      showToast(
        isEditingMainReview ? 'REVIEW UPDATED' : 'REVIEW SAVED',
        isEditingMainReview ? 'Your review has been updated!' : 'Thank you for rating this story!',
        '⭐'
      )
    } catch (err) {
      showToast('REVIEW FAILED', err.response?.data?.error || 'Could not post review.', '⚠️')
    } finally {
      setReviewSubmitting(false)
    }
  }

  const handleSaveInlineReview = async () => {
    if (!user || !inlineReviewText.trim()) {
      showToast('EMPTY REVIEW', 'Please enter review text!', '⚠️')
      return
    }
    try {
      await axiosClient.post('/Reviews', {
        storyId,
        rating: inlineReviewRating,
        reviewText: inlineReviewText.trim(),
        userId: user.id,
        username: user.name || user.username || 'Reader',
        userAvatar: user.avatar || '',
      })
      setEditingReviewId(null)
      invalidateCache('/Reviews')
      invalidateCache('/Stories')
      await fetchReviews(ratingFilter, true)
      showToast('REVIEW UPDATED', 'Your review has been updated!', '⭐')
    } catch (err) {
      showToast('UPDATE FAILED', err.response?.data?.error || 'Failed to update review.', '⚠️')
    }
  }

  const handleDeleteReview = async (reviewId) => {
    try {
      await axiosClient.delete(`/Reviews/${reviewId}`)
      if (existingUserReview && String(existingUserReview.id) === String(reviewId)) {
        setReviewText('')
        setRatingInput(5)
      }
      invalidateCache('/Reviews')
      invalidateCache('/Stories')
      await fetchReviews(ratingFilter, true)
      showToast('REVIEW REMOVED', 'Your review has been deleted.', '🗑️')
    } catch {
      showToast('DELETE FAILED', 'Could not delete review.', '⚠️')
    }
  }

  const handleCommentSubmit = async (e) => {
    e.preventDefault()
    if (!user) {
      showToast('SIGN IN REQUIRED', 'Please sign in to comment!', '⚠️')
      return
    }
    if (!commentText.trim()) return
    try {
      setCommentSubmitting(true)
      await axiosClient.post('/Comments', {
        storyId,
        text: commentText.trim(),
        parentId: null,
        userId: user.id,
        username: user.name || user.username || 'Reader',
        userAvatar: user.avatar || '',
      })
      invalidateCache('/Comments')
      setCommentText('')
      setCommentInputActive(false)
      await fetchComments(1, false, true)
      showToast('COMMENT POSTED', 'Your comment was added to the discussion.', '💬')
    } catch (err) {
      showToast('COMMENT FAILED', err.response?.data?.error || 'Could not post comment.', '⚠️')
    } finally {
      setCommentSubmitting(false)
    }
  }

  const handleReplySubmit = async (parentId) => {
    if (!user) {
      showToast('SIGN IN REQUIRED', 'Please sign in to reply!', '⚠️')
      return
    }
    if (!replyText.trim()) return
    try {
      await axiosClient.post('/Comments', {
        storyId,
        text: replyText.trim(),
        parentId,
        userId: user.id,
        username: user.name || user.username || 'Reader',
        userAvatar: user.avatar || '',
      })
      invalidateCache('/Comments')
      setReplyTargetId(null)
      setReplyText('')
      setExpandedReplies((prev) => {
        const next = new Set(prev)
        next.add(parentId)
        return next
      })
      await fetchComments(1, false, true)
    } catch {
      showToast('REPLY FAILED', 'Could not post reply.', '⚠️')
    }
  }

  const handleToggleLike = async (commentId) => {
    if (!user) {
      showToast('SIGN IN REQUIRED', 'Please sign in to like comments!', '⚠️')
      return
    }
    try {
      await axiosClient.post(`/Comments/${commentId}/like`, { userId: user.id })
      invalidateCache('/Comments')
      await fetchComments(1, false, true)
    } catch {
      // Ignore
    }
  }

  const handleSaveInlineEdit = async (commentId) => {
    if (!editCommentText.trim()) return
    try {
      await axiosClient.patch(`/Comments/${commentId}`, { text: editCommentText.trim() })
      invalidateCache('/Comments')
      setEditingCommentId(null)
      setEditCommentText('')
      await fetchComments(1, false, true)
      showToast('COMMENT UPDATED', 'Your comment has been edited.', '✏️')
    } catch {
      showToast('UPDATE FAILED', 'Failed to update comment.', '⚠️')
    }
  }

  const handleDeleteComment = async (commentId) => {
    try {
      await axiosClient.delete(`/Comments/${commentId}`)
      invalidateCache('/Comments')
      await fetchComments(1, false, true)
      showToast('COMMENT DELETED', 'The comment has been removed.', '🗑️')
    } catch {
      showToast('DELETE FAILED', 'Could not delete comment.', '⚠️')
    }
  }

  const toggleRepliesVisibility = (commentId) => {
    setExpandedReplies((prev) => {
      const next = new Set(prev)
      if (next.has(commentId)) next.delete(commentId)
      else next.add(commentId)
      return next
    })
  }

  const activeStarValue = hoveredRating || ratingInput

  return (
    <div className="community-hub-container">
      <div className="community-hub-header">
        <div className="community-hub-tabs">
          <button
            type="button"
            onClick={() => setTab('reviews')}
            className={`community-tab-btn ${tab === 'reviews' ? 'active' : ''}`}
          >
            ⭐ Reviews &amp; Ratings (<span>{reviewData.total}</span>)
          </button>
          <button
            type="button"
            onClick={() => setTab('comments')}
            className={`community-tab-btn ${tab === 'comments' ? 'active' : ''}`}
          >
            💬 Community Comments (<span>{commentsData.total}</span>)
          </button>
        </div>
      </div>

      {/* REVIEWS TAB */}
      {tab === 'reviews' && (
        <div className="community-tab-pane">
          {/* Analytics Summary */}
          <div className="rating-breakdown-card">
            <div className="rating-overview-box">
              <div className="rating-large-number">{reviewData.average}</div>
              <div className="rating-stars-visual">
                {[1, 2, 3, 4, 5].map((i) =>
                  i <= Math.round(Number(reviewData.average) || 0) ? '⭐' : '☆'
                )}
              </div>
              <div className="rating-count-subtitle">
                Based on <strong>{reviewData.total}</strong> verified{' '}
                {reviewData.total === 1 ? 'review' : 'reviews'}
              </div>
            </div>

            <div className="rating-bars-list">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = reviewData.breakdown?.[star] || 0
                const pct = reviewData.percentages?.[star] || 0
                const isSelected = ratingFilter === star
                return (
                  <div
                    key={star}
                    role="button"
                    tabIndex={0}
                    title={`Filter by ${star} star reviews`}
                    onClick={() => {
                      const next = isSelected ? null : star
                      setRatingFilter(next)
                      fetchReviews(next)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        const next = isSelected ? null : star
                        setRatingFilter(next)
                        fetchReviews(next)
                      }
                    }}
                    className={`rating-bar-row ${isSelected ? 'active-filter' : ''}`}
                  >
                    <div className="rating-bar-label">{star} ⭐</div>
                    <div className="rating-bar-track">
                      <div className="rating-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="rating-bar-count">
                      {count} ({pct}%)
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {ratingFilter !== null && (
            <div className="filter-active-banner">
              <span>
                Filtering by <strong>{ratingFilter} Star</strong> reviews ({reviewData.reviews.length} shown)
              </span>
              <button
                type="button"
                className="filter-reset-btn"
                onClick={() => {
                  setRatingFilter(null)
                  fetchReviews(null)
                }}
              >
                ✕ Show All
              </button>
            </div>
          )}

          {/* Write / Edit Review Form */}
          {user ? (
            <form onSubmit={handleReviewSubmit} className="write-review-card">
              <div className="write-review-title">
                <span>
                  {isEditingMainReview ? '✏️ Update Your Story Review' : '✍️ Write a Review for Other Readers'}
                </span>
              </div>

              <div className="star-picker-container">
                <div className="star-picker-icons">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span
                      key={star}
                      role="button"
                      tabIndex={0}
                      onClick={() => setRatingInput(star)}
                      onMouseEnter={() => setHoveredRating(star)}
                      onMouseLeave={() => setHoveredRating(null)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setRatingInput(star)
                        }
                      }}
                      className={`star-pick-btn ${star <= ratingInput ? 'active' : ''} ${
                        hoveredRating !== null && star <= hoveredRating ? 'hovered' : ''
                      }`.trim()}
                    >
                      ⭐
                    </span>
                  ))}
                </div>
                <span className="star-rating-hint">{RATING_DESCRIPTIONS[activeStarValue]}</span>
              </div>

              <textarea
                rows={3}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Share your experience with the choices, endings, lore, and characters..."
                className="review-textarea"
              />

              <div className="review-submit-row">
                {isEditingMainReview && (
                  <button
                    type="button"
                    className="comment-cancel-btn"
                    style={{ color: '#dc2626' }}
                    onClick={() => handleDeleteReview(existingUserReview.id)}
                  >
                    🗑️ Delete Review
                  </button>
                )}
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="primary-btn"
                  style={{ width: 'auto', padding: '10px 24px', fontSize: '13.5px' }}
                >
                  {reviewSubmitting
                    ? 'Saving...'
                    : isEditingMainReview
                      ? '💾 Update Review'
                      : '🚀 Post Review'}
                </button>
              </div>
            </form>
          ) : (
            <div
              style={{
                background: '#f8fafc',
                border: '2px dashed #000',
                borderRadius: '16px',
                padding: '16px 20px',
                textAlign: 'center',
                marginBottom: '20px',
              }}
            >
              <span style={{ fontWeight: 800, fontSize: '14px' }}>Want to share your review? </span>
              <Link to="/login" style={{ fontWeight: 900, color: '#5c4ade', textDecoration: 'underline' }}>
                Sign In to Review this Story
              </Link>
            </div>
          )}

          {/* Reviews List */}
          {reviewData.reviews.length === 0 ? (
            <div className="community-empty-box">
              {ratingFilter
                ? `No ${ratingFilter}-star reviews found. Click 'Show All' above.`
                : 'No reviews written yet. Be the first reader to review this story!'}
            </div>
          ) : (
            <div className="reviews-list-container">
              {reviewData.reviews.map((rev) => {
                const isOwner = uid && String(rev.userId) === uid
                const effectiveAvatar =
                  isOwner && user?.avatar ? user.avatar : rev.userAvatar || ''
                const isInlineEditing = editingReviewId === rev.id

                return (
                  <div key={rev.id} className="review-item-card">
                    {isInlineEditing ? (
                      <div
                        className="inline-review-edit-box"
                        style={{
                          padding: '16px',
                          background: '#ffffff',
                          border: '3px solid #000',
                          borderRadius: '14px',
                          boxShadow: '4px 4px 0 #000',
                          marginTop: '6px',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '12px',
                            flexWrap: 'wrap',
                            gap: '8px',
                          }}
                        >
                          <div style={{ fontSize: '14px', fontWeight: 900, color: '#0f172a' }}>
                            ✏️ Edit Your Review
                          </div>
                          <div className="star-picker-icons" style={{ display: 'flex', gap: '6px', cursor: 'pointer' }}>
                            {[1, 2, 3, 4, 5].map((s) => (
                              <span
                                key={s}
                                role="button"
                                tabIndex={0}
                                onClick={() => setInlineReviewRating(s)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault()
                                    setInlineReviewRating(s)
                                  }
                                }}
                                className="inline-star-btn"
                                style={{
                                  fontSize: '22px',
                                  cursor: 'pointer',
                                  userSelect: 'none',
                                  filter: s <= inlineReviewRating ? 'none' : 'grayscale(1) opacity(0.28)',
                                  transition: 'transform 0.15s ease',
                                }}
                              >
                                ⭐
                              </span>
                            ))}
                          </div>
                        </div>
                        <textarea
                          className="review-textarea"
                          placeholder="Update your thoughts..."
                          value={inlineReviewText}
                          onChange={(e) => setInlineReviewText(e.target.value)}
                          style={{
                            width: '100%',
                            minHeight: '80px',
                            padding: '12px',
                            fontFamily: 'inherit',
                            fontSize: '13.5px',
                            fontWeight: 600,
                            border: '2.5px solid #000',
                            borderRadius: '10px',
                            boxSizing: 'border-box',
                            resize: 'vertical',
                          }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                          <button
                            type="button"
                            className="comment-cancel-btn"
                            onClick={() => setEditingReviewId(null)}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            className="primary-btn"
                            style={{ width: 'auto', padding: '9px 20px', fontSize: '13px' }}
                            onClick={handleSaveInlineReview}
                          >
                            💾 Save Review
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="review-item-header">
                          <div className="reviewer-profile">
                            <AvatarBadge name={rev.username} avatar={effectiveAvatar} />
                            <div>
                              <div className="reviewer-name">{rev.username || 'Reader'}</div>
                              <div className="review-date">{timeAgo(rev.createdAt || rev.updatedAt)}</div>
                            </div>
                          </div>
                          <div className="review-stars-pill">
                            {'⭐'.repeat(rev.rating || 0)} {rev.rating}.0
                          </div>
                        </div>
                        <div className="review-text-content">{rev.reviewText}</div>
                        {(isOwner || isAdmin) && (
                          <div className="review-actions-row">
                            {isOwner && (
                              <button
                                type="button"
                                className="review-action-btn"
                                onClick={() => {
                                  setEditingReviewId(rev.id)
                                  setInlineReviewRating(rev.rating || 5)
                                  setInlineReviewText(rev.reviewText || '')
                                }}
                              >
                                ✏️ Edit
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteReview(rev.id)}
                              className="review-action-btn delete"
                            >
                              🗑️ Delete
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* COMMENTS TAB */}
      {tab === 'comments' && (
        <div className="community-tab-pane">
          <div className="comments-header-row">
            <h3 className="comments-count-title">
              💬 {commentsData.total} {commentsData.total === 1 ? 'Comment' : 'Comments'}
            </h3>
          </div>

          {user ? (
            <form onSubmit={handleCommentSubmit} className="new-comment-box">
              <AvatarBadge name={user?.name || user?.username} avatar={user?.avatar} />
              <div className="new-comment-input-wrap">
                <textarea
                  rows={1}
                  value={commentText}
                  onFocus={() => setCommentInputActive(true)}
                  onChange={(e) => {
                    setCommentText(e.target.value)
                    setCommentInputActive(true)
                  }}
                  placeholder="Add a public comment..."
                  className="comment-input-field"
                />
                {(commentInputActive || commentText.trim().length > 0) && (
                  <div className="comment-input-actions">
                    <button
                      type="button"
                      className="comment-cancel-btn"
                      onClick={() => {
                        setCommentText('')
                        setCommentInputActive(false)
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={commentSubmitting || !commentText.trim()}
                      className="comment-submit-btn"
                    >
                      {commentSubmitting ? 'Posting...' : 'Comment'}
                    </button>
                  </div>
                )}
              </div>
            </form>
          ) : (
            <div
              style={{
                background: '#f8fafc',
                border: '2px dashed #000',
                borderRadius: '16px',
                padding: '14px 20px',
                textAlign: 'center',
                marginBottom: '20px',
              }}
            >
              <span style={{ fontWeight: 800, fontSize: '14px' }}>Join the community discussion: </span>
              <Link to="/login" style={{ fontWeight: 900, color: '#5c4ade', textDecoration: 'underline' }}>
                Sign In to Comment
              </Link>
            </div>
          )}

          {commentsData.comments.length === 0 ? (
            <div className="community-empty-box">
              No comments yet on this story. Start the discussion above!
            </div>
          ) : (
            <div className="comments-section-container">
              {commentsData.comments.map((c) => {
                const isOwner = uid && String(c.userId) === uid
                const isLiked = uid && Array.isArray(c.likes) && c.likes.includes(uid)
                const likeCount = Array.isArray(c.likes) ? c.likes.length : 0
                const replies = Array.isArray(c.replies) ? c.replies : []
                const isExpanded = expandedReplies.has(c.id)
                const effectiveAvatar =
                  isOwner && user?.avatar ? user.avatar : c.userAvatar || ''

                return (
                  <div key={c.id} className="comment-thread-item">
                    <AvatarBadge name={c.username} avatar={effectiveAvatar} />
                    <div className="comment-thread-body">
                      <div className="comment-author-line">
                        <span className="comment-author-name">@{c.username || 'Reader'}</span>
                        <span className="comment-time-ago">{timeAgo(c.createdAt)}</span>
                        {c.isEdited && <span className="comment-edited-tag">(edited)</span>}
                      </div>

                      {editingCommentId === c.id ? (
                        <div className="inline-edit-box">
                          <textarea
                            className="inline-edit-textarea"
                            value={editCommentText}
                            onChange={(e) => setEditCommentText(e.target.value)}
                          />
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                            <button
                              type="button"
                              className="comment-cancel-btn"
                              onClick={() => {
                                setEditingCommentId(null)
                                setEditCommentText('')
                              }}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              className="comment-submit-btn"
                              onClick={() => handleSaveInlineEdit(c.id)}
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="comment-text-display">{c.text}</div>
                      )}

                      <div className="comment-actions-bar">
                        <button
                          type="button"
                          onClick={() => handleToggleLike(c.id)}
                          className={`comment-action-pill ${isLiked ? 'liked' : ''}`}
                          title="Like comment"
                        >
                          <ThumbIcon size={15} />
                          <span>{likeCount > 0 ? likeCount : ''}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (replyTargetId === c.id) {
                              setReplyTargetId(null)
                              setReplyText('')
                            } else {
                              setReplyTargetId(c.id)
                              setReplyText('')
                            }
                          }}
                          className="comment-action-pill"
                        >
                          💬 Reply
                        </button>

                        {isOwner && (
                          <button
                            type="button"
                            className="comment-action-pill"
                            onClick={() => {
                              setEditingCommentId(c.id)
                              setEditCommentText(c.text || '')
                            }}
                          >
                            ✏️ Edit
                          </button>
                        )}

                        {(isOwner || isAdmin) && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(c.id)}
                            className="comment-action-pill delete"
                          >
                            🗑️ Delete
                          </button>
                        )}
                      </div>

                      {replyTargetId === c.id && (
                        <div className="inline-reply-box">
                          <textarea
                            rows={2}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder={`Reply to @${c.username || 'Reader'}...`}
                            className="inline-reply-textarea"
                          />
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                            <button
                              type="button"
                              onClick={() => {
                                setReplyTargetId(null)
                                setReplyText('')
                              }}
                              className="comment-cancel-btn"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReplySubmit(c.id)}
                              className="comment-submit-btn"
                            >
                              Reply
                            </button>
                          </div>
                        </div>
                      )}

                      {replies.length > 0 && (
                        <>
                          <button
                            type="button"
                            className="replies-toggle-btn"
                            onClick={() => toggleRepliesVisibility(c.id)}
                          >
                            {isExpanded ? '▴ Hide' : '▾ View'} {replies.length}{' '}
                            {replies.length === 1 ? 'reply' : 'replies'}
                          </button>

                          {isExpanded && (
                            <div className="nested-replies-wrapper">
                              {replies.map((rep) => {
                                const isRepOwner = uid && String(rep.userId) === uid
                                const isRepLiked = uid && Array.isArray(rep.likes) && rep.likes.includes(uid)
                                const repLikes = Array.isArray(rep.likes) ? rep.likes.length : 0
                                const repAvatar =
                                  isRepOwner && user?.avatar ? user.avatar : rep.userAvatar || ''

                                return (
                                  <div key={rep.id} className="reply-thread-item">
                                    <AvatarBadge name={rep.username} avatar={repAvatar} />
                                    <div style={{ flex: 1 }}>
                                      <div className="comment-author-line">
                                        <span className="comment-author-name">@{rep.username || 'Reader'}</span>
                                        <span className="comment-time-ago">{timeAgo(rep.createdAt)}</span>
                                        {rep.isEdited && <span className="comment-edited-tag">(edited)</span>}
                                      </div>

                                      {editingCommentId === rep.id ? (
                                        <div className="inline-edit-box">
                                          <textarea
                                            className="inline-edit-textarea"
                                            value={editCommentText}
                                            onChange={(e) => setEditCommentText(e.target.value)}
                                          />
                                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                                            <button
                                              type="button"
                                              className="comment-cancel-btn"
                                              onClick={() => {
                                                setEditingCommentId(null)
                                                setEditCommentText('')
                                              }}
                                            >
                                              Cancel
                                            </button>
                                            <button
                                              type="button"
                                              className="comment-submit-btn"
                                              onClick={() => handleSaveInlineEdit(rep.id)}
                                            >
                                              Save
                                            </button>
                                          </div>
                                        </div>
                                      ) : (
                                        <div className="comment-text-display">{rep.text}</div>
                                      )}

                                      <div className="comment-actions-bar">
                                        <button
                                          type="button"
                                          onClick={() => handleToggleLike(rep.id)}
                                          className={`comment-action-pill ${isRepLiked ? 'liked' : ''}`}
                                          title="Like reply"
                                        >
                                          <ThumbIcon size={13} />
                                          <span>{repLikes > 0 ? repLikes : ''}</span>
                                        </button>

                                        {isRepOwner && (
                                          <button
                                            type="button"
                                            className="comment-action-pill"
                                            onClick={() => {
                                              setEditingCommentId(rep.id)
                                              setEditCommentText(rep.text || '')
                                            }}
                                          >
                                            ✏️ Edit
                                          </button>
                                        )}

                                        {(isRepOwner || isAdmin) && (
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteComment(rep.id)}
                                            className="comment-action-pill delete"
                                          >
                                            🗑️ Delete
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {commentsData.hasMore && (
            <div style={{ textAlign: 'center', marginTop: '16px' }}>
              <button
                type="button"
                className="community-tab-btn"
                disabled={loadingMoreComments}
                onClick={async () => {
                  setLoadingMoreComments(true)
                  await fetchComments(commentPage + 1, true)
                  setLoadingMoreComments(false)
                }}
              >
                {loadingMoreComments ? 'Loading...' : 'Load More Comments'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default ReviewsComments
