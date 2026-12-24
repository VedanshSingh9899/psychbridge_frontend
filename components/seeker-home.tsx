'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Download,
  ExternalLink,
  Headphones,
  HeartHandshake,
  Home,
  LockKeyhole,
  LogOut,
  MessageCircle,
  Pencil,
  PhoneCall,
  Play,
  ShieldCheck,
  Sparkles,
  UserRound,
  Video,
  Wind,
} from 'lucide-react'
import BookingFlow from '@/components/booking-flow'
import PaymentCheckoutModal from '@/components/payment-checkout-modal'
import { api, friendlyJoinError, getDeviceUuid } from '@/lib/api'
import {
  bookingApi,
  BookingApiError,
  type BookingItem,
  type PaymentOrder,
  type PaymentVerifyResult,
  type TalkAnonymouslyPlan,
} from '@/lib/booking-api'
import {
  getOAuthErrorMessage,
  resolveSeekerAvatarUrl,
  seekerApi,
  SeekerApiError,
  type SeekerProfile,
} from '@/lib/seeker-api'
import {
  clearSeekerPrivateCache,
  patchSeekerProfileCache,
  readPaymentConfigCache,
  readSeekerBookingsCache,
  readSeekerPrefsCache,
  readSeekerProfileCache,
  reconcilePaymentConfig,
  reconcileSeekerBookings,
  reconcileSeekerProfile,
  subscribeSeekerCacheEvents,
  touchPaymentConfigEtag,
  touchSeekerBookingsEtag,
  touchSeekerProfileEtag,
  upsertSeekerBookingCache,
  writeSeekerPrefsCache,
} from '@/lib/seeker-local-cache'

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

type PortalView = 'home' | 'book' | 'sessions' | 'resources'
type Step = 'idle' | 'joining' | 'triage' | 'queued' | 'sos' | 'chat' | 'done'

interface Msg {
  id?: string
  sender: string
  body: string
  created_at?: string
}

interface PastSession {
  id: string
  alias: string
  lang: 'hi' | 'en'
  endedAt: string
  helped?: boolean
}

const SOS_FALLBACK = [
  { name: 'Tele-MANAS (24x7 National Helpline)', phone: '14416' },
  { name: 'KIRAN Mental Health Helpline', phone: '1800-599-0019' },
]

const resources = [
  { title: '4-7-8 breathing grounding routine', meta: 'Guided pause · 4 min' },
  { title: 'Settling racing thoughts at night', meta: 'Audio · 8 min' },
  { title: 'Preparing for your first conversation', meta: 'Reflection · 3 min' },
]

export default function SeekerHome() {
  const [view, setView] = useState<PortalView>('home')
  const [step, setStep] = useState<Step>('idle')
  const [err, setErr] = useState('')
  const [lang, setLang] = useState<'hi' | 'en'>('hi')
  const [caseId, setCaseId] = useState<string | null>(null)
  const [alias, setAlias] = useState('QuietPine')
  const [position, setPosition] = useState(0)
  const [etaMin, setEtaMin] = useState(0)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [helplines, setHelplines] = useState<{ name: string; phone: string }[]>([])
  const [messages, setMessages] = useState<Msg[]>([])
  const [draft, setDraft] = useState('')
  const [voteMsg, setVoteMsg] = useState('')
  const [voted, setVoted] = useState(false)
  const [pastSessions, setPastSessions] = useState<PastSession[]>([])
  const [checkinNote, setCheckinNote] = useState('')
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [seeker, setSeeker] = useState<SeekerProfile | null>(null)
  const [avatarFailed, setAvatarFailed] = useState(false)
  const [authBanner, setAuthBanner] = useState('')
  const [editingAlias, setEditingAlias] = useState(false)
  const [aliasInput, setAliasInput] = useState('')
  const [savingAlias, setSavingAlias] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [bookings, setBookings] = useState<BookingItem[]>([])
  const [copiedBookingId, setCopiedBookingId] = useState<string | null>(null)
  const [talkPlans, setTalkPlans] = useState<TalkAnonymouslyPlan[]>([])
  const [activeTalkDurationMin, setActiveTalkDurationMin] = useState(10)
  const [activePaidPassLabel, setActivePaidPassLabel] = useState<string | null>(null)
  const [talkPayOrder, setTalkPayOrder] = useState<PaymentOrder | null>(null)
  const [talkPayPlan, setTalkPayPlan] = useState<TalkAnonymouslyPlan | null>(null)
  const [talkPayModalOpen, setTalkPayModalOpen] = useState(false)
  const [creatingTalkOrder, setCreatingTalkOrder] = useState<string | null>(null)
  const [repayBooking, setRepayBooking] = useState<BookingItem | null>(null)
  const [repayOrder, setRepayOrder] = useState<PaymentOrder | null>(null)
  const [isStandalone, setIsStandalone] = useState(false)
  const chatRef = useRef<HTMLDivElement>(null)

  const inFlow = step !== 'idle'

  function selectView(next: PortalView) {
    setView(next)
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href)
      if (next === 'home') url.searchParams.delete('tab')
      else url.searchParams.set('tab', next)
      window.history.replaceState({}, '', url.pathname + url.search)
    }
  }

  function selectLang(next: 'hi' | 'en') {
    setLang(next)
    writeSeekerPrefsCache({ lang: next })
  }

  // Pre-paint hydration from local cache so reload shows basic saved data immediately without flicker
  useIsomorphicLayoutEffect(() => {
    setIsStandalone(
      window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true,
    )

    try {
      const saved = JSON.parse(localStorage.getItem('pb_seeker_sessions') || '[]')
      if (Array.isArray(saved)) setPastSessions(saved)
    } catch {
      /* ignore */
    }

    const params = new URLSearchParams(window.location.search)
    const tabParam = params.get('tab')
    if (tabParam === 'book' || tabParam === 'sessions' || tabParam === 'resources') {
      setView(tabParam)
    } else {
      setView('home')
    }

    const prefs = readSeekerPrefsCache()
    if (prefs.lang === 'hi' || prefs.lang === 'en') {
      setLang(prefs.lang)
    }

    const cachedPayCfg = readPaymentConfigCache()
    if (cachedPayCfg?.data?.talkAnonymouslyPlans) {
      setTalkPlans(cachedPayCfg.data.talkAnonymouslyPlans)
    }

    const cachedProfile = readSeekerProfileCache()
    if (cachedProfile?.data) {
      setSeeker(cachedProfile.data)
      setAlias(cachedProfile.data.displayAlias)
      setAliasInput(cachedProfile.data.displayAlias)
      if (
        !prefs.lang &&
        cachedProfile.data.preferredLanguages?.length === 1 &&
        cachedProfile.data.preferredLanguages[0] === 'en'
      ) {
        setLang('en')
      }
      const cachedBookings = readSeekerBookingsCache(cachedProfile.data.accountId)
      if (cachedBookings?.data) {
        setBookings(cachedBookings.data)
      }
    }
  }, [])

  // Background ETag/304 revalidation + field/item-level diff merge (only touches changed state)
  useEffect(() => {
    const syncTabFromUrl = () => {
      const params = new URLSearchParams(window.location.search)
      const tabParam = params.get('tab')
      if (tabParam === 'book' || tabParam === 'sessions' || tabParam === 'resources') {
        setView(tabParam)
      } else {
        setView('home')
      }
    }
    window.addEventListener('popstate', syncTabFromUrl)

    const params = new URLSearchParams(window.location.search)
    const authParam = params.get('auth')
    const oauthErr = params.get('oauth_error')
    if (authParam === 'google_success') {
      setAuthBanner('Signed in with Google. Your alias and Talk Now sessions are synced.')
    } else if (oauthErr) {
      setErr(getOAuthErrorMessage(oauthErr))
    }
    if (authParam || oauthErr) {
      params.delete('auth')
      params.delete('oauth_error')
      const remaining = params.toString()
      window.history.replaceState({}, '', window.location.pathname + (remaining ? `?${remaining}` : ''))
    }

    let cancelled = false
    const prefs = readSeekerPrefsCache()
    const cachedPayCfg = readPaymentConfigCache()
    const cachedProfile = readSeekerProfileCache()

    async function syncBookings(accountId: string) {
      const cachedBookings = readSeekerBookingsCache(accountId)
      try {
        const res = await bookingApi.getMyBookingsConditional(cachedBookings?.etag)
        if (cancelled) return
        if (res.status === 'not_modified') {
          touchSeekerBookingsEtag(res.etag)
          return
        }
        const diff = reconcileSeekerBookings(res.data.items || [], res.etag, accountId)
        if (!cachedBookings || diff.changed) {
          setBookings(diff.value)
        }
      } catch (e) {
        if (cancelled) return
        if (e instanceof BookingApiError && (e.status === 401 || e.status === 403)) {
          setBookings([])
        }
      }
    }

    // 1. Revalidate public Talk Anonymously payment config
    void bookingApi
      .getPaymentConfigConditional(cachedPayCfg?.etag)
      .then((res) => {
        if (cancelled) return
        if (res.status === 'not_modified') {
          touchPaymentConfigEtag(res.etag)
          return
        }
        const diff = reconcilePaymentConfig(res.data, res.etag)
        if (!cachedPayCfg || diff.changedFields.includes('talkAnonymouslyPlans')) {
          setTalkPlans(diff.value.talkAnonymouslyPlans || [])
        }
      })
      .catch(() => {
        /* non-fatal — keep locally cached plans if available */
      })

    // 2. If we already know the cached signed-in account, revalidate bookings in parallel
    if (cachedProfile?.data?.accountId && authParam !== 'google_success') {
      void syncBookings(cachedProfile.data.accountId)
    }

    // 3. Revalidate seeker profile with ETag (`If-None-Match`)
    void seekerApi
      .getMeConditional(authParam === 'google_success' ? null : cachedProfile?.etag)
      .then((res) => {
        if (cancelled) return
        if (res.status === 'not_modified') {
          touchSeekerProfileEtag(res.etag)
          return
        }
        const diff = reconcileSeekerProfile(res.data, res.etag)
        if (!cachedProfile || diff.changed) {
          setSeeker(diff.value)
        }
        if (
          !cachedProfile ||
          diff.changedFields.includes('avatarPath') ||
          diff.changedFields.includes('avatarUrl') ||
          diff.changedFields.includes('hasAvatar')
        ) {
          setAvatarFailed(false)
        }
        if (!cachedProfile || diff.changedFields.includes('displayAlias')) {
          setAlias(diff.value.displayAlias)
          setAliasInput(diff.value.displayAlias)
        }
        if (
          !prefs.lang &&
          (!cachedProfile || diff.changedFields.includes('preferredLanguages')) &&
          diff.value.preferredLanguages?.length === 1 &&
          diff.value.preferredLanguages[0] === 'en'
        ) {
          setLang('en')
        }
        // Fetch bookings if we didn't already kick it off for this same accountId
        if (!cachedProfile?.data?.accountId || diff.accountSwitched || authParam === 'google_success') {
          if (diff.accountSwitched) setBookings([])
          void syncBookings(diff.value.accountId)
        }
      })
      .catch((e) => {
        if (cancelled) return
        if (e instanceof SeekerApiError && (e.status === 401 || e.status === 403)) {
          // Session expired / logged out on server -> purge cached private seeker data
          clearSeekerPrivateCache()
          if (cachedProfile?.data) {
            setSeeker(null)
            setBookings([])
            setAlias('QuietPine')
            setAliasInput('')
          }
        }
        // On transient network/offline errors, keep cached basic seeker data visible
      })

    const unsubscribe = subscribeSeekerCacheEvents({
      onSignedOut: () => {
        if (cancelled) return
        setSeeker(null)
        setBookings([])
        setAlias('QuietPine')
        setAliasInput('')
        setEditingAlias(false)
      },
      onProfileUpdated: (profile) => {
        if (cancelled) return
        setSeeker(profile)
        setAlias(profile.displayAlias)
      },
      onBookingsUpdated: (nextBookings) => {
        if (cancelled) return
        setBookings(nextBookings)
      },
    })

    return () => {
      cancelled = true
      window.removeEventListener('popstate', syncTabFromUrl)
      unsubscribe()
    }
  }, [])

  useEffect(() => {
    chatRef.current?.scrollTo(0, chatRef.current.scrollHeight)
  }, [messages, step])

  useEffect(() => {
    if (step !== 'queued' || !caseId) return
    let stop = false
    const tick = async () => {
      try {
        const s = await api.status(caseId)
        if (stop) return
        setPosition(s.position ?? 0)
        setEtaMin(s.eta_min ?? 0)
        if (s.session_id) {
          setSessionId(s.session_id)
          setStartedAt(Date.now())
          setStep('chat')
        }
      } catch (e) {
        if (!stop) setErr((e as Error).message)
      }
    }
    tick()
    const t = setInterval(tick, 3000)
    return () => {
      stop = true
      clearInterval(t)
    }
  }, [step, caseId])

  useEffect(() => {
    if (step !== 'chat' || !sessionId) return
    let stop = false
    const tick = async () => {
      try {
        const j = await api.getMessages(sessionId)
        if (!stop) {
          setMessages(j.messages || [])
          if (j.ended) {
            setStep('done')
          }
        }
      } catch {
        /* polling — ignore transient errors */
      }
    }
    tick()
    const t = setInterval(tick, 2000)
    return () => {
      stop = true
      clearInterval(t)
    }
  }, [step, sessionId])

  useEffect(() => {
    if (step !== 'chat') return
    const t = setInterval(() => setNow(Date.now()), 5000)
    return () => clearInterval(t)
  }, [step])

  const minsLeft = startedAt ? Math.max(0, activeTalkDurationMin - (now - startedAt) / 60000) : activeTalkDurationMin

  async function talkNow(opts: { paymentOrderId?: string; durationMin?: number; passLabel?: string } = {}) {
    setErr('')
    setVoteMsg('')
    setVoted(false)
    setMessages([])
    setActiveTalkDurationMin(opts.durationMin || 10)
    setActivePaidPassLabel(opts.passLabel || null)
    setStep('joining')
    try {
      const j = await api.join({
        device_uuid: getDeviceUuid(),
        lang,
        ...(opts.paymentOrderId ? { payment_order_id: opts.paymentOrderId } : {}),
      })
      setCaseId(j.case_id)
      if (j.nickname) setAlias(j.nickname)
      if (j.duration_min) setActiveTalkDurationMin(j.duration_min)
      setPosition(j.position ?? 1)
      setEtaMin(j.eta_min ?? 0)
      setStep('triage')
    } catch (e) {
      setErr(friendlyJoinError(e as { code?: string; message: string }))
      setStep('idle')
    }
  }

  async function startPaidTalkAnonymously(plan: TalkAnonymouslyPlan) {
    setCreatingTalkOrder(plan.id)
    setErr('')
    try {
      const res = await bookingApi.createPaymentOrder({
        purpose: 'talk_anonymously',
        planId: plan.id,
        deviceUuid: getDeviceUuid(),
        lang,
      })
      setTalkPayPlan(plan)
      setTalkPayOrder(res.paymentOrder)
      setTalkPayModalOpen(true)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setCreatingTalkOrder(null)
    }
  }

  function handleTalkPaymentVerified(result: PaymentVerifyResult) {
    setTalkPayModalOpen(false)
    const orderId = result.talkPass?.paymentOrderId || result.paymentOrder.id
    const durationMin = result.talkPass?.plan?.durationMin || talkPayPlan?.durationMin || 30
    const passLabel = result.talkPass?.plan?.shortLabel || talkPayPlan?.shortLabel || 'Extended Anonymous Pass'
    setTalkPayOrder(null)
    void talkNow({ paymentOrderId: orderId, durationMin, passLabel })
  }

  async function resumeBookingPayment(b: BookingItem) {
    setErr('')
    try {
      const res = await bookingApi.createPaymentOrder({
        purpose: 'session_booking',
        bookingId: b.id,
      })
      setRepayBooking(b)
      setRepayOrder(res.paymentOrder)
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  function handleRepayVerified(result: PaymentVerifyResult) {
    setRepayOrder(null)
    setRepayBooking(null)
    if (result.booking) {
      const next = upsertSeekerBookingCache(result.booking, seeker?.accountId)
      setBookings(next)
      setAuthBanner(
        result.booking.serviceMode === 'online'
          ? 'Payment verified! Your internal video call link is now active below.'
          : 'Payment verified! Your consultation booking is confirmed.',
      )
    }
  }

  async function handleCopyBookingVideoLink(b: BookingItem) {
    const link = b.videoCallUrl || (b.videoCallPath ? `${window.location.origin}${b.videoCallPath}` : '')
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      setCopiedBookingId(b.id)
      setTimeout(() => setCopiedBookingId(null), 2000)
    } catch {
      /* ignore */
    }
  }

  async function answerTriage(v: 'yes' | 'no' | 'skip') {
    if (!caseId) return
    setErr('')
    try {
      const j = await api.triage({ case_id: caseId, unsafe_self: v })
      if (j.action === 'sos') {
        setHelplines(j.helplines || [])
        setStep('sos')
      } else setStep('queued')
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  async function send() {
    const body = draft.trim()
    if (!body || !sessionId) return
    setDraft('')
    try {
      await api.postMessage({ session_id: sessionId, sender: 'seeker', body })
      const j = await api.getMessages(sessionId)
      setMessages(j.messages || [])
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  async function endChat(helped_vote?: boolean) {
    if (!sessionId) return
    try {
      await api.endSession({ session_id: sessionId, helped_vote })
      if (helped_vote !== undefined) {
        setVoted(true)
        setVoteMsg(
          helped_vote
            ? 'Glad it helped a little. Come back anytime 7–11 PM IST.'
            : 'Thanks for telling us. You can try a follow-up session anytime.',
        )
      }
      setPastSessions((prev) => {
        const filtered = prev.filter((p) => p.id !== sessionId)
        const next: PastSession[] = [
          {
            id: sessionId,
            alias,
            lang,
            endedAt: new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }),
            helped: helped_vote,
          },
          ...filtered,
        ].slice(0, 15)
        try {
          localStorage.setItem('pb_seeker_sessions', JSON.stringify(next))
        } catch {
          /* ignore */
        }
        return next
      })
      setStep('done')
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  function leaveFlow() {
    setStep('idle')
    setCaseId(null)
    setSessionId(null)
    setStartedAt(null)
  }

  async function saveAlias(e: React.FormEvent) {
    e.preventDefault()
    const clean = aliasInput.trim()
    if (clean.length < 2) {
      setErr('Alias must be at least 2 characters.')
      return
    }
    setSavingAlias(true)
    setErr('')
    try {
      const updated = await seekerApi.updateProfile({ displayAlias: clean })
      const cached = patchSeekerProfileCache(updated)
      setSeeker(cached)
      setAlias(cached.displayAlias)
      setAliasInput(cached.displayAlias)
      setEditingAlias(false)
      setAuthBanner('Display alias updated.')
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setSavingAlias(false)
    }
  }

  async function handleSignOut() {
    setSigningOut(true)
    setErr('')
    try {
      await seekerApi.logout()
      clearSeekerPrivateCache()
      setSeeker(null)
      setBookings([])
      setAlias('QuietPine')
      setAliasInput('')
      setEditingAlias(false)
      setAuthBanner('Signed out. You can still use Talk Now anonymously anytime.')
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setSigningOut(false)
    }
  }

  function openInstallGuide() {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('pb:open-install-pwa'))
    }
  }

  const seekerAvatarSrc = !avatarFailed ? resolveSeekerAvatarUrl(seeker) : null

  const mergedSessions: PastSession[] = (() => {
    const byId = new Map<string, PastSession>()
    for (const s of seeker?.recentSessions || []) {
      const key = s.sessionId || s.caseId
      byId.set(key, {
        id: key,
        alias: s.alias,
        lang: s.lang === 'en' ? 'en' : 'hi',
        endedAt: new Date(s.endedAt || s.createdAt).toLocaleString('en-IN', {
          day: 'numeric',
          month: 'short',
          hour: 'numeric',
          minute: '2-digit',
        }),
        helped: s.helpedVote ?? undefined,
      })
    }
    for (const ps of pastSessions) {
      if (!byId.has(ps.id)) byId.set(ps.id, ps)
    }
    return [...byId.values()]
  })()

  return (
    <div className="min-h-dvh lavender-paper-bg text-[#231B38] flex flex-col">
      {/* Top 24x7 Crisis Helpline Strip */}
      <div className="border-b border-[#DFD6F1] bg-[#EDE7F8] px-3 py-1 text-center text-[11px] font-medium text-[#362857]">
        <a
          href="tel:14416"
          className="inline-flex min-h-10 items-center justify-center gap-1.5 py-1 leading-snug text-[#362857] hover:text-[#231B38] no-underline"
        >
          <PhoneCall className="size-3 shrink-0 text-[#584787]" />
          <span>
            In crisis? Call <strong className="font-semibold whitespace-nowrap">Tele-MANAS 24×7 (14416)</strong>
          </span>
        </a>
      </div>

      <header className="sticky top-0 z-20 border-b border-[#E6E0F3] bg-[#F8F6FC]/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-14 sm:min-h-16 max-w-5xl items-center justify-between gap-2.5 sm:gap-3 px-3.5 sm:px-6 py-1.5">
          <Link href="/?home=1" className="flex min-h-11 items-center gap-2 sm:gap-2.5 text-[#231B38] no-underline min-w-0">
            <img
              src="/psycbridge-logo.png"
              alt="psycBridge"
              width={34}
              height={34}
              className="size-8.5 shrink-0 rounded-xl object-cover ring-1 ring-[#DDD4F0]"
            />
            <span className="truncate">
              <strong className="block text-sm font-semibold leading-tight">psycBridge</strong>
              <span className="hidden sm:block text-[11px] text-[#6B6285]">Confidential Talk Now · India</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 text-xs font-medium" aria-label="Seeker portal navigation">
            {([
              ['home', 'Talk Anonymously'],
              ['book', 'Book Session'],
              ['sessions', `Bookings (${bookings.length})`],
              ['resources', 'Resources'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  selectView(id)
                  if (inFlow) leaveFlow()
                }}
                className={`whitespace-nowrap rounded-xl px-3.5 py-2 transition-colors ${
                  view === id
                    ? 'bg-[#ECE4FA] text-[#3F3068] font-semibold'
                    : 'text-[#52496B] hover:text-[#231B38] hover:bg-[#F3EFFB]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 text-xs shrink-0">
            {!isStandalone && (
              <button
                type="button"
                onClick={openInstallGuide}
                title="Install psycBridge Web App"
                aria-label="Install psycBridge Web App"
                className="inline-flex min-h-10.5 min-w-10.5 items-center justify-center gap-1.5 rounded-xl border border-[#DDD4F0] bg-[#F3EFFB] px-2.5 font-medium text-[#4D3C7A] hover:bg-[#EAE2F9]"
              >
                <Download className="size-4 sm:size-3.5" />
                <span className="hidden lg:inline">App</span>
              </button>
            )}
            {seeker ? (
              <>
                <span className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#C6EBD9] bg-[#ECFDF5] px-2.5 py-1.5 font-medium text-[#065F46]">
                  {seekerAvatarSrc ? (
                    <img
                      src={seekerAvatarSrc}
                      alt={seeker.displayAlias}
                      width={20}
                      height={20}
                      onError={() => setAvatarFailed(true)}
                      className="size-5 rounded-full object-cover ring-1 ring-[#A7F3D0]"
                    />
                  ) : (
                    <UserRound className="size-3.5 text-[#059669]" />
                  )}
                  <span>{seeker.displayAlias}</span>
                  {(seeker.maskedEmail || seeker.maskedPhone) && (
                    <span className="text-[11px] text-[#047857]">· {seeker.maskedPhone || seeker.maskedEmail}</span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  disabled={signingOut}
                  className="inline-flex min-h-10.5 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#D4CBE6] bg-white px-3 font-medium text-[#3B2D5C] hover:bg-[#F3EFFB] disabled:opacity-50"
                >
                  <LogOut className="size-3.5" /> {signingOut ? 'Signing out…' : 'Sign out'}
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-10.5 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#584787] px-4 text-xs font-semibold text-white hover:bg-[#473772] no-underline"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className={`mx-auto w-full max-w-5xl flex-1 px-3.5 py-5 sm:px-6 sm:py-8 ${!inFlow ? 'pb-24 md:pb-8' : ''}`}>
        {inFlow ? (
          <section className="mx-auto max-w-2xl">
            <div className="rounded-2xl border border-[#E5DFF2] bg-white/95 p-5 sm:p-8 shadow-[0_10px_30px_rgba(59,45,92,0.07)]">
              {step === 'joining' && (
                <div>
                  <p className="font-pro-mono text-xs font-semibold uppercase tracking-wider text-[#584787]">
                    Connecting
                  </p>
                  <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#231B38]">Finding your quiet match…</h2>
                  <p className="mt-1.5 text-sm text-[#52496B]">
                    No login or real name required. We assign a private alias automatically.
                  </p>
                </div>
              )}

              {step === 'triage' && (
                <div>
                  <p className="font-pro-mono text-xs font-semibold uppercase tracking-wider text-[#584787]">
                    Quick safety check · Optional
                  </p>
                  <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#231B38]">
                    Are you feeling unsafe with yourself right now?
                  </h2>
                  <p className="mt-1.5 text-sm text-[#52496B]">
                    This helps us connect you directly to 24×7 crisis helplines if needed.
                  </p>
                  <div className="mt-5 grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => answerTriage('yes')}
                      className="min-h-11 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 text-sm font-medium text-[#B91C1C] hover:bg-[#FEE2E2]"
                    >
                      Yes, need urgent help
                    </button>
                    <button
                      type="button"
                      onClick={() => answerTriage('no')}
                      className="min-h-11 rounded-xl border border-[#D4CBE6] bg-white px-4 text-sm font-medium text-[#231B38] hover:bg-[#F5F1FC]"
                    >
                      No
                    </button>
                    <button
                      type="button"
                      onClick={() => answerTriage('skip')}
                      className="min-h-11 rounded-xl bg-[#584787] px-5 text-sm font-semibold text-white hover:bg-[#473772]"
                    >
                      Skip →
                    </button>
                  </div>
                </div>
              )}

              {step === 'queued' && (
                <div>
                  <p className="inline-flex items-center gap-1.5 font-pro-mono text-xs font-semibold text-[#059669]">
                    <span className="size-2 rounded-full bg-[#059669]" /> In Queue{position > 0 ? ` · #${position}` : ''}
                  </p>
                  <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#231B38]">
                    We are keeping your place, {alias}.
                  </h2>
                  <p className="mt-1.5 text-sm text-[#52496B]">
                    Keep this tab open — a supervised listener will connect shortly
                    {etaMin > 0 ? ` (~${etaMin} min)` : ''}.
                  </p>
                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={leaveFlow}
                      className="h-10 rounded-xl border border-[#D4CBE6] bg-white px-4 text-sm font-medium text-[#3B2D5C] hover:bg-[#F5F1FC]"
                    >
                      Leave queue
                    </button>
                  </div>
                </div>
              )}

              {step === 'sos' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#B91C1C]">
                      Immediate Human Support
                    </p>
                    <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#231B38]">
                      A supervised listener has been paged.
                    </h2>
                    <div className="mt-3 space-y-2 text-sm text-[#3B2D5C]">
                      {(helplines.length > 0 ? helplines : SOS_FALLBACK).map((h) => (
                        <p key={h.phone} className="font-medium">
                          📞 {h.name}:{' '}
                          <a href={`tel:${h.phone}`} className="font-pro-mono font-bold text-[#231B38] underline">
                            {h.phone}
                          </a>
                        </p>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={leaveFlow}
                    className="h-10 rounded-xl border border-[#D4CBE6] bg-white px-4 text-sm font-medium text-[#3B2D5C] hover:bg-[#F5F1FC]"
                  >
                    Back to start
                  </button>
                </div>
              )}

              {step === 'chat' && (
                <div className="space-y-3.5 sm:space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E0F3] pb-3">
                    <div className="min-w-0">
                      <p className="font-pro-mono text-xs font-semibold text-[#584787]">
                        {minsLeft <= 2
                          ? `WRAPPING UP · ${minsLeft.toFixed(0)} MIN LEFT`
                          : `${minsLeft.toFixed(0)} MIN LEFT · ${activePaidPassLabel ? activePaidPassLabel.toUpperCase() : 'FREE SESSION'}`}
                      </p>
                      <h2 className="font-editorial text-lg sm:text-xl font-semibold text-[#231B38] truncate">
                        Private anonymous chat ({alias})
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => endChat(undefined)}
                      className="min-h-10 shrink-0 rounded-xl border border-[#D4CBE6] bg-white px-3.5 text-xs font-medium text-[#3B2D5C] hover:bg-[#F5F1FC]"
                    >
                      End chat
                    </button>
                  </div>

                  <div
                    className="flex h-[min(52dvh,420px)] min-h-[220px] sm:h-80 flex-col gap-2.5 overflow-y-auto overscroll-contain rounded-xl border border-[#E5DFF2] bg-[#F8F6FC] p-3.5 sm:p-4"
                    ref={chatRef}
                  >
                    {messages.length === 0 && (
                      <p className="my-auto text-center text-xs text-[#6B6285]">
                        No messages yet. Say hello whenever you are ready.
                      </p>
                    )}
                    {messages.map((m, i) => (
                      <div
                        key={m.id ?? i}
                        className={`max-w-[85%] sm:max-w-[78%] break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                          m.sender === 'seeker'
                            ? 'self-end rounded-br-sm bg-[#584787] text-white shadow-xs'
                            : 'self-start rounded-bl-sm border border-[#E5DFF2] bg-white text-[#231B38]'
                        }`}
                      >
                        {m.body}
                      </div>
                    ))}
                  </div>

                  <form
                    className="flex items-center gap-2"
                    onSubmit={(e) => {
                      e.preventDefault()
                      send()
                    }}
                  >
                    <input
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Write how you're feeling…"
                      maxLength={2000}
                      className="min-h-11.5 flex-1 min-w-0 rounded-xl border border-[#D4CBE6] bg-white px-3.5 text-sm text-[#231B38] outline-none focus:border-[#584787] focus:ring-3 focus:ring-[#584787]/12"
                    />
                    <button
                      type="submit"
                      className="inline-flex min-h-11.5 shrink-0 items-center gap-1.5 rounded-xl bg-[#584787] px-4 text-sm font-semibold text-white hover:bg-[#473772]"
                    >
                      Send <ArrowRight className="size-4" />
                    </button>
                  </form>
                </div>
              )}

              {step === 'done' && (
                <div className="space-y-4">
                  <p className="font-pro-mono text-xs font-semibold uppercase tracking-wider text-[#059669]">
                    Session Complete
                  </p>
                  <h2 className="font-editorial text-2xl font-semibold text-[#231B38]">
                    Did this conversation help a little?
                  </h2>
                  <p className="text-sm text-[#52496B]">{voteMsg || 'Your anonymous chat has closed.'}</p>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      disabled={voted}
                      onClick={() => endChat(true)}
                      className="h-10 rounded-xl bg-[#584787] px-4 text-sm font-semibold text-white hover:bg-[#473772] disabled:opacity-50"
                    >
                      👍 Yes, it helped
                    </button>
                    <button
                      type="button"
                      disabled={voted}
                      onClick={() => endChat(false)}
                      className="h-10 rounded-xl border border-[#D4CBE6] bg-white px-4 text-sm font-medium text-[#3B2D5C] hover:bg-[#F5F1FC] disabled:opacity-50"
                    >
                      👎 Not really
                    </button>
                    <button
                      type="button"
                      onClick={leaveFlow}
                      className="h-10 rounded-xl border border-[#D4CBE6] bg-[#F5F1FC] px-4 text-sm font-medium text-[#231B38]"
                    >
                      Back to my space
                    </button>
                  </div>
                  {!seeker && (
                    <div className="mt-4 rounded-xl border border-[#E5DFF2] bg-[#F8F6FC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-xs text-[#52496B]">
                        <strong className="block text-[#231B38]">Keep your alias &amp; history across devices?</strong>
                        Sign in to save your preferences and sync sessions.
                      </div>
                      <Link
                        href="/login"
                        className="inline-flex h-9.5 shrink-0 items-center justify-center rounded-xl bg-[#584787] px-4 text-xs font-semibold text-white hover:bg-[#473772] no-underline"
                      >
                        Sign in
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {err && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#B91C1C]">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{err}</span>
                </div>
              )}
            </div>
          </section>
        ) : (
          <div className="space-y-6">
            {authBanner && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#C6EBD9] bg-[#ECFDF5] px-4 py-3 text-xs text-[#065F46]">
                <span className="inline-flex items-center gap-2 font-medium">
                  <CheckCircle2 className="size-4 shrink-0 text-[#059669]" />
                  {authBanner}
                </span>
                <button
                  type="button"
                  onClick={() => setAuthBanner('')}
                  className="text-[11px] font-semibold text-[#047857] hover:underline"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Summary Strip — always shown on sm+, shown on mobile home tab so Book/Bookings/Guides open directly at the top */}
            <section
              className={`${
                view === 'home' ? 'grid' : 'hidden sm:grid'
              } grid-cols-2 gap-x-3 gap-y-4 sm:gap-4 sm:grid-cols-4 rounded-2xl border border-[#E5DFF2] bg-white/95 p-3.5 sm:p-4 shadow-[0_4px_18px_rgba(35,27,56,0.04)]`}
            >
              <div className="border-r border-[#ECE7F6] pr-2.5 sm:pr-3 last:border-0 min-w-0">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#6B6285]">
                  {seeker ? 'Signed-in Alias' : 'Alias Mode'}
                </span>
                {seeker && editingAlias ? (
                  <form onSubmit={saveAlias} className="mt-1 flex items-center gap-1.5">
                    <input
                      value={aliasInput}
                      onChange={(e) => setAliasInput(e.target.value)}
                      maxLength={32}
                      className="h-9 w-full min-w-0 rounded-lg border border-[#D4CBE6] px-2 text-xs text-[#231B38] outline-none focus:border-[#584787]"
                      autoFocus
                    />
                    <button
                      type="submit"
                      disabled={savingAlias}
                      className="h-9 shrink-0 rounded-lg bg-[#584787] px-2.5 text-xs font-medium text-white"
                    >
                      Save
                    </button>
                  </form>
                ) : (
                  <div className="mt-1 flex items-center gap-1">
                    <strong className="block truncate text-[15px] sm:text-base font-semibold text-[#231B38]">{alias}</strong>
                    {seeker && (
                      <button
                        type="button"
                        onClick={() => {
                          setAliasInput(seeker.displayAlias)
                          setEditingAlias(true)
                        }}
                        title="Edit display alias"
                        aria-label="Edit display alias"
                        className="grid size-9 shrink-0 place-items-center rounded-lg text-[#766E8F] hover:bg-[#F3EFFB] hover:text-[#584787]"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                    )}
                  </div>
                )}
                <span className="text-xs text-[#6B6285]">
                  {seeker ? 'Synced across devices' : 'Zero-PII session'}
                </span>
              </div>
              <div className="sm:border-r border-[#ECE7F6] pr-1 sm:pr-3 min-w-0">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#6B6285]">Talk Hours</span>
                <strong className="font-pro-mono mt-1 block text-[15px] sm:text-base font-semibold text-[#231B38]">7–11 PM IST</strong>
                <span className="text-xs text-[#6B6285]">Free 8–10 min support</span>
              </div>
              <div className="border-r border-[#ECE7F6] pr-2.5 sm:pr-3 min-w-0">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#6B6285]">Auto-Purge</span>
                <strong className="font-pro-mono mt-1 block text-[15px] sm:text-base font-semibold text-[#231B38]">48 hours</strong>
                <span className="text-xs text-[#6B6285]">Auto-deleted unless saved</span>
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#6B6285]">
                  {seeker ? 'Account' : 'Privacy Status'}
                </span>
                <strong className="mt-1 flex items-center gap-1.5 text-[13.5px] sm:text-sm font-semibold text-[#059669]">
                  <span className="size-2 shrink-0 rounded-full bg-[#059669]" />
                  <span className="truncate">
                    {seeker
                      ? seeker.authProvider === 'google'
                        ? 'Google Verified'
                        : seeker.phoneVerified
                          ? 'Phone Verified'
                          : 'Email Verified'
                      : 'Protected'}
                  </span>
                </strong>
                <span className="block truncate text-xs text-[#6B6285]">
                  {seeker
                    ? seeker.maskedPhone || seeker.maskedEmail || 'Verified client session'
                    : 'Sign in to book & sync'}
                </span>
              </div>
            </section>

            {view === 'home' && (
              <>
                <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
                  <article className="rounded-2xl border border-[#E5DFF2] bg-white/95 p-5 sm:p-7 shadow-[0_6px_24px_rgba(35,27,56,0.05)]">
                    <p className="inline-flex items-center gap-1.5 font-pro-mono text-[11px] font-semibold uppercase tracking-wider text-[#059669]">
                      <span className="size-2 rounded-full bg-[#059669]" /> Supervised Listeners Available
                    </p>
                    <h1 className="font-editorial mt-2 text-2xl sm:text-[32px] font-semibold leading-tight tracking-tight text-[#231B38]">
                      Someone is here to listen, privately.
                    </h1>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#52496B]">
                      Start a free 8–10 minute text conversation with a trained listener. No signup, no real name, and you can leave anytime.
                    </p>

                    <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => void talkNow()}
                        className="inline-flex h-11.5 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#584787] px-5 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(88,71,135,0.22)] transition-colors hover:bg-[#473772]"
                      >
                        <MessageCircle className="size-4" /> Talk Anonymously · Free
                      </button>
                      <button
                        type="button"
                        onClick={() => selectView('book')}
                        className="inline-flex h-11.5 w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#CFC4E6] bg-[#F3EFFB] px-4 text-sm font-semibold text-[#4D3C7A] transition-colors hover:bg-[#E8E0F9]"
                      >
                        <Calendar className="size-4" /> Book Psychologist
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => selectLang('hi')}
                          className={`h-10.5 sm:h-11.5 flex-1 sm:flex-none rounded-xl border px-3.5 text-sm font-medium transition-colors ${
                            lang === 'hi'
                              ? 'border-2 border-[#584787] bg-[#F2EEFA] text-[#3F3068]'
                              : 'border-[#D4CBE6] bg-white text-[#52496B]'
                          }`}
                        >
                          हिंदी
                        </button>
                        <button
                          type="button"
                          onClick={() => selectLang('en')}
                          className={`h-10.5 sm:h-11.5 flex-1 sm:flex-none rounded-xl border px-3.5 text-sm font-medium transition-colors ${
                            lang === 'en'
                              ? 'border-2 border-[#584787] bg-[#F2EEFA] text-[#3F3068]'
                              : 'border-[#D4CBE6] bg-white text-[#52496B]'
                          }`}
                        >
                          English
                        </button>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs text-[#6B6285] sm:ml-1">
                        <Headphones className="size-3.5 text-[#584787]" /> Text / Audio ready
                      </span>
                    </div>

                    {!seeker && (
                      <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#E6E0F3] bg-[#F8F6FC] px-4 py-3">
                        <span className="text-xs text-[#52496B]">
                          Sign in to book psychologist sessions and sync your history.
                        </span>
                        <Link
                          href="/login"
                          className="inline-flex min-h-10.5 w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#584787] px-4 text-xs font-semibold text-white hover:bg-[#473772] no-underline"
                        >
                          Sign in <ArrowRight className="size-3.5" />
                        </Link>
                      </div>
                    )}

                    {err && (
                      <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#B91C1C]">
                        <AlertCircle className="size-4 shrink-0" />
                        <span>{err}</span>
                      </div>
                    )}
                  </article>

                  <article className="rounded-2xl border border-[#E5DFF2] bg-white/95 p-6 flex flex-col justify-between shadow-[0_4px_18px_rgba(35,27,56,0.04)]">
                    <div>
                      <div className="inline-flex size-9.5 items-center justify-center rounded-xl bg-[#F2EEFA] text-[#584787]">
                        <Wind className="size-4.5" />
                      </div>
                      <p className="mt-3 font-pro-mono text-[11px] font-medium uppercase tracking-wider text-[#6B6285]">
                        Quick Check-In
                      </p>
                      <h2 className="font-editorial mt-1 text-xl font-semibold text-[#231B38]">
                        What would feel supportive?
                      </h2>
                      <p className="mt-1 text-xs text-[#52496B]">Pick one or simply tap Talk Now directly.</p>
                    </div>
                    <div className="mt-4 space-y-2">
                      {['Just to be heard without advice', 'Help calming down right now', 'Not sure where to start'].map((choice) => (
                        <button
                          key={choice}
                          type="button"
                          onClick={() => setCheckinNote(choice)}
                          className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-all ${
                            checkinNote === choice
                              ? 'border-[#584787] bg-[#F2EEFA] text-[#3F3068]'
                              : 'border-[#E6E0F3] bg-[#F8F6FC] text-[#3B2D5C] hover:border-[#CFC4E6]'
                          }`}
                        >
                          {choice}
                        </button>
                      ))}
                    </div>
                  </article>
                </div>

                {/* Paid "Talk Anonymously" Extended / Priority Passes wired to Payment Gateway */}
                {talkPlans.length > 0 && (
                  <section className="rounded-2xl border border-[#E5DFF2] bg-white/95 p-5 sm:p-6 space-y-4 shadow-[0_4px_18px_rgba(35,27,56,0.04)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-pro-mono text-[11px] font-semibold uppercase tracking-wider text-[#584787]">
                          Talk Anonymously · Extended &amp; Priority
                        </p>
                        <h2 className="font-editorial mt-0.5 text-xl font-semibold text-[#231B38]">
                          Need more than 10 minutes anonymously?
                        </h2>
                        <p className="mt-0.5 text-xs text-[#52496B]">
                          Unlock an immediate 30 or 45 minute private anonymous chat via secure checkout — zero real name required.
                        </p>
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {talkPlans.map((plan) => (
                        <div
                          key={plan.id}
                          className="flex flex-col justify-between rounded-xl border border-[#E6E0F3] bg-[#F8F6FC] p-4"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <strong className="text-sm font-semibold text-[#231B38]">{plan.label}</strong>
                              {plan.badge && (
                                <span className="rounded-full bg-[#ECE4FA] border border-[#D4C6EE] px-2.5 py-0.5 text-[10px] font-semibold text-[#4D3C7A]">
                                  {plan.badge}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-[#52496B] leading-relaxed">{plan.description}</p>
                          </div>
                          <div className="mt-4 flex flex-col gap-2.5 border-t border-[#E6E0F3] pt-3 sm:flex-row sm:items-center sm:justify-between">
                            <strong className="font-pro-mono text-base font-bold text-[#4D3C7A]">
                              ₹{plan.amountInr.toLocaleString('en-IN')}
                            </strong>
                            <button
                              type="button"
                              disabled={creatingTalkOrder === plan.id}
                              onClick={() => void startPaidTalkAnonymously(plan)}
                              className="inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#584787] px-4 py-2 text-xs font-semibold text-white hover:bg-[#473772] disabled:opacity-60"
                            >
                              {creatingTalkOrder === plan.id ? 'Opening checkout…' : 'Pay & Talk Anonymously'}{' '}
                              <ArrowRight className="size-3.5 shrink-0" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                <section>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h2 className="font-editorial text-lg font-semibold text-[#231B38]">Gentle Grounding Resources</h2>
                    <button
                      type="button"
                      onClick={() => selectView('resources')}
                      className="inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-lg px-2 text-xs font-semibold text-[#584787] hover:bg-[#F3EFFB] hover:underline"
                    >
                      View all →
                    </button>
                  </div>
                  <div className="grid gap-3.5 sm:grid-cols-3">
                    {resources.map((r) => (
                      <article
                        key={r.title}
                        className="flex items-center gap-3 rounded-2xl border border-[#E5DFF2] bg-white/95 p-4 shadow-[0_2px_10px_rgba(35,27,56,0.03)]"
                      >
                        <span className="grid size-9.5 shrink-0 place-items-center rounded-xl bg-[#F2EEFA] text-[#584787]">
                          <Play className="size-3.5" fill="currentColor" />
                        </span>
                        <div>
                          <h3 className="text-xs font-semibold text-[#231B38]">{r.title}</h3>
                          <p className="mt-0.5 text-[11px] text-[#6B6285]">{r.meta}</p>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              </>
            )}

            {view === 'book' && (
              <BookingFlow
                seeker={seeker}
                onBookingConfirmed={(confirmed) => {
                  const next = upsertSeekerBookingCache(confirmed, seeker?.accountId)
                  setBookings(next)
                }}
              />
            )}

            {view === 'sessions' && (
              <div className="mx-auto max-w-3xl space-y-6">
                {/* Booked Consultations */}
                <section className="rounded-2xl border border-[#E5DFF2] bg-white/95 p-5 sm:p-6 space-y-4 shadow-[0_4px_18px_rgba(35,27,56,0.04)]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h1 className="font-editorial text-2xl font-semibold text-[#231B38]">
                        Booked Psychologist Sessions
                      </h1>
                      <p className="mt-0.5 text-xs text-[#52496B]">
                        Online consultations include a direct link to the internal psycBridge video call room.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectView('book')}
                      className="inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-[#584787] px-4 text-xs font-semibold text-white hover:bg-[#473772]"
                    >
                      <Calendar className="size-3.5" /> Book New Session
                    </button>
                  </div>

                  {!seeker ? (
                    <div className="rounded-xl border border-[#E6E0F3] bg-[#F8F6FC] p-5 text-center space-y-3">
                      <p className="text-xs text-[#52496B]">
                        Sign in to view and manage your booked psychologist consultations.
                      </p>
                      <div className="flex justify-center">
                        <Link
                          href="/login?next=%2Fseeker%3Ftab%3Dsessions"
                          className="inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-[#584787] px-5 text-xs font-semibold text-white hover:bg-[#473772] no-underline"
                        >
                          Sign in <ArrowRight className="size-3.5" />
                        </Link>
                      </div>
                    </div>
                  ) : bookings.length === 0 ? (
                    <div className="rounded-xl border border-[#E6E0F3] bg-[#F8F6FC] p-5 text-center text-xs text-[#52496B]">
                      No booked psychologist sessions yet. Choose Online, Offline, or At Home (Premium) to schedule one.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {bookings.map((b) => (
                        <div key={b.id} className="rounded-xl border border-[#E6E0F3] bg-[#F8F6FC] p-4 space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <strong className="text-sm font-semibold text-[#231B38]">{b.practitionerName}</strong>
                                {b.practitionerTier === 'psychologist_gold' ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#FCD34D] px-2 py-0.5 text-[10px] font-bold text-[#92400E]">
                                    <Crown className="size-3" /> Gold / Premium
                                  </span>
                                ) : (
                                  <span className="rounded-full bg-white border border-[#D4CBE6] px-2 py-0.5 text-[10px] font-semibold text-[#3B2D5C]">
                                    Psychologist
                                  </span>
                                )}
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    b.serviceMode === 'at_home'
                                      ? 'bg-[#FEF3C7] text-[#92400E]'
                                      : 'bg-[#ECE4FA] text-[#4D3C7A]'
                                  }`}
                                >
                                  {b.serviceMode === 'at_home'
                                    ? 'At Home (Premium)'
                                    : b.serviceMode === 'online'
                                      ? 'Online Video'
                                      : 'Offline Clinic'}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-[#52496B]">
                                {new Date(b.scheduledStartAt).toLocaleString('en-IN', {
                                  dateStyle: 'medium',
                                  timeStyle: 'short',
                                })}{' '}
                                · Total: <strong className="font-pro-mono text-[#231B38]">₹{b.totalFeeInr.toLocaleString('en-IN')}</strong>
                                {b.servicePremiumInr > 0 && (
                                  <span className="text-[#B45309]"> (incl. ₹{b.servicePremiumInr} At Home fee)</span>
                                )}
                              </p>
                              {b.serviceMode === 'at_home' && b.homeCity && (
                                <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#6B6285]">
                                  <Home className="size-3" /> {b.maskedHomeAddress || 'Home address encrypted'} · {b.homeCity}{' '}
                                  {b.homePincode}
                                </p>
                              )}
                            </div>

                            <span
                              className={`rounded-lg px-2 py-0.5 font-pro-mono text-[10px] font-semibold uppercase ${
                                b.status === 'confirmed'
                                  ? 'bg-[#ECFDF5] text-[#047857]'
                                  : b.status === 'pending_payment'
                                    ? 'bg-[#FFFBEB] text-[#B45309]'
                                    : 'bg-[#EFEAF9] text-[#52496B]'
                              }`}
                            >
                              {b.status.replace(/_/g, ' ')}
                            </span>
                          </div>

                          {/* Online Internal Video Call Action */}
                          {b.serviceMode === 'online' && b.status === 'confirmed' && b.videoCallPath && (
                            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 border-t border-[#E6E0F3] pt-2.5">
                              <Link
                                href={b.videoCallPath}
                                className="inline-flex min-h-10.5 items-center justify-center gap-1.5 rounded-xl bg-[#584787] px-3.5 text-xs font-semibold text-white hover:bg-[#473772] no-underline"
                              >
                                <Video className="size-3.5" /> Join Video Call <ExternalLink className="size-3" />
                              </Link>
                              <button
                                type="button"
                                onClick={() => void handleCopyBookingVideoLink(b)}
                                className="inline-flex min-h-10.5 items-center justify-center gap-1.5 rounded-xl border border-[#D4CBE6] bg-white px-3 text-xs font-medium text-[#231B38] hover:bg-[#F3EFFB]"
                              >
                                {copiedBookingId === b.id ? (
                                  <Check className="size-3.5 text-[#059669]" />
                                ) : (
                                  <Copy className="size-3.5" />
                                )}
                                {copiedBookingId === b.id ? 'Link Copied' : 'Copy Call Link'}
                              </button>
                            </div>
                          )}

                          {b.status === 'pending_payment' && (
                            <div className="border-t border-[#E6E0F3] pt-2.5">
                              <button
                                type="button"
                                onClick={() => void resumeBookingPayment(b)}
                                className="inline-flex min-h-10.5 w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-[#584787] px-4 text-xs font-semibold text-white hover:bg-[#473772]"
                              >
                                Complete Payment (₹{b.totalFeeInr.toLocaleString('en-IN')}) <ArrowRight className="size-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Recent Talk Anonymously Sessions */}
                <section className="rounded-2xl border border-[#E5DFF2] bg-white/95 p-5 sm:p-6 shadow-[0_4px_18px_rgba(35,27,56,0.04)]">
                  <h2 className="font-editorial text-xl font-semibold text-[#231B38]">
                    Recent Talk Anonymously Sessions
                  </h2>
                  <p className="mt-1 text-sm text-[#52496B]">
                    {seeker
                      ? 'Synced to your client account (chat text still auto-purges after 48h).'
                      : 'Anonymous summaries stored only on this browser.'}
                  </p>
                  {mergedSessions.length === 0 ? (
                    <div className="mt-4 rounded-xl border border-[#E6E0F3] bg-[#F8F6FC] p-6 text-center space-y-3">
                      <p className="text-sm text-[#52496B]">No completed anonymous sessions yet.</p>
                      <button
                        type="button"
                        onClick={() => selectView('home')}
                        className="inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-[#584787] px-4 text-xs font-semibold text-white hover:bg-[#473772]"
                      >
                        <MessageCircle className="size-3.5" /> Start Talk Anonymously
                      </button>
                    </div>
                  ) : (
                    <div className="mt-4 divide-y divide-[#ECE7F6] rounded-xl border border-[#E6E0F3]">
                      {mergedSessions.map((ps) => (
                        <div key={ps.id} className="flex items-center justify-between p-4">
                          <div className="flex items-center gap-3">
                            <HeartHandshake className="size-5 text-[#584787]" />
                            <div>
                              <strong className="block text-sm font-semibold text-[#231B38]">
                                Talk with Supervised Listener ({ps.alias})
                              </strong>
                              <span className="text-xs text-[#6B6285]">
                                {ps.endedAt} · {ps.lang === 'hi' ? 'Hindi' : 'English'}
                              </span>
                            </div>
                          </div>
                          <Check className="size-4 text-[#059669]" />
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {view === 'resources' && (
              <section className="mx-auto max-w-2xl rounded-2xl border border-[#E5DFF2] bg-white/95 p-6 space-y-3 shadow-[0_4px_18px_rgba(35,27,56,0.04)]">
                <h1 className="font-editorial text-2xl font-semibold text-[#231B38]">
                  Grounding &amp; Self-Help Guides
                </h1>
                <div className="divide-y divide-[#ECE7F6] rounded-xl border border-[#E6E0F3]">
                  {resources.map((r) => (
                    <div key={r.title} className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-3">
                        <Sparkles className="size-4 text-[#584787]" />
                        <div>
                          <strong className="block text-sm font-medium text-[#231B38]">{r.title}</strong>
                          <span className="text-xs text-[#6B6285]">{r.meta}</span>
                        </div>
                      </div>
                      <ArrowRight className="size-4 text-[#766E8F]" />
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {/* Unified Payment Checkout Modal for Talk Anonymously Passes */}
      <PaymentCheckoutModal
        open={talkPayModalOpen}
        title={talkPayPlan?.label || 'Talk Anonymously Pass'}
        subtitle="Zero-PII private anonymous session · Auto-purged in 48 hours"
        order={talkPayOrder}
        deviceUuid={getDeviceUuid()}
        lineItems={
          talkPayPlan
            ? [{ label: talkPayPlan.label, amountInr: talkPayPlan.amountInr }]
            : []
        }
        onClose={() => setTalkPayModalOpen(false)}
        onVerified={handleTalkPaymentVerified}
      />

      {/* Unified Payment Checkout Modal for Pending Session Booking Retry */}
      <PaymentCheckoutModal
        open={Boolean(repayOrder && repayBooking)}
        title={`Pay for ${repayBooking?.serviceModeLabel || 'Consultation'} Session`}
        subtitle={
          repayBooking
            ? `${repayBooking.practitionerName} (${repayBooking.practitionerTierLabel})`
            : ''
        }
        order={repayOrder}
        lineItems={
          repayBooking
            ? [
                { label: `${repayBooking.practitionerTierLabel} Session`, amountInr: repayBooking.baseFeeInr },
                ...(repayBooking.servicePremiumInr > 0
                  ? [
                      {
                        label: 'At Home Premium Service Surcharge',
                        amountInr: repayBooking.servicePremiumInr,
                        highlight: true,
                      },
                    ]
                  : []),
              ]
            : []
        }
        onClose={() => {
          setRepayOrder(null)
          setRepayBooking(null)
        }}
        onVerified={handleRepayVerified}
      />

      <footer className={`border-t border-[#E5DFF2] bg-[#F2EEFA]/75 py-4 ${!inFlow ? 'pb-22 md:pb-4' : ''}`}>
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 text-xs text-[#5F5678]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5">
              <LockKeyhole className="size-3.5 text-[#584787]" /> Private by default · No diagnosis
            </span>
            <a href="tel:14416" className="inline-flex items-center gap-1.5 text-[#5F5678] hover:text-[#231B38] no-underline">
              <ShieldCheck className="size-3.5 text-[#584787]" /> Crisis SOS: Tele-MANAS <strong className="font-pro-mono text-[#231B38]">14416</strong>
            </a>
          </div>
          <span className="font-semibold text-[#231B38]">psycBridge</span>
        </div>
      </footer>

      {/* Mobile App Bottom Tab Navigation (PWA & Mobile Web) */}
      {!inFlow && (
        <nav
          aria-label="Mobile navigation"
          className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#E5DFF2] bg-white/96 backdrop-blur-md md:hidden pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(35,27,56,0.06)]"
        >
          <div className="grid grid-cols-4 h-16">
            {(
              [
                { id: 'home', label: 'Talk', icon: MessageCircle },
                { id: 'book', label: 'Book', icon: Calendar },
                { id: 'sessions', label: 'Bookings', icon: CalendarCheck2, count: bookings.length },
                { id: 'resources', label: 'Guides', icon: Sparkles },
              ] as const
            ).map((item) => {
              const Icon = item.icon
              const active = view === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    selectView(item.id)
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                    active ? 'text-[#584787] font-semibold' : 'text-[#766E8F]'
                  }`}
                >
                  <span className="relative">
                    <Icon className="size-5" />
                    {'count' in item && item.count > 0 && (
                      <span className="absolute -right-2 -top-1 grid min-w-4 h-4 place-items-center rounded-full bg-[#584787] px-1 text-[9px] font-bold text-white">
                        {item.count > 9 ? '9+' : item.count}
                      </span>
                    )}
                  </span>
                  <span>{item.label}</span>
                  {active && <span className="absolute top-0 left-4 right-4 h-0.5 rounded-b-full bg-[#584787]" />}
                </button>
              )
            })}
          </div>
        </nav>
      )}
    </div>
  )
}
