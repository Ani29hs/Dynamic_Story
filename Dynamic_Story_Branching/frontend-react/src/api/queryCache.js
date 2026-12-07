import axiosClient from '../api/axiosClient'

const responseCache = new Map()
const inFlightRequests = new Map()

/**
 * Performs a GET request with in-memory TTL caching and in-flight deduplication.
 * Never store sensitive auth tokens or per-user secrets long-term; cleared on logout.
 */
export async function cachedGet(url, { ttlMs = 30000, force = false, signal } = {}) {
  const now = Date.now()
  if (!force) {
    const cached = responseCache.get(url)
    if (cached && now < cached.expiresAt) {
      return cached.data
    }
    const existing = inFlightRequests.get(url)
    if (existing) {
      return existing
    }
  }

  const reqPromise = axiosClient
    .get(url, signal ? { signal } : undefined)
    .then((res) => {
      responseCache.set(url, {
        data: res.data,
        expiresAt: Date.now() + ttlMs,
      })
      return res.data
    })
    .finally(() => {
      inFlightRequests.delete(url)
    })

  inFlightRequests.set(url, reqPromise)
  return reqPromise
}

export function invalidateCache(prefix) {
  for (const key of responseCache.keys()) {
    if (key.startsWith(prefix)) {
      responseCache.delete(key)
    }
  }
}

export function clearAllCache() {
  responseCache.clear()
  inFlightRequests.clear()
}
