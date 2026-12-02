export function calculateRatingStats(story) {
  let ratings = story?.ratings || []
  if (!Array.isArray(ratings)) ratings = []
  if (ratings.length === 0) {
    return { avg: '0.0', count: 0, display: '⭐ 5.0 (New)', starText: '⭐ 5.0 (New)' }
  }
  const total = ratings.reduce((sum, r) => sum + (typeof r === 'number' ? r : r.stars || r.score || 0), 0)
  const avg = (total / ratings.length).toFixed(1)
  return {
    avg,
    count: ratings.length,
    display: `⭐ ${avg} (${ratings.length})`,
    starText: `⭐ ${avg} (${ratings.length} ${ratings.length === 1 ? 'rating' : 'ratings'})`,
  }
}

export function getLocalDateStr(d = new Date()) {
  const date = new Date(d)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function recordDailyStoryRead(uid, storyId) {
  try {
    const localDate = getLocalDateStr(new Date())
    const sid = storyId ? String(storyId) : 'story'
    const storiesKey = uid ? `story_reading_stories_set_${uid}` : 'story_reading_stories_set'
    const dateStories = JSON.parse(localStorage.getItem(storiesKey) || '{}')
    if (!Array.isArray(dateStories[localDate])) dateStories[localDate] = []
    if (!dateStories[localDate].includes(sid)) {
      dateStories[localDate].push(sid)
    }
    localStorage.setItem(storiesKey, JSON.stringify(dateStories))

    const userKey = uid ? `story_reading_activity_log_${uid}` : 'story_reading_activity_log'
    const log = JSON.parse(localStorage.getItem(userKey) || '{}')
    log[localDate] = dateStories[localDate].length
    localStorage.setItem(userKey, JSON.stringify(log))
    localStorage.setItem('story_reading_activity_log', JSON.stringify(log))
  } catch {
    // Ignore storage quota errors
  }
}

export function cleanSpeechText(raw) {
  if (!raw || typeof raw !== 'string') return ''

  let text = raw
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, ' and ')
    .replace(/&gt;=/gi, ' at least ')
    .replace(/&lt;=/gi, ' at most ')
    .replace(/&gt;/gi, ' ')
    .replace(/&lt;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x27;/gi, "'")

  // Strip/convert arrows so TTS never speaks "greater than equal to"
  text = text.replace(/(?:==>|-->|=>|->|➔|➜|➝|➞|➡|➨|⇨|⇾|⇛|→|⟶)/g, ', ')

  // Clean comparisons before stripping angle brackets
  text = text.replace(/>=/g, ' at least ')
  text = text.replace(/<=/g, ' at most ')
  text = text.replace(/==/g, ' is equal to ')
  text = text.replace(/!=/g, ' is not equal to ')

  // Strip HTML tags and stray angle brackets
  text = text.replace(/<\/?[a-z][a-z0-9]*[^>]*>/gi, ' ')
  text = text.replace(/[><]/g, ' ')

  // Clean markdown & special symbols
  text = text.replace(/[*_~#`^|\\]/g, ' ')

  // Strip emojis
  text = text.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2B50}\u{FE00}-\u{FE0F}]/gu, ' ')

  // Strip trailing symbols
  text = text.replace(/[\s\-_–—=><|/\\:;.,]+$/g, '')

  // Collapse whitespace
  text = text.replace(/,\s*,+/g, ', ')
  return text.replace(/\s+/g, ' ').trim()
}
