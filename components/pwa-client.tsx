'use client'

import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Download, PhoneCall, Share, Smartphone, WifiOff, X } from 'lucide-react'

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

function isIosSafariDevice() {
  if (typeof window === 'undefined') return false
  const ua = window.navigator.userAgent
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1)
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|Chrome/.test(ua)
  return isIos && isSafari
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
  const [standalone, setStandalone] = useState(false)
  const [iosSafari, setIosSafari] = useState(false)
  const [showInstallModal, setShowInstallModal] = useState(false)
  const [isOffline, setIsOffline] = useState(false)

  // Register Service Worker on client origins (network-first navigation, safe for web & PWA)
  useEffect(() => {
    if (typeof window === 'undefined') return
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {})
    }
  }, [])

  // Enforce client-only isolation when launched inside the installed PWA
  useEffect(() => {
    if (!pathname || !isStandaloneMode()) return
    if (isOtherPortalPath(pathname)) {
      router.replace('/')
    }
  }, [pathname, router])

  // Track online/offline connectivity
  useEffect(() => {
    if (typeof window === 'undefined') return
    setIsOffline(!navigator.onLine)
    const onOffline = () => setIsOffline(true)
    const onOnline = () => setIsOffline(false)
    window.addEventListener('offline', onOffline)
    window.addEventListener('online', onOnline)
    return () => {
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('online', onOnline)
    }
  }, [])

  // Detect standalone, iOS Safari, beforeinstallprompt, and manual trigger events
  useEffect(() => {
    if (typeof window === 'undefined') return
    const isApp = isStandaloneMode()
    setStandalone(isApp)
    setIosSafari(!isApp && isIosSafariDevice())

    if (!isApp) {
      try {
        if (sessionStorage.getItem('pb_pwa_dismissed') === '1') {
          setDismissed(true)
        }
      } catch {
        /* ignore */
      }
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setDeferredPrompt(null)
      setStandalone(true)
      setShowInstallModal(false)
    }
    const onOpenInstallTrigger = () => {
      if (isStandaloneMode()) return
      setDismissed(false)
      setShowInstallModal(true)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    window.addEventListener('pb:open-install-pwa', onOpenInstallTrigger)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
      window.removeEventListener('pb:open-install-pwa', onOpenInstallTrigger)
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
        setShowInstallModal(false)
      }
    } catch {
      /* ignore */
    } finally {
      setInstalling(false)
    }
  }

  function handleDismiss() {
    setDismissed(true)
    setShowInstallModal(false)
    try {
      sessionStorage.setItem('pb_pwa_dismissed', '1')
    } catch {
      /* ignore */
    }
  }

  // Lock scroll & support Escape while install sheet is open
  useEffect(() => {
    if (!showInstallModal) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowInstallModal(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [showInstallModal])

  const blockedRoute = isOtherPortalPath(pathname) || Boolean(pathname && pathname.startsWith('/video-call'))
  const onSeekerPortal = Boolean(pathname && pathname.startsWith('/seeker'))

  // Never float over mobile bottom-nav CTAs on /seeker (Install is accessible from header/menu instead)
  const showFloatingBanner =
    !standalone && !dismissed && !blockedRoute && !showInstallModal && (Boolean(deferredPrompt) || iosSafari)

  return (
    <>
      {/* Gentle offline banner for mobile web & installed PWA */}
      {isOffline && !blockedRoute && (
        <div
          role="status"
          className="sticky top-0 z-50 flex flex-wrap items-center justify-center gap-2 border-b border-[#D4C6EE] bg-[#EDE7F8] px-3 py-2 text-xs text-[#2E2448]"
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <WifiOff className="size-3.5 text-[#584787]" />
            You are offline — reconnect to start live chat or bookings.
          </span>
          <a
            href="tel:14416"
            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 font-semibold text-[#4D3C7A] ring-1 ring-[#D4C6EE] no-underline"
          >
            <PhoneCall className="size-3" /> Tele-MANAS 14416
          </a>
        </div>
      )}

      {/* Non-intrusive Install WebApp / PWA banner (hidden on mobile /seeker so it never covers CTAs or bottom nav) */}
      {showFloatingBanner && (
        <div
          className={`${onSeekerPortal ? 'hidden md:block' : 'block'} fixed bottom-3 left-3 right-3 z-40 mx-auto max-w-md rounded-2xl border border-[#DDD4F0] bg-white/97 p-3 shadow-[0_10px_30px_rgba(35,27,56,0.14)] backdrop-blur-md pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:bottom-4 sm:left-auto sm:right-4 sm:w-96 sm:pb-3`}
          role="region"
          aria-label="Install psycBridge web app"
        >
          <div className="flex items-center gap-2.5 sm:gap-3">
            <img
              src="/icon-192x192.png"
              alt="psycBridge"
              width={38}
              height={38}
              className="size-9.5 shrink-0 rounded-xl object-cover ring-1 ring-[#E5DFF2]"
            />
            <div className="min-w-0 flex-1">
              <strong className="block text-xs font-semibold leading-snug text-[#231B38]">
                psycBridge App
              </strong>
              <span className="block text-[11px] leading-snug text-[#6B6285]">
                {deferredPrompt ? 'Quick one-tap access' : 'Add to Home Screen'}
              </span>
            </div>
            {deferredPrompt ? (
              <button
                type="button"
                onClick={() => void handleInstall()}
                disabled={installing}
                className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#584787] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#473772] disabled:opacity-60"
              >
                <Download className="size-3.5" />
                {installing ? 'Installing…' : 'Install'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowInstallModal(true)}
                className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#584787] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#473772]"
              >
                <Share className="size-3.5" />
                Add App
              </button>
            )}
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss install prompt"
              className="grid size-10 shrink-0 place-items-center rounded-xl text-[#766E8F] transition-colors hover:bg-[#F2EEFA] hover:text-[#231B38]"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      {/* Manual Install / PWA Guide Sheet (triggered from "Install App" button or iOS Safari guide) */}
      {showInstallModal && !standalone && !blockedRoute && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#231B38]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install psycBridge Web App"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowInstallModal(false)
          }}
        >
          <div className="w-full max-w-md rounded-t-3xl border border-[#E5DFF2] bg-white p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/icon-192x192.png"
                  alt="psycBridge"
                  width={44}
                  height={44}
                  className="size-11 rounded-xl object-cover ring-1 ring-[#E5DFF2]"
                />
                <div>
                  <h2 className="font-editorial text-lg font-semibold text-[#231B38]">
                    Get psycBridge as an App
                  </h2>
                  <p className="text-xs text-[#6B6285]">
                    Works on mobile web, Android, iPhone &amp; desktop PWA
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallModal(false)}
                aria-label="Close install instructions"
                className="grid size-10 shrink-0 place-items-center rounded-xl text-[#766E8F] hover:bg-[#F2EEFA] hover:text-[#231B38]"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs text-[#52496B]">
              {deferredPrompt ? (
                <>
                  <p className="leading-relaxed">
                    Install psycBridge directly to your device for full-screen stealth privacy,
                    instant one-tap Talk Now, and quick booking access.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleInstall()}
                    disabled={installing}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#584787] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#473772] disabled:opacity-60"
                  >
                    <Download className="size-4" />
                    {installing ? 'Installing App…' : 'Install psycBridge App'}
                  </button>
                </>
              ) : iosSafari ? (
                <ol className="space-y-2.5 rounded-xl border border-[#E5DFF2] bg-[#F8F6FC] p-4">
                  <li className="flex items-start gap-2.5">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#E4D9F7] font-pro-mono text-[11px] font-semibold text-[#3B2D5C]">
                      1
                    </span>
                    <span>
                      Tap the <strong className="text-[#231B38]">Share</strong> icon in Safari&apos;s
                      toolbar at the bottom of your screen.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#E4D9F7] font-pro-mono text-[11px] font-semibold text-[#3B2D5C]">
                      2
                    </span>
                    <span>
                      Scroll down and tap <strong className="text-[#231B38]">Add to Home Screen</strong>,
                      then tap <strong className="text-[#231B38]">Add</strong>.
                    </span>
                  </li>
                </ol>
              ) : (
                <div className="space-y-2.5 rounded-xl border border-[#E5DFF2] bg-[#F8F6FC] p-4">
                  <p className="flex items-center gap-2 font-semibold text-[#231B38]">
                    <Smartphone className="size-4 text-[#584787]" /> Install from your browser menu
                  </p>
                  <p className="leading-relaxed">
                    <strong>Android Chrome / Edge:</strong> Tap the browser menu (⋮) →{' '}
                    <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </p>
                  <p className="leading-relaxed">
                    <strong>iPhone / iPad Safari:</strong> Tap <strong>Share</strong> →{' '}
                    <strong>Add to Home Screen</strong>.
                  </p>
                  <p className="leading-relaxed">
                    <strong>Desktop Chrome / Edge:</strong> Click the install icon in the address bar
                    to launch psycBridge as a standalone web app.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
