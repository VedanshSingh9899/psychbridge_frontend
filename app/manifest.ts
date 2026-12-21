import type { MetadataRoute } from 'next'

// Client (seeker) web app & PWA only. Professional / Listener / Admin portals are separate sites
// (future subdomains) and are intentionally excluded from the installed client app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'psycBridge — Private Mental Health Support',
    short_name: 'psycBridge',
    description:
      'Private anonymous Talk Now support and verified Indian mental health clinicians — available on mobile web and as an installable web app.',
    start_url: '/?source=pwa',
    scope: '/',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui', 'browser'],
    orientation: 'any',
    background_color: '#F8F6FC',
    theme_color: '#584787',
    categories: ['health', 'medical', 'lifestyle'],
    icons: [
      { src: '/icon-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png', purpose: 'any' },
    ],
    shortcuts: [
      {
        name: 'Talk Anonymously (Free)',
        short_name: 'Talk Now',
        url: '/seeker',
        icons: [{ src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Book Psychologist',
        short_name: 'Book Session',
        url: '/seeker?tab=book',
        icons: [{ src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Sign In',
        short_name: 'Sign In',
        url: '/login',
        icons: [{ src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
      },
    ],
  }
}
