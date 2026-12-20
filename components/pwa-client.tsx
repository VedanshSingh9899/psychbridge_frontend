'use client'

import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Download, X } from 'lucide-react'

// Routes that belong to other portals (Professional / Listener / Admin).
// They are separate web links and must not be reachable inside the installed client app.
const OTHER_PORTALS = ['/professional', '/listener', '/admin']

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

function isStandaloneMode() {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function isOtherPortalPath(pathname: string | null) {
  if (!pathname) return false
  return OTHER_PORTALS.some((p) => pathname === p || pathname.startsWith(p + '/'))
}

export default function PwaClient() {
  const pathname = usePathname()
  const router = useRouter()
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const [installing, setInstalling] = useState(false)

  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
  }, [])

  useEffect(() => {
    if (!pathname || !isStandaloneMode()) return
    if (isOtherPortalPath(pathname)) {
      router.replace('/')
    }
  }, [pathname, router])

  useEffect(() => {
    if (typeof window === 'undefined' || isStandaloneMode()) return
    try {
      if (sessionStorage.getItem('pb_pwa_dismissed') === '1') {
        setDismissed(true)
      }
    } catch {
      /* ignore */
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setDeferredPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  async function handleInstall() {
    if (!deferredPrompt || installing) return
    setInstalling(true)
    try {
      await deferredPrompt.prompt()
      const choice = await deferredPrompt.userChoice
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null)
      }
    } catch {
      /* ignore */
    } finally {
      setInstalling(false)
    }
  }

  function handleDismiss() {
    setDismissed(true)
    try {
      sessionStorage.setItem('pb_pwa_dismissed', '1')
    } catch {
      /* ignore */
    }
  }

  // Only offer app install on client routes (never on /professional, /listener, /admin, or /video-call)
  const showBanner =
    Boolean(deferredPrompt) &&
    !dismissed &&
    !isOtherPortalPath(pathname) &&
    !(pathname && pathname.startsWith('/video-call'))

  if (!showBanner) return null

  const onSeekerPortal = Boolean(pathname && pathname.startsWith('/seeker'))

  return (
    <div
      className={`fixed left-3 right-3 z-40 mx-auto max-w-md rounded-xl border border-[#CBD5E1] bg-white/95 p-3 shadow-lg backdrop-blur-md sm:left-auto sm:right-4 sm:w-88 ${
        onSeekerPortal ? 'bottom-20 md:bottom-4' : 'bottom-4'
      }`}
      role="region"
      aria-label="Install psycBridge app"
    >
      <div className="flex items-center gap-3">
        <img
          src="/icon-192x192.png"
          alt="psycBridge"
          width={36}
          height={36}
          className="size-9 shrink-0 rounded-lg object-cover"
        />
        <div className="min-w-0 flex-1">
          <strong className="block truncate text-xs font-semibold text-[#0A2540]">Install psycBridge</strong>
          <span className="block truncate text-[11px] text-[#64748B]">Quick access on your home screen</span>
        </div>
        <button
          type="button"
          onClick={() => void handleInstall()}
          disabled={installing}
          className="inline-flex h-8.5 shrink-0 items-center gap-1.5 rounded-lg bg-[#0F5257] px-3 text-xs font-semibold text-white hover:bg-[#0B3F43] disabled:opacity-60"
        >
          <Download className="size-3.5" />
          {installing ? 'Installing…' : 'Install'}
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install prompt"
          className="rounded-md p-1 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0A2540]"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  )
}
