/**
 * Waits briefly for deferred window.lottie and runs the provided callback
 * so Lottie panels still render cleanly when scripts use `defer`.
 */
export function runWithLottie(initFn) {
  if (typeof window === 'undefined') return () => {}
  let cleanup = null
  let timer = null
  let cancelled = false

  const attempt = (triesLeft) => {
    if (cancelled) return
    if (window.lottie) {
      cleanup = initFn(window.lottie)
      return
    }
    if (triesLeft > 0) {
      timer = setTimeout(() => attempt(triesLeft - 1), 80)
    }
  }

  attempt(35)

  return () => {
    cancelled = true
    if (timer) clearTimeout(timer)
    if (typeof cleanup === 'function') cleanup()
  }
}
