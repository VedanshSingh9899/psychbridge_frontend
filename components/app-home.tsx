'use client'

import { useEffect, useLayoutEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  Building2,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Download,
  HeartHandshake,
  Home,
  Loader2,
  LockKeyhole,
  Menu,
  MessageCircle,
  PhoneCall,
  ShieldCheck,
  Smartphone,
  Video,
  X,
} from 'lucide-react'
import { seekerApi, SeekerApiError, type SeekerProfile } from '@/lib/seeker-api'
import {
  clearSeekerPrivateCache,
  readSeekerProfileCache,
  reconcileSeekerProfile,
  subscribeSeekerCacheEvents,
  touchSeekerProfileEtag,
} from '@/lib/seeker-local-cache'
import SiteLegalFooter from '@/components/site-legal-footer'

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

const HOW_IT_WORKS_STEPS = [
  {
    num: '01',
    title: 'One Tap to Begin',
    desc: 'Choose an alias. Zero login, no real name required.',
    circleBg: 'bg-[#F4EFFC]',
    circleRing: 'ring-[#E2D8F5]',
    numColor: 'text-[#3F3163]',
  },
  {
    num: '02',
    title: 'Human in ~3 Minutes',
    desc: 'Instant connection to a supervised, empathetic listener or clinician.',
    circleBg: 'bg-[#E7DDF9]',
    circleRing: 'ring-[#D0C1EE]',
    numColor: 'text-[#352659]',
  },
  {
    num: '03',
    title: '8–10 Min Free Chat',
    desc: 'Emotion first, data later. No forced questionnaires or paywall.',
    circleBg: 'bg-[#DFD4F6]',
    circleRing: 'ring-[#C5B4E9]',
    numColor: 'text-[#2E2050]',
  },
  {
    num: '04',
    title: 'Care That Fits You',
    desc: 'Stay anonymous or book Online, Offline, or At Home psychologists.',
    circleBg: 'bg-[#EFE5F8]',
    circleRing: 'ring-[#DBC7EE]',
    numColor: 'text-[#3B2B60]',
  },
] as const

const TRUST_POINTS = [
  'One-tap talk',
  'Emotion first, data later',
  'End-to-end encrypted',
  'No paywall on first cry',
]

export default function AppHome() {
  const router = useRouter()
  const [redirecting, setRedirecting] = useState(false)
  const [seeker, setSeeker] = useState<SeekerProfile | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)

  // Pre-paint local hydration so reload renders cached basic session immediately with zero flash
  useIsomorphicLayoutEffect(() => {
    setIsStandalone(
      window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true,
    )

    const cached = readSeekerProfileCache()
    if (!cached?.data) return

    setSeeker(cached.data)
    const params = new URLSearchParams(window.location.search)
    const stayOnHome = params.get('portal') === '1' || params.get('home') === '1'
    if (!stayOnHome) {
      setRedirecting(true)
      router.replace('/seeker')
    }
  }, [router])

  useEffect(() => {
    let cancelled = false
    const params = new URLSearchParams(window.location.search)
    const stayOnHome = params.get('portal') === '1' || params.get('home') === '1'
    const cached = readSeekerProfileCache()

    // If cached seeker already triggered redirect to /seeker, let /seeker run revalidation once
    if (cached?.data && !stayOnHome) {
      return
    }

    async function revalidateUserSession() {
      try {
        const res = await seekerApi.getMeConditional(cached?.etag)
        if (cancelled) return

        if (res.status === 'not_modified') {
          touchSeekerProfileEtag(res.etag)
          return
        }

        const diff = reconcileSeekerProfile(res.data, res.etag)
        if (!cached?.data || diff.changed) {
          setSeeker(diff.value)
        }
        if (!stayOnHome && diff.value) {
          setRedirecting(true)
          router.replace('/seeker')
        }
      } catch (e) {
        if (cancelled) return
        if (e instanceof SeekerApiError && (e.status === 401 || e.status === 403)) {
          clearSeekerPrivateCache()
          setSeeker(null)
          setRedirecting(false)
        }
      }
    }

    void revalidateUserSession()
    const unsubscribe = subscribeSeekerCacheEvents({
      onSignedOut: () => {
        if (!cancelled) {
          setSeeker(null)
          setRedirecting(false)
        }
      },
      onProfileUpdated: (profile) => {
        if (!cancelled) setSeeker(profile)
      },
    })

    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [router])

  useEffect(() => {
    if (!mobileMenuOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [mobileMenuOpen])

  function openInstallGuide() {
    setMobileMenuOpen(false)
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('pb:open-install-pwa'))
    }
  }

  if (redirecting) {
    return (
      <div className="min-h-dvh lavender-paper-bg text-[#231B38] grid place-items-center px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <img
            src="/psycbridge-logo.png"
            alt="psycBridge"
            width={44}
            height={44}
            className="size-11 rounded-2xl object-cover shadow-sm ring-1 ring-[#E5DFF2]"
          />
          <div className="flex items-center gap-2 text-sm font-medium text-[#52496B]">
            <Loader2 className="size-4 animate-spin text-[#584787]" />
            <span>Opening your quiet space…</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-dvh lavender-paper-bg text-[#231B38] flex flex-col">
      {/* Top 24x7 Crisis Helpline Bar (Desktop + Mobile) */}
      <div className="border-b border-[#DFD6F1] bg-[#EDE7F8] px-3 py-1 text-center text-[11px] sm:text-xs font-medium text-[#362857]">
        <a
          href="tel:14416"
          className="inline-flex min-h-10 items-center justify-center gap-1.5 py-1 leading-snug text-[#362857] hover:text-[#231B38] no-underline"
        >
          <PhoneCall className="size-3.5 shrink-0 text-[#584787]" />
          <span>
            In crisis? Call <strong className="font-semibold underline decoration-[#9B8AC4] underline-offset-2 whitespace-nowrap">Tele-MANAS 24×7 (14416)</strong>
          </span>
        </a>
      </div>

      {/* Editorial Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-[#E6E0F3]/90 bg-[#F8F6FC]/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-15 sm:min-h-17 max-w-6xl items-center justify-between gap-2 sm:gap-3 px-3.5 sm:px-6 lg:px-8 py-2">
          <Link href="/" className="flex min-h-11 items-center gap-2 sm:gap-2.5 text-[#231B38] no-underline min-w-0">
            <img
              src="/psycbridge-logo.png"
              alt="psycBridge"
              width={36}
              height={36}
              className="size-9 shrink-0 rounded-xl object-cover shadow-xs ring-1 ring-[#DDD4F0]"
            />
            <span className="min-w-0">
              <strong className="block text-[15px] sm:text-base font-semibold tracking-tight leading-tight text-[#231B38]">
                psycBridge
              </strong>
              <span className="hidden min-[380px]:block truncate text-[10.5px] sm:text-[11px] text-[#6B6285]">
                Clinical Support &amp; Private Care
              </span>
            </span>
          </Link>

          {/* Desktop Center Anchor Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-[13px] font-medium text-[#52496B]"
          >
            <Link href="/seeker" className="hover:text-[#584787] transition-colors no-underline">
              Talk Now (Anonymous)
            </Link>
            <span aria-hidden="true" className="text-[#C7BBE2]">·</span>
            <a href="#how-it-works" className="hover:text-[#584787] transition-colors no-underline">
              How It Works
            </a>
            <span aria-hidden="true" className="text-[#C7BBE2]">·</span>
            <a href="#privacy-ethics" className="hover:text-[#584787] transition-colors no-underline">
              Privacy &amp; Ethics
            </a>
          </nav>

          {/* Desktop Right Actions */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {!isStandalone && (
              <button
                type="button"
                onClick={openInstallGuide}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DDD4F0] bg-[#F3EFFB] px-3 text-xs font-medium text-[#4D3C7A] transition-colors hover:bg-[#EAE2F9]"
              >
                <Download className="size-3.5" />
                Install App
              </button>
            )}
            {seeker ? (
              <Link
                href="/seeker"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#584787] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#473772] no-underline"
              >
                <span className="max-w-[140px] truncate">Open Portal ({seeker.displayAlias})</span>
                <ArrowRight className="size-3.5" />
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-10 items-center justify-center rounded-xl border border-[#CFC4E6] bg-white px-4 text-xs font-semibold text-[#231B38] shadow-2xs transition-colors hover:border-[#584787] hover:bg-[#F5F1FC] no-underline"
              >
                Sign In
              </Link>
            )}
          </div>

          {/* Mobile Right Controls (44px+ touch targets) */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="grid size-11 place-items-center rounded-xl border border-[#E5DFF2] bg-white/95 text-[#3B2D5C] hover:bg-[#F2EEFA]"
            >
              {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
            <Link
              href="/seeker"
              className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-xl border border-[#584787] bg-white px-3.5 text-xs font-semibold text-[#4D3C7A] shadow-2xs hover:bg-[#F2EEFA] no-underline"
            >
              {seeker ? 'Portal' : 'Talk Now'}
            </Link>
          </div>
        </div>

        {/* Mobile Slide-Down Drawer */}
        {mobileMenuOpen && (
          <div className="relative z-30 border-t border-[#E6E0F3] bg-white px-4 py-4 shadow-xl md:hidden">
            <nav className="flex flex-col gap-1 text-sm font-medium text-[#231B38]" aria-label="Mobile menu">
              <Link
                href="/seeker"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-11 items-center justify-between rounded-xl px-3 py-2.5 hover:bg-[#F3EFFB] no-underline text-[#231B38]"
              >
                <span>Talk Now (Anonymous)</span>
                <ArrowRight className="size-4 text-[#584787]" />
              </Link>
              <Link
                href="/seeker?tab=book"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-11 items-center justify-between rounded-xl px-3 py-2.5 hover:bg-[#F3EFFB] no-underline text-[#231B38]"
              >
                <span>Book a Psychologist</span>
                <ArrowRight className="size-4 text-[#584787]" />
              </Link>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-11 items-center rounded-xl px-3 py-2.5 hover:bg-[#F3EFFB] no-underline text-[#52496B]"
              >
                How It Works
              </a>
              <a
                href="#privacy-ethics"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-11 items-center rounded-xl px-3 py-2.5 hover:bg-[#F3EFFB] no-underline text-[#52496B]"
              >
                Privacy &amp; Ethics
              </a>
              <div className="my-2 border-t border-[#ECE7F6]" />
              <div className="flex flex-col gap-2 pt-1">
                {!seeker && (
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#CFC4E6] bg-white text-sm font-semibold text-[#231B38] no-underline"
                  >
                    Sign In
                  </Link>
                )}
                {!isStandalone && (
                  <button
                    type="button"
                    onClick={openInstallGuide}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#F2EEFA] text-sm font-semibold text-[#4D3C7A]"
                  >
                    <Download className="size-4" />
                    Install psycBridge Web App
                  </button>
                )}
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Full-screen backdrop beneath sticky header when mobile drawer is open */}
      {mobileMenuOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-20 bg-[#231B38]/35 backdrop-blur-[1px] md:hidden"
        />
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8">
        {/* Signed-in continuity banner */}
        {seeker && (
          <section className="mt-5 rounded-2xl border border-[#C6EBD9] bg-[#ECFDF5]/90 px-4 py-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#065F46]">
              <CheckCircle2 className="size-4 text-[#059669]" />
              <span>Signed in as {seeker.displayAlias}</span>
            </div>
            <Link
              href="/seeker"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#059669] px-3.5 text-xs font-semibold text-white hover:bg-[#047857] no-underline"
            >
              <HeartHandshake className="size-3.5" />
              Continue to Client Portal →
            </Link>
          </section>
        )}

        {/* HERO SECTION — Editorial 2-col on Desktop, Stacked Warm App Card on Mobile */}
        <section className="pt-5 pb-10 sm:pt-9 sm:pb-14 lg:pt-12 lg:pb-16">
          <div className="grid items-center gap-6 sm:gap-8 lg:grid-cols-[1.02fr_1fr] lg:gap-12">
            {/* Editorial Watercolor Illustration */}
            <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
              <div className="relative overflow-hidden rounded-2xl sm:rounded-[26px] border border-[#E5DFF2] bg-white shadow-[0_14px_38px_rgba(59,45,92,0.09)]">
                <img
                  src="/hero-counseling.webp"
                  alt="Compassionate therapist listening warmly to a client in a sunlit private room"
                  width={768}
                  height={584}
                  fetchPriority="high"
                  decoding="async"
                  className="block w-full aspect-[16/11] sm:aspect-[4/3] object-cover object-center"
                />
                {/* Gentle subtle lavender veil along outer edges for seamless integration */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-2xl sm:rounded-[26px] ring-1 ring-inset ring-white/40"
                />
              </div>
            </div>

            {/* Editorial Copy + Brush Highlight + Primary CTA */}
            <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
              <h1 className="font-editorial text-[28px] leading-[1.15] font-semibold tracking-[-0.015em] text-[#231B38] sm:text-4xl lg:text-[44px] lg:leading-[1.12]">
                Private support when you need it.
                <br />
                Verified clinicians you can trust.
              </h1>

              {/* Painterly slight-lavender brushstroke callout */}
              <div className="mt-4 sm:mt-5">
                <span className="lavender-brush-ribbon px-4 py-1.5 text-[13px] sm:text-[14.5px] font-medium leading-snug text-[#37275E]">
                  <span className="sm:hidden">Privacy so deep, even family doesn&apos;t know.</span>
                  <span className="hidden sm:inline">
                    Privacy so deep, even family doesn&apos;t know if you don&apos;t want them to.
                  </span>
                </span>
              </div>

              <p className="mt-4 max-w-lg text-sm sm:text-[15px] leading-relaxed text-[#52496B]">
                No forced forms, no judgment, zero sign-up required. Talk anonymously with a supervised
                listener in minutes, or book private Online, Offline, and At Home sessions with verified
                Indian psychologists.
              </p>

              {/* Primary CTA + Curved Editorial Doodle Arrow */}
              <div className="mt-6 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row sm:items-center lg:mt-7">
                <div className="relative flex w-full items-center justify-center sm:w-auto">
                  <Link
                    href="/seeker"
                    className="inline-flex min-h-12.5 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#584787] px-4 sm:px-6 py-3 text-center text-[13.5px] sm:text-[14.5px] font-semibold leading-snug text-white shadow-[0_8px_22px_rgba(88,71,135,0.28)] transition-all hover:-translate-y-0.5 hover:bg-[#473772] active:translate-y-0 no-underline"
                  >
                    <MessageCircle className="size-4.5 shrink-0" />
                    <span>Start Anonymous Talk Now (Free)</span>
                  </Link>

                  {/* Delicate hand-drawn curved arrow pointing to CTA on desktop */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 46 38"
                    fill="none"
                    className="ml-3 hidden h-9 w-11 shrink-0 text-[#6F5E9E] lg:block"
                  >
                    <path
                      d="M40 4C37 18 26 27 8 28"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                    <path
                      d="M15 22.5L7.5 28.2L15.5 33.5"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </div>

              {/* Secondary Quick Actions (Book Psychologist & Sign In) */}
              <div className="mt-3.5 grid w-full grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:w-auto sm:flex-wrap items-center justify-center gap-2.5 lg:justify-start">
                <Link
                  href="/seeker?tab=book"
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#D4C6EE] bg-white/90 px-4 py-2 text-xs font-semibold text-[#4D3C7A] transition-colors hover:bg-[#F2EEFA] no-underline"
                >
                  <CalendarCheck2 className="size-3.5 shrink-0" />
                  Book Psychologist
                </Link>
                {!seeker && (
                  <Link
                    href="/login"
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E5DFF2] bg-white/75 px-4 py-2 text-xs font-medium text-[#52496B] transition-colors hover:border-[#CFC4E6] hover:text-[#231B38] no-underline"
                  >
                    Sign In <ArrowRight className="size-3.5 shrink-0" />
                  </Link>
                )}
              </div>

              {/* Inline Trust Checklist */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-[#E6E0F3] pt-4 text-[11.5px] sm:text-xs text-[#52496B] lg:justify-start">
                {TRUST_POINTS.map((point) => (
                  <span key={point} className="inline-flex items-center gap-1.5">
                    <Check className="size-3.5 text-[#584787]" strokeWidth={2.4} />
                    <span>{point}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS SECTION — Desktop Horizontal Stepper + Mobile Zig-Zag Path */}
        <section
          id="how-it-works"
          className="scroll-mt-20 border-t border-[#E6E0F3] py-10 sm:py-14"
        >
          <div className="text-center">
            <h2 className="font-editorial text-2xl sm:text-[32px] font-semibold tracking-tight text-[#231B38]">
              How It Works — Simple &amp; Gentle
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-[#6B6285]">
              Zero bureaucracy. Designed so reaching out feels effortless on mobile or desktop.
            </p>
          </div>

          {/* DESKTOP HORIZONTAL 4-STEP FLOW WITH CURVED DASHED ARROWS */}
          <div className="relative mt-10 hidden md:block">
            <div className="grid grid-cols-4 gap-6">
              {HOW_IT_WORKS_STEPS.map((item, idx) => (
                <div key={item.num} className="relative flex flex-col items-center text-center">
                  {/* Curved dashed SVG connector arcing to the next circle */}
                  {idx < HOW_IT_WORKS_STEPS.length - 1 && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 130 34"
                      fill="none"
                      className="pointer-events-none absolute top-5 left-[calc(50%+44px)] w-[calc(100%-64px)] text-[#A999CC]"
                    >
                      {idx % 2 === 0 ? (
                        <>
                          <path
                            d="M4 22 C 36 4, 88 4, 120 19"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeDasharray="5 5"
                            strokeLinecap="round"
                          />
                          <path
                            d="M113 12.5 L121.5 19.5 L112 23.5"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </>
                      ) : (
                        <>
                          <path
                            d="M4 12 C 36 28, 88 28, 120 14"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeDasharray="5 5"
                            strokeLinecap="round"
                          />
                          <path
                            d="M112 10.5 L121.5 13.5 L114 21"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </>
                      )}
                    </svg>
                  )}

                  {/* Double-ring pastel lavender medallion */}
                  <div
                    className={`grid size-19 place-items-center rounded-full ${item.circleBg} ring-1 ${item.circleRing} p-1.5 shadow-[0_6px_18px_rgba(88,71,135,0.08)]`}
                  >
                    <div className="grid size-full place-items-center rounded-full border border-white/80">
                      <span className={`font-editorial text-2xl font-semibold ${item.numColor}`}>
                        {item.num}
                      </span>
                    </div>
                  </div>

                  <h3 className="mt-4 text-sm font-semibold text-[#231B38]">{item.title}</h3>
                  <p className="mt-1.5 max-w-[210px] text-xs leading-relaxed text-[#5F5678]">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* MOBILE WINDING ZIG-ZAG STEPPER (matches phone mockup!) */}
          <div className="mt-7 space-y-1 md:hidden">
            {HOW_IT_WORKS_STEPS.map((item, idx) => {
              const alignRight = idx % 2 === 1
              return (
                <div key={item.num}>
                  <div
                    className={`flex items-center gap-3.5 ${
                      alignRight ? 'flex-row-reverse text-right pl-6' : 'flex-row text-left pr-6'
                    }`}
                  >
                    <div
                      className={`grid size-13 shrink-0 place-items-center rounded-full ${item.circleBg} ring-1 ${item.circleRing} p-1 shadow-xs`}
                    >
                      <div className="grid size-full place-items-center rounded-full border border-white/80">
                        <span className={`font-editorial text-lg font-semibold ${item.numColor}`}>
                          {item.num}
                        </span>
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[13.5px] font-semibold text-[#231B38]">{item.title}</h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#5F5678]">{item.desc}</p>
                    </div>
                  </div>

                  {idx < HOW_IT_WORKS_STEPS.length - 1 && (
                    <div className="flex justify-center py-0.5">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 180 34"
                        fill="none"
                        className="h-7 w-44 text-[#A999CC]"
                      >
                        {idx % 2 === 0 ? (
                          <>
                            <path
                              d="M26 3 C 42 22, 128 12, 152 29"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeDasharray="4 4"
                              strokeLinecap="round"
                            />
                            <path
                              d="M145 23.5 L153.5 30 L144.5 32.5"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </>
                        ) : (
                          <>
                            <path
                              d="M154 3 C 138 22, 52 12, 28 29"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeDasharray="4 4"
                              strokeLinecap="round"
                            />
                            <path
                              d="M35 23.5 L26.5 30 L35.5 32.5"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </>
                        )}
                      </svg>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* CARE OPTIONS + PRIVACY & ETHICS + MOBILE PWA SECTION */}
        <section id="privacy-ethics" className="scroll-mt-20 pb-12 sm:pb-16">
          <div className="grid gap-5 md:grid-cols-2">
            {/* Care Modes Card */}
            <article className="flex flex-col justify-between rounded-2xl border border-[#E5DFF2] bg-white/95 p-5 sm:p-7 shadow-[0_4px_20px_rgba(35,27,56,0.04)]">
              <div>
                <p className="font-pro-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#584787]">
                  Flexible Care Modes
                </p>
                <h2 className="font-editorial mt-1.5 text-xl sm:text-2xl font-semibold text-[#231B38]">
                  Start anonymously. Step up when ready.
                </h2>
                <p className="mt-2 text-xs sm:text-[13.5px] leading-relaxed text-[#52496B]">
                  Begin with a free anonymous conversation, or schedule a structured consultation
                  with verified psychologists across three focused service modes.
                </p>
                <div className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2">
                  <div className="rounded-xl border border-[#E6E0F3] bg-[#F8F6FC] px-1.5 py-2.5 sm:p-2.5 text-center">
                    <Video className="mx-auto size-4 text-[#584787]" />
                    <strong className="mt-1.5 block text-xs font-semibold text-[#231B38]">Online</strong>
                    <span className="block text-[10.5px] leading-tight text-[#6B6285]">In-app video</span>
                  </div>
                  <div className="rounded-xl border border-[#E6E0F3] bg-[#F8F6FC] px-1.5 py-2.5 sm:p-2.5 text-center">
                    <Building2 className="mx-auto size-4 text-[#584787]" />
                    <strong className="mt-1.5 block text-xs font-semibold text-[#231B38]">Offline</strong>
                    <span className="block text-[10.5px] leading-tight text-[#6B6285]">Private clinic</span>
                  </div>
                  <div className="rounded-xl border border-[#F5E0A3] bg-[#FFFBEB]/85 px-1.5 py-2.5 sm:p-2.5 text-center">
                    <Home className="mx-auto size-4 text-[#B45309]" />
                    <strong className="mt-1.5 block text-xs font-semibold text-[#78350F]">At Home</strong>
                    <span className="block text-[10.5px] leading-tight text-[#92400E]">Gold Premium</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#ECE7F6] pt-4 text-xs">
                <Link
                  href="/seeker?tab=book"
                  className="inline-flex min-h-10 items-center gap-1.5 font-semibold text-[#584787] hover:underline no-underline"
                >
                  Explore Verified Psychologists <ArrowRight className="size-3.5 shrink-0" />
                </Link>
                <Link
                  href="/seeker"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#F2EEFA] px-3.5 font-semibold text-[#4D3C7A] hover:bg-[#E7DDF9] no-underline"
                >
                  Talk Free Now
                </Link>
              </div>
            </article>

            {/* Privacy, Ethics & Installable WebApp Card */}
            <article className="flex flex-col justify-between rounded-2xl border border-[#E5DFF2] bg-white/95 p-5 sm:p-7 shadow-[0_4px_20px_rgba(35,27,56,0.04)]">
              <div>
                <p className="font-pro-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#584787]">
                  Privacy, Ethics &amp; Web App
                </p>
                <h2 className="font-editorial mt-1.5 text-xl sm:text-2xl font-semibold text-[#231B38]">
                  Built for deep discretion on every screen.
                </h2>
                <ul className="mt-3.5 space-y-2.5 text-xs sm:text-[13px] text-[#52496B]">
                  <li className="flex items-start gap-2.5">
                    <LockKeyhole className="mt-0.5 size-4 shrink-0 text-[#584787]" />
                    <span>
                      <strong className="text-[#231B38]">AES-256-GCM encryption &amp; 48h auto-purge</strong>{' '}
                      for anonymous chats — nothing lingers unless you choose to save it.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#059669]" />
                    <span>
                      <strong className="text-[#231B38]">MHCA 2017 &amp; DPDP Act 2023 aligned</strong>{' '}
                      with instant Tele-MANAS (14416) SOS escalation whenever needed.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Smartphone className="mt-0.5 size-4 shrink-0 text-[#584787]" />
                    <span>
                      <strong className="text-[#231B38]">Mobile Web + Installable PWA WebApp</strong> — use
                      instantly in your browser or install on Android, iPhone, or desktop for stealth
                      one-tap access.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#ECE7F6] pt-4 text-xs">
                {!isStandalone ? (
                  <button
                    type="button"
                    onClick={openInstallGuide}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#584787] px-3.5 py-2 font-semibold text-white transition-colors hover:bg-[#473772]"
                  >
                    <Download className="size-3.5 shrink-0" />
                    Install Mobile / Desktop App
                  </button>
                ) : (
                  <span className="inline-flex min-h-10 items-center gap-1.5 font-semibold text-[#059669]">
                    <CheckCircle2 className="size-3.5" /> Running as Installed Web App
                  </span>
                )}
                <a
                  href="tel:14416"
                  className="inline-flex min-h-10 items-center font-pro-mono text-[11px] font-semibold text-[#4D3C7A] hover:underline no-underline"
                >
                  SOS · 14416
                </a>
              </div>
            </article>
          </div>
        </section>
      </main>

      {/* Full Editorial Legal & Crisis Footer (from Webpage Landing page Bottom.docx) */}
      <SiteLegalFooter
        showInstallButton={!isStandalone}
        onInstallClick={openInstallGuide}
      />
    </div>
  )
}
