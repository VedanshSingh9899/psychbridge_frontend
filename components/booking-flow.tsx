'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  ArrowRight,
  Award,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  ExternalLink,
  Home,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  UserRound,
  Video,
} from 'lucide-react'
import PaymentCheckoutModal from '@/components/payment-checkout-modal'
import {
  bookingApi,
  type BookablePractitioner,
  type BookingItem,
  type ClientServiceMode,
  type PaymentOrder,
  type PaymentVerifyResult,
  type PractitionerTier,
} from '@/lib/booking-api'
import type { SeekerProfile } from '@/lib/seeker-api'

interface BookingFlowProps {
  seeker: SeekerProfile | null
  onBookingConfirmed?: (booking: BookingItem) => void
}

const SERVICE_MODE_CARDS: Array<{
  id: ClientServiceMode
  label: string
  tagline: string
  badge?: string
  isPremium: boolean
  icon: typeof Video
}> = [
  {
    id: 'online',
    label: 'Online',
    tagline: 'Encrypted in-app video call. Internal call link generated & sent automatically.',
    isPremium: false,
    icon: Video,
  },
  {
    id: 'offline',
    label: 'Offline',
    tagline: 'In-person session at the psychologist’s verified private clinic or OPD.',
    isPremium: false,
    icon: Building2,
  },
  {
    id: 'at_home',
    label: 'At Home',
    badge: 'PREMIUM · EXTRA FEE',
    tagline: 'Discreet in-home session with a Psychologist Gold / Premium specialist.',
    isPremium: true,
    icon: Home,
  },
]

const TIME_SLOTS = ['10:00', '11:30', '14:00', '16:00', '18:00', '19:30'] as const

function defaultDateIso(): string {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000)
  return d.toISOString().slice(0, 10)
}

export default function BookingFlow({ seeker, onBookingConfirmed }: BookingFlowProps) {
  const [serviceMode, setServiceMode] = useState<ClientServiceMode>('online')
  const [tierFilter, setTierFilter] = useState<'all' | PractitionerTier>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [practitioners, setPractitioners] = useState<BookablePractitioner[]>([])
  const [defaultSurcharge, setDefaultSurcharge] = useState(1000)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  // Selected booking form state
  const [selected, setSelected] = useState<BookablePractitioner | null>(null)
  const [dateStr, setDateStr] = useState(defaultDateIso)
  const [timeSlot, setTimeSlot] = useState<string>('18:00')
  const [durationMin, setDurationMin] = useState<30 | 45 | 60>(45)
  const [clientNotes, setClientNotes] = useState('')
  const [homeLine1, setHomeLine1] = useState('')
  const [homeLine2, setHomeLine2] = useState('')
  const [homeCity, setHomeCity] = useState('')
  const [homePincode, setHomePincode] = useState('')

  // Checkout & confirmation state
  const [creating, setCreating] = useState(false)
  const [pendingBooking, setPendingBooking] = useState<BookingItem | null>(null)
  const [pendingOrder, setPendingOrder] = useState<PaymentOrder | null>(null)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [confirmedResult, setConfirmedResult] = useState<PaymentVerifyResult | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)

  const effectiveTierFilter: 'all' | PractitionerTier =
    serviceMode === 'at_home' ? 'psychologist_gold' : tierFilter

  const loadDirectory = useCallback(async () => {
    setLoading(true)
    setErr('')
    try {
      const data = await bookingApi.listPractitioners({
        serviceMode,
        tier: effectiveTierFilter === 'all' ? '' : effectiveTierFilter,
        q: searchQuery,
      })
      setPractitioners(data.items)
      if (data.catalog?.defaultAtHomeSurchargeInr) {
        setDefaultSurcharge(data.catalog.defaultAtHomeSurchargeInr)
      }
      setSelected((prev) =>
        prev && data.items.some((p) => p.practitionerId === prev.practitionerId) ? prev : null,
      )
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [serviceMode, effectiveTierFilter, searchQuery])

  useEffect(() => {
    void loadDirectory()
  }, [loadDirectory])

  const selectedPricing = useMemo(() => {
    if (!selected) return null
    return (
      selected.pricingByMode[serviceMode] || {
        baseFeeInr: selected.baseFeeInr,
        servicePremiumInr:
          serviceMode === 'at_home' ? selected.atHomeSurchargeInr ?? defaultSurcharge : 0,
        totalFeeInr:
          selected.baseFeeInr +
          (serviceMode === 'at_home' ? selected.atHomeSurchargeInr ?? defaultSurcharge : 0),
        isPremiumService: serviceMode === 'at_home',
        currency: 'INR',
      }
    )
  }, [selected, serviceMode, defaultSurcharge])

  function handleSelectServiceMode(nextMode: ClientServiceMode) {
    setServiceMode(nextMode)
    if (nextMode === 'at_home') {
      setTierFilter('psychologist_gold')
    }
    setConfirmedResult(null)
    setErr('')
  }

  async function handleStartBooking(e: React.FormEvent) {
    e.preventDefault()
    if (!selected) {
      setErr('Please choose a psychologist first.')
      return
    }
    if (!seeker) {
      setErr('Please sign in to complete your booking.')
      return
    }

    const scheduledStartAt = new Date(`${dateStr}T${timeSlot}:00+05:30`).toISOString()
    if (serviceMode === 'at_home') {
      if (homeLine1.trim().length < 6 || homeCity.trim().length < 2 || !/^[1-9]\d{5}$/.test(homePincode.trim())) {
        setErr('Enter your full home address, city, and valid 6-digit Indian PIN code for At Home service.')
        return
      }
    }

    setCreating(true)
    setErr('')
    try {
      const res = await bookingApi.createBooking({
        practitionerId: selected.practitionerId,
        serviceMode,
        scheduledStartAt,
        durationMin,
        clientNotes: clientNotes.trim() || undefined,
        ...(serviceMode === 'at_home'
          ? {
              homeAddress: {
                line1: homeLine1.trim(),
                line2: homeLine2.trim() || undefined,
                city: homeCity.trim(),
                pincode: homePincode.trim(),
              },
            }
          : {}),
      })
      setPendingBooking(res.booking)
      setPendingOrder(res.paymentOrder)
      setCheckoutOpen(true)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setCreating(false)
    }
  }

  function handlePaymentVerified(result: PaymentVerifyResult) {
    setCheckoutOpen(false)
    setConfirmedResult(result)
    setPendingOrder(null)
    if (result.booking) {
      onBookingConfirmed?.(result.booking)
    }
  }

  async function copyVideoLink(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      /* ignore */
    }
  }

  // Confirmed Booking View (with Internal Video Call Link for Online bookings)
  if (confirmedResult?.booking) {
    const b = confirmedResult.booking
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-[#A7F3D0] bg-white p-5 sm:p-8 shadow-[0_1px_3px_rgba(10,37,64,0.06)] space-y-5">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#ECFDF5] text-[#059669]">
            <CheckCircle2 className="size-6" />
          </span>
          <div>
            <p className="font-pro-mono text-[11px] font-semibold uppercase tracking-wider text-[#059669]">
              Payment Verified · Booking Confirmed
            </p>
            <h2 className="mt-0.5 text-xl font-semibold text-[#0A2540]">
              Your {b.serviceModeLabel} session with {b.practitionerName} is booked
            </h2>
            <p className="mt-1 text-xs text-[#475569]">
              Tier: <strong className="text-[#0A2540]">{b.practitionerTierLabel}</strong> · Scheduled:{' '}
              <strong className="text-[#0A2540]">
                {new Date(b.scheduledStartAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
              </strong>
            </p>
          </div>
        </div>

        {/* Online Booking -> Internal Video Call Route */}
        {b.serviceMode === 'online' && b.videoCallPath && (
          <div className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5257]">
                <Video className="size-4" /> Internal Video Consultation Room Ready
              </span>
              {confirmedResult.notification?.delivered && (
                <span className="rounded-full bg-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-medium text-[#0F5257]">
                  Link sent via {confirmedResult.notification.channel}
                  {confirmedResult.notification.maskedTarget
                    ? ` (${confirmedResult.notification.maskedTarget})`
                    : ''}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs">
              <code className="font-pro-mono min-w-0 flex-1 truncate text-[#0A2540]">
                {b.videoCallUrl || b.videoCallPath}
              </code>
              <button
                type="button"
                onClick={() => void copyVideoLink(b.videoCallUrl || `${window.location.origin}${b.videoCallPath}`)}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] font-medium text-[#0A2540] hover:bg-[#F1F5F9]"
              >
                {copiedLink ? <Check className="size-3.5 text-[#059669]" /> : <Copy className="size-3.5" />}
                {copiedLink ? 'Copied' : 'Copy Link'}
              </button>
            </div>
            <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
              <Link
                href={b.videoCallPath}
                className="inline-flex h-11 sm:h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#0F5257] px-4 text-xs font-semibold text-white hover:bg-[#0B3F43] no-underline"
              >
                <Video className="size-4" /> Join Internal Video Call <ExternalLink className="size-3.5" />
              </Link>
            </div>
          </div>
        )}

        {/* Fee & Payment Receipt */}
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="text-[#64748B]">Base Consultation Fee</span>
            <span className="font-pro-mono font-medium text-[#0A2540]">₹{b.baseFeeInr.toLocaleString('en-IN')}</span>
          </div>
          {b.servicePremiumInr > 0 && (
            <div className="flex justify-between">
              <span className="font-medium text-[#B45309]">At Home Premium Service Surcharge</span>
              <span className="font-pro-mono font-semibold text-[#B45309]">
                +₹{b.servicePremiumInr.toLocaleString('en-IN')}
              </span>
            </div>
          )}
          <div className="flex justify-between border-t border-[#E2E8F0] pt-2 text-sm font-semibold">
            <span className="text-[#0A2540]">Total Paid</span>
            <span className="font-pro-mono text-[#059669]">₹{b.totalFeeInr.toLocaleString('en-IN')}</span>
          </div>
          {confirmedResult.paymentOrder?.providerPaymentId && (
            <p className="pt-1 font-pro-mono text-[11px] text-[#64748B]">
              Receipt Ref: {confirmedResult.paymentOrder.providerPaymentId} · Booking ID: {b.id.slice(0, 8)}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setConfirmedResult(null)
            setSelected(null)
            setClientNotes('')
          }}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#0A2540] hover:bg-[#F8FAFC]"
        >
          Book another session
        </button>
      </section>
    )
  }

  return (
    <div className="space-y-6">
      {/* Step 1: 3 Service Modes (Online, Offline, At Home Premium — NO Hybrid) */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-6 shadow-[0_1px_2px_rgba(10,37,64,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-pro-mono text-[11px] font-semibold uppercase tracking-wider text-[#0F5257]">
              Step 1 · Choose Service Mode
            </p>
            <h1 className="mt-0.5 text-xl font-semibold text-[#0A2540]">Book a Psychologist Consultation</h1>
          </div>
          <span className="text-xs text-[#64748B]">
            3 focused modes · Online, Offline, or Premium At Home
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {SERVICE_MODE_CARDS.map((card) => {
            const Icon = card.icon
            const active = serviceMode === card.id
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => handleSelectServiceMode(card.id)}
                className={`relative flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                  active
                    ? card.isPremium
                      ? 'border-2 border-[#D97706] bg-[#FFFBEB] ring-3 ring-[#F59E0B]/15'
                      : 'border-2 border-[#0F5257] bg-[#F0FDFA] ring-3 ring-[#0F5257]/10'
                    : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`grid size-9 place-items-center rounded-lg ${
                        card.isPremium
                          ? 'bg-[#FEF3C7] text-[#B45309]'
                          : 'bg-[#F0FDFA] text-[#0F5257]'
                      }`}
                    >
                      <Icon className="size-4.5" />
                    </span>
                    {card.badge && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#FCD34D] bg-[#FEF3C7] px-2 py-0.5 font-pro-mono text-[10px] font-bold text-[#92400E]">
                        <Crown className="size-3" /> {card.badge}
                      </span>
                    )}
                  </div>
                  <strong className="mt-3 block text-sm font-semibold text-[#0A2540]">{card.label}</strong>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569]">{card.tagline}</p>
                </div>
                {card.isPremium && (
                  <p className="mt-3 border-t border-[#FDE68A] pt-2 font-pro-mono text-[11px] font-semibold text-[#B45309]">
                    +₹{defaultSurcharge.toLocaleString('en-IN')} home-visit fee · Gold Tier only
                  </p>
                )}
              </button>
            )
          })}
        </div>
      </section>

      {/* Step 2: Psychologist Tier Filter & Verified Directory */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
          <div>
            <p className="font-pro-mono text-[11px] font-semibold uppercase tracking-wider text-[#0F5257]">
              Step 2 · Select Psychologist Tier &amp; Clinician
            </p>
            <h2 className="mt-0.5 text-base font-semibold text-[#0A2540]">
              Verified Professionals ({practitioners.length})
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 w-full sm:w-auto">
            {/* Tier filter chips */}
            <div className="flex items-center overflow-x-auto rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-xs">
              <button
                type="button"
                disabled={serviceMode === 'at_home'}
                onClick={() => setTierFilter('all')}
                className={`whitespace-nowrap rounded-md px-2.5 py-1.5 font-medium transition-colors disabled:opacity-40 ${
                  effectiveTierFilter === 'all' ? 'bg-white text-[#0A2540] shadow-xs' : 'text-[#64748B]'
                }`}
              >
                All Tiers
              </button>
              <button
                type="button"
                disabled={serviceMode === 'at_home'}
                onClick={() => setTierFilter('psychologist')}
                className={`whitespace-nowrap rounded-md px-2.5 py-1.5 font-medium transition-colors disabled:opacity-40 ${
                  effectiveTierFilter === 'psychologist' ? 'bg-white text-[#0A2540] shadow-xs' : 'text-[#64748B]'
                }`}
              >
                Psychologist
              </button>
              <button
                type="button"
                onClick={() => setTierFilter('psychologist_gold')}
                className={`whitespace-nowrap inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-medium transition-colors ${
                  effectiveTierFilter === 'psychologist_gold'
                    ? 'bg-[#FFFBEB] text-[#92400E] shadow-xs border border-[#FDE68A]'
                    : 'text-[#64748B]'
                }`}
              >
                <Crown className="size-3 text-[#D97706]" /> Gold / Premium
              </button>
            </div>

            <div className="relative w-full sm:w-52">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-[#94A3B8]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, city, focus…"
                className="h-10 sm:h-9 w-full rounded-lg border border-[#CBD5E1] bg-white pl-8.5 pr-3 text-xs text-[#0A2540] outline-none focus:border-[#0F5257]"
              />
            </div>
          </div>
        </div>

        {/* Tier explanation strip */}
        <div className="grid gap-2.5 sm:grid-cols-2 text-xs">
          <div className="flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <Award className="size-4 shrink-0 text-[#0F5257] mt-0.5" />
            <div>
              <strong className="text-[#0A2540]">Psychologist</strong>
              <p className="text-[#64748B]">Verified professionals eligible for standard Online &amp; Offline sessions.</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5 rounded-lg border border-[#FDE68A] bg-[#FFFBEB]/70 p-3">
            <Crown className="size-4 shrink-0 text-[#D97706] mt-0.5" />
            <div>
              <strong className="text-[#92400E]">Psychologist Gold / Premium</strong>
              <p className="text-[#92400E]/80">
                Experienced clinicians eligible for both standard (Online, Offline) &amp; premium (At Home) bookings.
              </p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-xs text-[#64748B]">
            <Loader2 className="size-4 animate-spin text-[#0F5257]" /> Loading verified psychologists…
          </div>
        ) : practitioners.length === 0 ? (
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center space-y-2">
            <p className="text-sm font-medium text-[#0A2540]">
              No verified psychologists match this filter right now.
            </p>
            <p className="text-xs text-[#64748B]">
              Try switching service mode or tier filter — or if running locally, seed verified demo clinicians with{' '}
              <code className="font-pro-mono text-[#0F5257]">npm run seed:demo</code> in <code className="font-pro-mono">backend</code>.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {practitioners.map((p) => {
              const isSelected = selected?.practitionerId === p.practitionerId
              const isGold = p.tier === 'psychologist_gold'
              const modePrice = p.pricingByMode[serviceMode]
              return (
                <button
                  key={p.practitionerId}
                  type="button"
                  onClick={() => {
                    setSelected(p)
                    if (!homeCity && p.city) setHomeCity(p.city)
                    setErr('')
                  }}
                  className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                    isSelected
                      ? 'border-2 border-[#0F5257] bg-[#F0FDFA]/60 ring-2 ring-[#0F5257]/10'
                      : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <strong className="text-sm font-semibold text-[#0A2540]">{p.displayName}</strong>
                          {isGold ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#FCD34D] bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#92400E]">
                              <Crown className="size-3" /> Gold / Premium
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#CBD5E1] bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-semibold text-[#334155]">
                              Psychologist
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-[#475569]">
                          {p.category}
                          {p.experienceYears > 0 ? ` · ${p.experienceYears} yrs exp` : ''}
                          {p.qualification ? ` · ${p.qualification}` : ''}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <strong className="font-pro-mono text-sm font-bold text-[#0F5257]">
                          ₹{(modePrice?.totalFeeInr ?? p.baseFeeInr).toLocaleString('en-IN')}
                        </strong>
                        {modePrice && modePrice.servicePremiumInr > 0 && (
                          <span className="block text-[10px] font-medium text-[#B45309]">
                            incl. +₹{modePrice.servicePremiumInr} At Home
                          </span>
                        )}
                      </div>
                    </div>

                    {p.shortBio && (
                      <p className="mt-2 line-clamp-2 text-xs text-[#64748B]">{p.shortBio}</p>
                    )}

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#475569]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3 text-[#64748B]" /> {p.clinicCity || p.city}, {p.state}
                      </span>
                      {p.languages.length > 0 && (
                        <span>· {p.languages.slice(0, 3).join(', ')}</span>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2.5">
                    <div className="flex flex-wrap gap-1">
                      {p.availableServiceModes.map((m) => (
                        <span
                          key={m}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            m === 'at_home'
                              ? 'bg-[#FEF3C7] text-[#92400E]'
                              : 'bg-[#F1F5F9] text-[#334155]'
                          }`}
                        >
                          {m === 'online' ? 'Online' : m === 'offline' ? 'Offline' : 'At Home ★'}
                        </span>
                      ))}
                    </div>
                    <span className="text-[11px] font-semibold text-[#0F5257]">
                      {isSelected ? 'Selected ✓' : 'Select →'}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </section>

      {/* Step 3: Schedule, Optional At-Home Address & Checkout Trigger */}
      {selected && selectedPricing && (
        <form
          onSubmit={handleStartBooking}
          className="rounded-xl border border-[#CBD5E1] bg-white p-4 sm:p-6 shadow-[0_1px_3px_rgba(10,37,64,0.06)] space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
            <div>
              <p className="font-pro-mono text-[11px] font-semibold uppercase tracking-wider text-[#0F5257]">
                Step 3 · Schedule &amp; Confirm
              </p>
              <h2 className="mt-0.5 text-base font-semibold text-[#0A2540]">
                {selected.displayName} ·{' '}
                {serviceMode === 'online'
                  ? 'Online Video Call'
                  : serviceMode === 'offline'
                    ? 'Offline Clinic Visit'
                    : 'At Home (Premium)'}
              </h2>
            </div>
            <span className="font-pro-mono text-sm font-bold text-[#0F5257]">
              Total: ₹{selectedPricing.totalFeeInr.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#1E293B]" htmlFor="bk-date">
                Preferred Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-3 size-4 text-[#64748B]" />
                <input
                  id="bk-date"
                  type="date"
                  required
                  min={new Date().toISOString().slice(0, 10)}
                  value={dateStr}
                  onChange={(e) => setDateStr(e.target.value)}
                  className="h-10.5 w-full rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-3 text-sm text-[#0A2540] outline-none focus:border-[#0F5257]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#1E293B]">Time Slot (IST)</label>
              <div className="grid grid-cols-3 gap-1.5">
                {TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTimeSlot(slot)}
                    className={`h-9 rounded-md border font-pro-mono text-xs font-medium transition-colors ${
                      timeSlot === slot
                        ? 'border-[#0F5257] bg-[#0F5257] text-white'
                        : 'border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#1E293B]">Duration</label>
              <div className="grid grid-cols-3 gap-1.5">
                {([30, 45, 60] as const).map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDurationMin(mins)}
                    className={`inline-flex h-10.5 items-center justify-center gap-1 rounded-lg border text-xs font-medium ${
                      durationMin === mins
                        ? 'border-2 border-[#0F5257] bg-[#F0FDFA] text-[#0F5257]'
                        : 'border-[#CBD5E1] bg-white text-[#475569]'
                    }`}
                  >
                    <Clock className="size-3.5" /> {mins}m
                  </button>
                ))}
              </div>
            </div>
          </div>

          {serviceMode === 'online' && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#99F6E4] bg-[#F0FDFA] px-3.5 py-2.5 text-xs text-[#0F5257]">
              <Video className="size-4 shrink-0 mt-0.5" />
              <span>
                An encrypted <strong>internal video call link</strong> (<code className="font-pro-mono">/video-call/...</code>)
                will be generated and emailed/SMSed to you immediately after payment verification.
              </span>
            </div>
          )}

          {serviceMode === 'offline' && selected.clinicName && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#334155]">
              <Building2 className="size-4 shrink-0 text-[#0F5257] mt-0.5" />
              <span>
                In-person clinic location: <strong className="text-[#0A2540]">{selected.clinicName}</strong> ({selected.clinicCity || selected.city}, {selected.state})
              </span>
            </div>
          )}

          {serviceMode === 'at_home' && (
            <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB]/60 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <strong className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#92400E]">
                  <Home className="size-4" /> Home Visit Address (Encrypted at rest · Premium Service)
                </strong>
                <span className="font-pro-mono text-[11px] font-semibold text-[#B45309]">
                  +₹{selectedPricing.servicePremiumInr.toLocaleString('en-IN')} surcharge
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="House / Flat No., Building, Street *"
                  value={homeLine1}
                  onChange={(e) => setHomeLine1(e.target.value)}
                  className="h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs text-[#0A2540] outline-none focus:border-[#0F5257]"
                />
                <input
                  type="text"
                  placeholder="Landmark / Locality (Optional)"
                  value={homeLine2}
                  onChange={(e) => setHomeLine2(e.target.value)}
                  className="h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs text-[#0A2540] outline-none focus:border-[#0F5257]"
                />
                <input
                  type="text"
                  required
                  placeholder="City *"
                  value={homeCity}
                  onChange={(e) => setHomeCity(e.target.value)}
                  className="h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs text-[#0A2540] outline-none focus:border-[#0F5257]"
                />
                <input
                  type="text"
                  required
                  maxLength={6}
                  inputMode="numeric"
                  placeholder="6-digit Indian PIN code *"
                  value={homePincode}
                  onChange={(e) => setHomePincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 font-pro-mono text-xs text-[#0A2540] outline-none focus:border-[#0F5257]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#1E293B]" htmlFor="bk-notes">
              Brief note for your psychologist <span className="font-normal text-[#64748B]">(Optional)</span>
            </label>
            <textarea
              id="bk-notes"
              rows={2}
              maxLength={500}
              value={clientNotes}
              onChange={(e) => setClientNotes(e.target.value)}
              placeholder="Anything you'd like your clinician to know ahead of the session…"
              className="w-full rounded-lg border border-[#CBD5E1] bg-white p-3 text-xs text-[#0A2540] outline-none focus:border-[#0F5257]"
            />
          </div>

          {/* Transparent Pricing Summary */}
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#475569]">
                {selected.tierLabel} Session Fee ({durationMin} min)
              </span>
              <span className="font-pro-mono font-semibold text-[#0A2540]">
                ₹{selectedPricing.baseFeeInr.toLocaleString('en-IN')}
              </span>
            </div>
            {selectedPricing.servicePremiumInr > 0 && (
              <div className="flex justify-between">
                <span className="font-medium text-[#B45309]">At Home Premium Service Fee</span>
                <span className="font-pro-mono font-semibold text-[#B45309]">
                  +₹{selectedPricing.servicePremiumInr.toLocaleString('en-IN')}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-[#E2E8F0] pt-2 text-sm font-semibold">
              <span className="text-[#0A2540]">Total Payable</span>
              <span className="font-pro-mono text-[#0F5257]">
                ₹{selectedPricing.totalFeeInr.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {err && (
            <div className="flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              <AlertCircle className="size-4 shrink-0" />
              <span>{err}</span>
            </div>
          )}

          {!seeker ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1E3A8A]">
                <UserRound className="size-4 shrink-0" />
                <span>Sign in to lock your slot &amp; receive your booking link</span>
              </div>
              <Link
                href="/login?next=/seeker"
                className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-[#0F5257] px-4 text-xs font-semibold text-white hover:bg-[#0B3F43] no-underline shrink-0"
              >
                Sign in <ArrowRight className="size-3.5" />
              </Link>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                <Sparkles className="size-3.5 text-[#0F5257]" /> Booking as <strong className="text-[#0A2540]">{seeker.displayAlias}</strong>
              </span>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#0F5257] px-5 text-sm font-semibold text-white hover:bg-[#0B3F43] disabled:opacity-60"
              >
                {creating ? (
                  <>
                    <Loader2 className="size-4 animate-spin" /> Initializing Payment…
                  </>
                ) : (
                  <>
                    Proceed to Pay ₹{selectedPricing.totalFeeInr.toLocaleString('en-IN')} <ArrowRight className="size-4" />
                  </>
                )}
              </button>
            </div>
          )}
        </form>
      )}

      {/* Payment Gateway Modal */}
      <PaymentCheckoutModal
        open={checkoutOpen}
        title={`Pay for ${pendingBooking?.serviceModeLabel || 'Consultation'} Session`}
        subtitle={
          pendingBooking
            ? `${pendingBooking.practitionerName} (${pendingBooking.practitionerTierLabel})`
            : ''
        }
        order={pendingOrder}
        lineItems={
          pendingBooking
            ? [
                {
                  label: `${pendingBooking.practitionerTierLabel} Session`,
                  amountInr: pendingBooking.baseFeeInr,
                },
                ...(pendingBooking.servicePremiumInr > 0
                  ? [
                      {
                        label: 'At Home Premium Service Surcharge',
                        amountInr: pendingBooking.servicePremiumInr,
                        highlight: true,
                      },
                    ]
                  : []),
              ]
            : []
        }
        onClose={() => setCheckoutOpen(false)}
        onVerified={handlePaymentVerified}
      />
    </div>
  )
}
