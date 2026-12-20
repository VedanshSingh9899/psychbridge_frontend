// Minimal service worker: enables PWA installability + offline shell fallback for client routes.
// Strictly skips /api/* (including OAuth redirects) and separate portal routes.
const CACHE = 'psycbridge-v2'
const SHELL = ['/', '/login', '/psycbridge-logo.png', '/icon-192x192.png', '/icon-512x512.png']

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/_next/') ||
    url.pathname.startsWith('/professional') ||
    url.pathname.startsWith('/listener') ||
    url.pathname.startsWith('/admin')
  ) {
    return
  }
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match(req).then((r) => r || caches.match('/'))))
  }
})
