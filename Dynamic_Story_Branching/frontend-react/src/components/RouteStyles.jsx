import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

function getStylesForPath(pathname) {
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

const RouteStyles = () => {
  const { pathname } = useLocation()

  useEffect(() => {
    const targetHrefs = getStylesForPath(pathname)
    const targetSet = new Set(targetHrefs)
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

    const newlyAdded = targetHrefs.filter((href) => !existingMap.has(href))
    let remaining = newlyAdded.length

    const notifyLoaded = () => {
      remaining -= 1
      if (remaining <= 0) {
        window.dispatchEvent(new Event('resize'))
      }
    }

    targetHrefs.forEach((href) => {
      if (existingMap.has(href)) {
        // Re-append existing link so cascade order always matches targetHrefs without re-fetching
        document.head.appendChild(existingMap.get(href))
        return
      }
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = href
      link.dataset.routeStyle = 'true'
      link.addEventListener('load', notifyLoaded, { once: true })
      link.addEventListener('error', notifyLoaded, { once: true })
      document.head.appendChild(link)
    })

    if (newlyAdded.length === 0) {
      window.dispatchEvent(new Event('resize'))
    }
  }, [pathname])

  return null
}

export default RouteStyles
