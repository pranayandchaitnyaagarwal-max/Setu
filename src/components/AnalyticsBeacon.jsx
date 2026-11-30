'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

// Privacy-friendly analytics beacon. Sends only the current page path to
// /api/analytics. No cookies, no IP logging, no identifiers — nothing that can
// be used to track a specific person.
export default function AnalyticsBeacon() {
  const pathname = usePathname()
  const last = useRef(null)

  useEffect(() => {
    if (!pathname || pathname === last.current) return
    last.current = pathname
    try {
      fetch('/api/analytics', {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: pathname }),
      }).catch(() => {})
    } catch { }
  }, [pathname])

  return null
}