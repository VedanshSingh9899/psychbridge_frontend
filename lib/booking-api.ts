// Typed HTTP client for `/api/v1/bookings/*` and `/api/v1/payments/*`.
// Strictly client-safe service modes: 'online' | 'offline' | 'at_home' (NO 'hybrid').

import { API_BASE } from '@/lib/api'
import { getSeekerCsrfToken } from '@/lib/seeker-api'

const ROOT_BASE = API_BASE.replace(/\/+$/, '')

function readProCsrfCookie(): string | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie
    .split(';')
    .map((p) => p.trim())
    .find((p) => p.startsWith('pb_csrf='))
  return match ? decodeURIComponent(match.slice('pb_csrf='.length)) : null
}

export class BookingApiError extends Error {
  status: number
  code: string

  constructor(message: string, status: number, code = 'REQUEST_FAILED') {
    super(message)
    this.status = status
    this.code = code
  }
}

async function apiFetch<T>(
  path: string,
  opts: RequestInit = {},
  csrfSource: 'seeker' | 'practitioner' = 'seeker',
): Promise<T> {
  const method = (opts.method || 'GET').toUpperCase()
  const headers: Record<string, string> = {
    ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
    ...((opts.headers as Record<string, string>) || {}),
  }

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = csrfSource === 'practitioner' ? readProCsrfCookie() : getSeekerCsrfToken()
    if (csrf) headers['X-CSRF-Token'] = csrf
  }

  const res = await fetch(`${ROOT_BASE}${path}`, {
    ...opts,
    method,
    credentials: 'include',
    headers,
  })

  const payload = await res.json().catch(() => ({}))
  if (!res.ok || payload?.success === false) {
    const errObj = payload?.error || {}
    throw new BookingApiError(
      errObj.message || `Request failed (${res.status})`,
      res.status,
      errObj.code || 'REQUEST_FAILED',
    )
  }

  return payload.data as T
}

export type ClientServiceMode = 'online' | 'offline' | 'at_home'
export type PractitionerTier = 'psychologist' | 'psychologist_gold'

export interface ServiceModeOption {
  id: ClientServiceMode
  label: string
  badge?: string
  subtitle: string
  isPremium: boolean
  requiresGoldTier: boolean
  defaultSurchargeInr?: number
}

export interface PractitionerTierOption {
  id: PractitionerTier
  label: string
  shortLabel: string
  description: string
  isPremiumEligible: boolean
  eligibleServiceModes: ClientServiceMode[]
  defaultBaseFeeInr: number
}

export interface BookingPricing {
  baseFeeInr: number
  servicePremiumInr: number
  totalFeeInr: number
  isPremiumService: boolean
  currency: string
}

export interface BookablePractitioner {
  practitionerId: string
  displayName: string
  fullLegalName: string
  category: string
  tier: PractitionerTier
  tierLabel: string
  tierShortLabel: string
  isPremiumEligible: boolean
  qualification: string | null
  experienceYears: number
  statutoryGroup: string | null
  city: string
  state: string
  clinicName: string | null
  clinicCity: string | null
  languages: string[]
  focusAreas: string[]
  therapeuticApproaches: string[]
  shortBio: string | null
  availabilityMode: string
  availableServiceModes: ClientServiceMode[]
  baseFeeInr: number
  atHomeSurchargeInr: number | null
  pricingByMode: Partial<Record<ClientServiceMode, BookingPricing>>
}

export interface TalkAnonymouslyPlan {
  id: string
  label: string
  shortLabel: string
  description: string
  amountInr: number
  durationMin: number
  wrapAtSec: number
  hardCloseAtSec: number
  badge?: string
}

export interface PaymentGatewayConfig {
  provider: 'placeholder' | 'razorpay' | 'stripe'
  mode: 'placeholder' | 'live'
  isPlaceholder: boolean
  keyId: string
  currency: string
  supportedMethods: string[]
  atHomePremiumSurchargeInr: number
  talkAnonymouslyPlans: TalkAnonymouslyPlan[]
}

export interface PaymentOrder {
  id: string
  purpose: 'session_booking' | 'talk_anonymously'
  bookingId?: string | null
  supportCaseId?: string | null
  planCode?: string | null
  provider: string
  providerMode: 'placeholder' | 'live'
  providerOrderId: string
  providerPaymentId?: string | null
  keyId: string
  amountInr: number
  amountPaise: number
  currency: string
  status: 'created' | 'authorized' | 'captured' | 'failed' | 'refunded' | 'expired'
  paymentMethod?: string | null
  signatureVerified?: boolean
  paidAt?: string | null
  createdAt: string
}

export interface BookingItem {
  id: string
  practitionerId: string
  practitionerName: string
  practitionerCategory?: string | null
  practitionerTier: PractitionerTier
  practitionerTierLabel: string
  serviceMode: ClientServiceMode
  serviceModeLabel: string
  isPremiumService: boolean
  scheduledStartAt: string
  scheduledEndAt: string
  durationMin?: number
  baseFeeInr: number
  servicePremiumInr: number
  totalFeeInr: number
  status: string
  paymentStatus: string
  paymentOrderId: string | null
  paymentReference?: string | null
  videoRoomId: string | null
  videoCallPath: string | null
  videoCallUrl: string | null
  videoLinkSentAt: string | null
  clinicName?: string | null
  clinicCity?: string | null
  maskedHomeAddress?: string | null
  homeCity?: string | null
  homePincode?: string | null
  createdAt: string
}

export interface PractitionerBookingItem {
  id: string
  seekerAlias: string
  serviceMode: ClientServiceMode
  serviceModeLabel: string
  isPremiumService: boolean
  practitionerTier: PractitionerTier
  scheduledStartAt: string
  scheduledEndAt: string
  totalFeeInr: number
  status: string
  paymentStatus: string
  videoRoomId: string | null
  videoCallPath: string | null
  videoCallUrl: string | null
  homeVisitAddress: string | null
  homeCity: string | null
  homePincode: string | null
  clientNotes: string | null
  createdAt: string
}

export interface VideoRoomInfo {
  roomId: string
  bookingId: string
  participantRole: 'seeker' | 'practitioner'
  practitionerName: string
  practitionerCategory: string
  practitionerTier: PractitionerTier
  practitionerTierLabel: string
  seekerAlias: string
  scheduledStartAt: string
  scheduledEndAt: string
  status: string
  videoCallPath: string
  videoCallUrl: string
}

export interface BookingCatalog {
  serviceModes: ServiceModeOption[]
  tiers: PractitionerTierOption[]
  defaultAtHomeSurchargeInr: number
  paymentGateway: PaymentGatewayConfig
}

export interface PaymentVerifyResult {
  verified: boolean
  idempotent?: boolean
  paymentOrder: PaymentOrder
  booking?: BookingItem
  notification?: {
    delivered: boolean
    channel: string
    mode: string
    maskedTarget?: string | null
  }
  talkPass?: {
    paymentOrderId: string
    planCode: string
    plan: TalkAnonymouslyPlan
    readyToJoin: boolean
  }
}

export const bookingApi = {
  async getCatalog(): Promise<BookingCatalog> {
    return apiFetch<BookingCatalog>('/bookings/catalog')
  },

  async listPractitioners(params: {
    serviceMode?: ClientServiceMode | ''
    tier?: PractitionerTier | ''
    lang?: string
    q?: string
  } = {}): Promise<{ items: BookablePractitioner[]; total: number; catalog: BookingCatalog }> {
    const qs = new URLSearchParams()
    if (params.serviceMode) qs.set('serviceMode', params.serviceMode)
    if (params.tier) qs.set('tier', params.tier)
    if (params.lang) qs.set('lang', params.lang)
    if (params.q?.trim()) qs.set('q', params.q.trim())
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return apiFetch(`/bookings/practitioners${suffix}`)
  },

  async createBooking(payload: {
    practitionerId: string
    serviceMode: ClientServiceMode
    scheduledStartAt: string
    durationMin?: 30 | 45 | 60
    homeAddress?: { line1: string; line2?: string; city: string; pincode: string }
    clientNotes?: string
  }): Promise<{ booking: BookingItem; paymentOrder: PaymentOrder }> {
    return apiFetch('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async getMyBookings(): Promise<{ items: BookingItem[] }> {
    return apiFetch('/bookings/mine')
  },

  async getPractitionerBookings(): Promise<{ items: PractitionerBookingItem[] }> {
    return apiFetch('/bookings/practitioner', {}, 'practitioner')
  },

  async cancelBooking(
    bookingId: string,
    actor: 'seeker' | 'practitioner' = 'seeker',
  ): Promise<{ id: string; status: string }> {
    return apiFetch(
      `/bookings/${encodeURIComponent(bookingId)}/cancel`,
      { method: 'POST', body: JSON.stringify({}) },
      actor,
    )
  },

  async getVideoRoom(roomId: string): Promise<VideoRoomInfo> {
    return apiFetch(`/bookings/video-rooms/${encodeURIComponent(roomId)}`)
  },

  async getPaymentConfig(): Promise<PaymentGatewayConfig> {
    return apiFetch('/payments/config')
  },

  async createPaymentOrder(payload: {
    purpose: 'session_booking' | 'talk_anonymously'
    bookingId?: string
    planId?: string
    deviceUuid?: string
    lang?: string
  }): Promise<{ paymentOrder: PaymentOrder; plan?: TalkAnonymouslyPlan }> {
    return apiFetch('/payments/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async completePlaceholderPayment(
    orderId: string,
    payload: { paymentMethod?: string; deviceUuid?: string } = {},
  ): Promise<PaymentVerifyResult> {
    return apiFetch(`/payments/orders/${encodeURIComponent(orderId)}/placeholder-complete`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async verifyPayment(payload: {
    orderId: string
    providerPaymentId: string
    providerSignature: string
    paymentMethod?: string
    deviceUuid?: string
  }): Promise<PaymentVerifyResult> {
    return apiFetch('/payments/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
}
