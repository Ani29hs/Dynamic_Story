import axiosClient from '../api/axiosClient'

const responseCache = new Map()
const inFlightRequests = new Map()

/**
 * Performs a GET request with in-memory TTL caching and in-flight deduplication.
 * Intentionally does NOT bind caller AbortSignals to the shared request so React
 * StrictMode remounts or sibling unmounts never cancel shared in-flight fetches.
 */
export async function cachedGet(url, { ttlMs = 30000, force = false } = {}) {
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
    .get(url)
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
