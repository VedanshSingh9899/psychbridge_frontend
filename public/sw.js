// psycBridge Client PWA Service Worker
// Enables installable WebApp on mobile & desktop, fast asset caching, and graceful offline fallback.
// Strictly skips /api/* (including OAuth redirects), Next.js internals, and separate portal routes.
const CACHE = 'psycbridge-v5'
const SHELL = [
  '/',
  '/login',
  '/seeker',
  '/offline.html',
  '/psycbridge-logo.png',
  '/icon-192x192.png',
  '/icon-512x512.png',
  '/hero-counseling.webp',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        Promise.allSettled(SHELL.map((url) => cache.add(url).catch(() => undefined))),
      )
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  // Never intercept API calls, Next.js build/HMR chunks, or isolated portals
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/_next/') ||
    url.pathname.startsWith('/professional') ||
    url.pathname.startsWith('/listener') ||
    url.pathname.startsWith('/admin')
  ) {
    return
  }

  // Network-first for HTML page navigations, with cached route & offline fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone()
            caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {})
          }
          return res
        })
        .catch(() =>
          caches
            .match(req)
            .then((cached) => cached || caches.match('/offline.html') || caches.match('/')),
        ),
    )
    return
  }

  // Stale-while-revalidate for static images & icons in /public
  if (
    req.destination === 'image' ||
    url.pathname.endsWith('.webp') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.ico')
  ) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const networkFetch = fetch(req)
          .then((res) => {
            if (res.ok && res.type === 'basic') {
              const copy = res.clone()
              caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {})
            }
            return res
          })
          .catch(() => cached)
        return cached || networkFetch
      }),
    )
  }
})
