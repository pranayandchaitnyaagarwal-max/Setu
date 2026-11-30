'use client'

import { useState } from 'react'
import { useLanguage } from './language'

const memCache = new Map()

export function useRt() {
  const { lang } = useLanguage()
  const [, setVersion] = useState(0)

  const tr = (text) => {
    if (!text) return text
    if (lang === 'en') return text
    const cacheKey = lang + '::' + text
    if (memCache.has(cacheKey)) return memCache.get(cacheKey)
    try {
      const stored = localStorage.getItem('rt_' + cacheKey)
      if (stored) {
        memCache.set(cacheKey, stored)
        return stored
      }
    } catch { }
    if (typeof window !== 'undefined') {
      fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts: [text], tgt: lang }),
      })
        .then((r) => r.json())
        .then((d) => {
          const out = d.translations && d.translations[0] && d.translations[0] !== text ? d.translations[0] : text
          memCache.set(cacheKey, out)
          try { localStorage.setItem('rt_' + cacheKey, out) } catch { }
          setVersion((v) => v + 1)
        })
        .catch(() => { })
    }
    return text
  }

  return tr
}
