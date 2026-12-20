import type { MetadataRoute } from 'next'

// Client (seeker) app only. Professional / Listener / Admin portals are separate sites
// (future subdomains) and are intentionally excluded from the installed client app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'psycBridge',
    short_name: 'psycBridge',
    description: 'Private anonymous Talk Now support and verified mental health practitioners.',
    start_url: '/?source=pwa',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F6F8FA',
    theme_color: '#0F5257',
    categories: ['health', 'medical', 'lifestyle'],
    icons: [
      { src: '/icon-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png', purpose: 'any' },
    ],
    shortcuts: [
      {
        name: 'Talk Anonymously',
        short_name: 'Talk Now',
        url: '/seeker',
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
