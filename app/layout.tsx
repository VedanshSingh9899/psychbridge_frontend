import type { Metadata, Viewport } from 'next'
import './globals.css'
import PwaClient from '@/components/pwa-client'

export const metadata: Metadata = {
  title: 'psycBridge — Clinical Support & Practitioner Network',
  description: 'Private anonymous Talk Now support and verified Indian mental health practitioner network.',
  applicationName: 'psycBridge',
  appleWebApp: { capable: true, title: 'psycBridge', statusBarStyle: 'default' },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/icon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/psycbridge-logo.png', sizes: '256x256', type: 'image/png' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#F6F8FA',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  userScalable: false,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Inter:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="font-pro-sans bg-[#F6F8FA] text-[#0A2540] antialiased">
        <PwaClient />
        {children}
      </body>
    </html>
  )
}
