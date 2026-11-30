'use client'

import { useEffect, useRef, useState } from 'react'

// The demo IS the whole site — a self-contained sandbox with demo data and no
// login. Buttons that would open gated live routes (/dashboard, /verify) or
// /login must not bounce the visitor out of the demo. This guard intercepts
// those links while this page is mounted and routes them to the matching demo
// tab (see DemoView), so every part of the site stays explorable.
const GATED = ['/login', '/dashboard', '/verify', '/communities', '/grievance', '/scheme']

export default function DemoNavGuard({ children }) {
  const [flash, setFlash] = useState('')
  const timer = useRef(null)

  useEffect(() => {
    const onClick = (e) => {
      if (e.button !== 0 || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const el = e.target instanceof Element ? e.target.closest('a[href]') : null
      if (!el) return
      let href
      try {
        href = new URL(el.getAttribute('href'), window.location.origin)
      } catch {
        return
      }
      if (!GATED.some((p) => href.pathname === p || href.pathname.startsWith(p + '/'))) return
      e.preventDefault()
      e.stopPropagation()
      window.dispatchEvent(new CustomEvent('demo:navigate', { detail: { path: href.pathname, href: href.href } }))
      setFlash('You are already at your destination — this is the whole site, no sign-in needed.')
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setFlash(''), 3500)
    }
    document.addEventListener('click', onClick, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      clearTimeout(timer.current)
    }
  }, [])

  return (
    <>
      {children}
      {flash && (
        <div className="fixed left-1/2 top-4 z-[60] w-[92%] max-w-md -translate-x-1/2 rounded-2xl bg-neutral-950 px-4 py-3 text-center text-xs font-medium text-white shadow-2xl dark:bg-white dark:text-neutral-950">
          {flash}
        </div>
      )}
    </>
  )
}