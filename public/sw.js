// Sabka Adhikar service worker — minimal offline shell.
//
// Privacy note: the cache only stores app shell assets (the worker script
// itself) and an offline placeholder page. No analytics, no tracking, and no
// API responses (which can contain signed tokens) are ever cached.

const CACHE_NAME = 'sabka-adhikar-shell-v2'
const OFFLINE_URL = '/offline.html'

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.add(OFFLINE_URL)).then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

// Navigation requests: network-first, falling back to the offline page.
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => res)
        .catch(() => caches.match(OFFLINE_URL))
    )
    return
  }
  // Static-ish same-origin GETs: cache-first for speed, with background refresh.
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/favicon') || url.pathname === '/logo.png' || url.pathname === '/apple-touch-icon.png') {
    event.respondWith(
      caches.match(req).then((cached) => {
        const network = fetch(req).then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy))
          }
          return res
        }).catch(() => cached)
        return cached || network
      })
    )
  }
})