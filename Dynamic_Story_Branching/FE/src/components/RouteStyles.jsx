import { useEffect, useLayoutEffect, useState } from 'react'

export function getStylesForPath(pathname) {
  if (pathname === '/login') {
    return ['/legacy-css/login.css']
  }
  if (pathname === '/signup') {
    return ['/legacy-css/signup.css']
  }
  if (pathname.startsWith('/stories') || pathname.startsWith('/play')) {
    return ['/legacy-css/reader.css', '/legacy-css/components21st.css', '/legacy-css/reviewsComments.css']
  }
  if (pathname.startsWith('/profile')) {
    return ['/legacy-css/reader.css', '/legacy-css/components21st.css', '/legacy-css/profile.css']
  }
  if (pathname.startsWith('/admin/editor')) {
    return ['/legacy-css/stories.css']
  }
  if (pathname.startsWith('/admin/preview')) {
    return ['/legacy-css/admin.css', '/legacy-css/reader.css']
  }
  if (pathname.startsWith('/admin')) {
    return ['/legacy-css/admin.css', '/legacy-css/components21st.css', '/legacy-css/reviewsComments.css']
  }
  return ['/legacy-css/components21st.css', '/legacy-css/landing.css']
}

const loadedHrefs = new Set()

export function useRouteStylesReady(pathname) {
  const targetHrefs = getStylesForPath(pathname)
  const targetKey = targetHrefs.join('|')

  const areTargetSheetsActive = () => {
    if (typeof document === 'undefined') return false
    return targetHrefs.every((href) => {
      const link = document.head.querySelector(`link[data-route-style="true"][href="${href}"]`)
      return Boolean(link && link.sheet)
    })
  }

  const [readyKey, setReadyKey] = useState(() => (areTargetSheetsActive() ? targetKey : ''))

  useLayoutEffect(() => {
    const hrefs = getStylesForPath(pathname)
    const key = hrefs.join('|')
    const targetSet = new Set(hrefs)
    const existingLinks = Array.from(document.head.querySelectorAll('link[data-route-style="true"]'))
    const existingMap = new Map()

    existingLinks.forEach((link) => {
      const href = link.getAttribute('href')
      if (!targetSet.has(href)) {
        if (link.parentNode) link.parentNode.removeChild(link)
      } else {
        existingMap.set(href, link)
      }
    })

    let cancelled = false
    const pending = []

    hrefs.forEach((href) => {
      let link = existingMap.get(href)
      if (link) {
        document.head.appendChild(link)
      } else {
        link = document.createElement('link')
        link.rel = 'stylesheet'
        link.href = href
        link.dataset.routeStyle = 'true'
        document.head.appendChild(link)
      }

      if (link.sheet) {
        loadedHrefs.add(href)
      } else {
        pending.push(
          new Promise((resolve) => {
            if (link.sheet) {
              loadedHrefs.add(href)
              resolve()
              return
            }
            const done = () => {
              loadedHrefs.add(href)
              resolve()
            }
            link.addEventListener('load', done, { once: true })
            link.addEventListener('error', done, { once: true })
            // Safety fallback so a slow/blocked CSS file never freezes the UI indefinitely
            setTimeout(done, 2500)
          })
        )
      }
    })

    if (pending.length === 0) {
      setReadyKey(key)
      window.dispatchEvent(new Event('resize'))
    } else {
      Promise.all(pending).then(() => {
        if (cancelled) return
        requestAnimationFrame(() => {
          if (!cancelled) {
            setReadyKey(key)
            window.dispatchEvent(new Event('resize'))
          }
        })
      })
    }

    return () => {
      cancelled = true
    }
  }, [pathname])

  // Prefetch common secondary stylesheets once idle so route switches are instantaneous
  useEffect(() => {
    const timer = setTimeout(() => {
      const prefetchList = ['/legacy-css/reader.css', '/legacy-css/profile.css', '/legacy-css/admin.css', '/legacy-css/components21st.css']
      prefetchList.forEach((href) => {
        if (loadedHrefs.has(href)) return
        if (!document.head.querySelector(`link[rel="prefetch"][href="${href}"]`)) {
          const link = document.createElement('link')
          link.rel = 'prefetch'
          link.as = 'style'
          link.href = href
          document.head.appendChild(link)
        }
      })
    }, 1200)
    return () => clearTimeout(timer)
  }, [])

  return readyKey === targetKey && areTargetSheetsActive()
}

const RouteStyles = ({ pathname }) => {
  useRouteStylesReady(pathname)
  return null
}

export default RouteStyles
