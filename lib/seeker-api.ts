// Typed HTTP client for `/api/v1/seekers/*` (strictly regular users / seekers ONLY).
// Uses HttpOnly session cookies (`credentials: 'include'`) + double-submit `pb_seeker_csrf` header.
// Never persists JWTs in localStorage.

import { API_BASE } from '@/lib/api'

const SEEKER_BASE = `${API_BASE.replace(/\/+$/, '')}/seekers`
const OAUTH_BASE = `${API_BASE.replace(/\/+$/, '')}/oauth`

let memoryCsrfToken: string | null = null

function readCsrfCookie(): string | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie
    .split(';')
    .map((p) => p.trim())
    .find((p) => p.startsWith('pb_seeker_csrf='))
  return match ? decodeURIComponent(match.slice('pb_seeker_csrf='.length)) : null
}

export function getSeekerCsrfToken(): string | null {
  return readCsrfCookie() || memoryCsrfToken
}

export function setSeekerMemoryCsrfToken(token: string | null) {
  memoryCsrfToken = token
}

function getCsrfToken(): string | null {
  return getSeekerCsrfToken()
}

export class SeekerApiError extends Error {
  status: number
  code: string

  constructor(message: string, status: number, code = 'REQUEST_FAILED') {
    super(message)
    this.status = status
    this.code = code
  }
}

export const SEEKER_OAUTH_ERROR_MESSAGES: Record<string, string> = {
  role_not_allowed:
    'Google one-click sign-in is only available for regular user accounts. Practitioners must sign in via OTP and Admins must sign in with email & password.',
  google_not_configured:
    'Google sign-in is temporarily unavailable. Please sign in with your email or phone number.',
  access_denied: 'Google sign-in was cancelled before completion.',
  invalid_state: 'Your sign-in verification expired. Please click "Continue with Google" again.',
  account_inactive: 'This user account is suspended or deactivated. Please contact support.',
  email_unverified: 'Your Google account email must be verified before signing in.',
  account_conflict: 'This Google account conflicts with an existing account record. Please contact support.',
  oauth_failed: 'Google sign-in could not be completed. Please try again.',
}

export function getOAuthErrorMessage(code: string | null | undefined): string {
  if (!code) return ''
  return SEEKER_OAUTH_ERROR_MESSAGES[code] || SEEKER_OAUTH_ERROR_MESSAGES.oauth_failed
}

let refreshInFlight: Promise<boolean> | null = null

export async function refreshSeekerSession(): Promise<boolean> {
  return tryRefreshSession()
}

async function tryRefreshSession(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight
  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${SEEKER_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      if (!res.ok) return false
      const payload = await res.json().catch(() => ({}))
      if (payload?.data?.csrfToken) {
        memoryCsrfToken = payload.data.csrfToken
      }
      return Boolean(payload?.success)
    } catch {
      return false
    } finally {
      refreshInFlight = null
    }
  })()
  return refreshInFlight
}

async function seekerFetch<T>(path: string, opts: RequestInit = {}, retried = false): Promise<T> {
  const method = (opts.method || 'GET').toUpperCase()
  const headers: Record<string, string> = {
    ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
    ...((opts.headers as Record<string, string>) || {}),
  }

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = getCsrfToken()
    if (csrf) headers['X-CSRF-Token'] = csrf
  }

  const res = await fetch(`${SEEKER_BASE}${path}`, {
    ...opts,
    method,
    credentials: 'include',
    headers,
  })

  if (res.status === 401 && !retried && path !== '/auth/refresh') {
    const refreshed = await tryRefreshSession()
    if (refreshed) {
      return seekerFetch<T>(path, opts, true)
    }
  }

  const payload = await res.json().catch(() => ({}))
  if (!res.ok || payload?.success === false) {
    const errObj = payload?.error || {}
    throw new SeekerApiError(
      errObj.message || `Request failed (${res.status})`,
      res.status,
      errObj.code || 'REQUEST_FAILED',
    )
  }

  if (payload?.data?.csrfToken) {
    memoryCsrfToken = payload.data.csrfToken
  }
  return payload.data as T
}

export type ConditionalFetchResult<T> =
  | { status: 'not_modified'; etag: string | null }
  | { status: 'modified'; data: T; etag: string | null }

async function seekerFetchConditional<T>(
  path: string,
  etag?: string | null,
  retried = false,
): Promise<ConditionalFetchResult<T>> {
  const headers: Record<string, string> = {}
  if (etag) {
    headers['If-None-Match'] = etag
  }

  const res = await fetch(`${SEEKER_BASE}${path}`, {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    headers,
  })

  if (res.status === 401 && !retried && path !== '/auth/refresh') {
    const refreshed = await tryRefreshSession()
    if (refreshed) {
      return seekerFetchConditional<T>(path, etag, true)
    }
  }

  const nextEtag = res.headers.get('etag') || etag || null
  if (res.status === 304) {
    return { status: 'not_modified', etag: nextEtag }
  }

  const payload = await res.json().catch(() => ({}))
  if (!res.ok || payload?.success === false) {
    const errObj = payload?.error || {}
    throw new SeekerApiError(
      errObj.message || `Request failed (${res.status})`,
      res.status,
      errObj.code || 'REQUEST_FAILED',
    )
  }

  if (payload?.data?.csrfToken) {
    memoryCsrfToken = payload.data.csrfToken
  }
  return { status: 'modified', data: payload.data as T, etag: nextEtag }
}

export interface SeekerGoogleStatus {
  provider: 'google'
  configured: boolean
  enabled: boolean
  allowedRole: 'seeker'
  excludedRoles: string[]
}

export interface SeekerSessionItem {
  caseId: string
  sessionId: string | null
  alias: string
  lang: 'hi' | 'en' | string
  status: string
  durationSec: number | null
  helpedVote: boolean | null
  endedAt: string | null
  createdAt: string
}

export interface SeekerProfile {
  accountId: string
  role: 'seeker'
  email: string | null
  maskedEmail: string | null
  maskedPhone?: string | null
  authProvider: string
  status: string
  displayAlias: string
  preferredLanguages: string[]
  genderPref: 'any' | 'female' | 'male' | 'nonbinary' | null
  remindersOptIn: boolean
  emailVerified: boolean
  phoneVerified?: boolean
  hasAvatar?: boolean
  avatarUrl?: string | null
  avatarPath?: string | null
  lastLoginAt: string | null
  createdAt: string
  recentSessions?: SeekerSessionItem[]
}

export function resolveSeekerAvatarUrl(profile: SeekerProfile | null | undefined): string | null {
  if (!profile?.hasAvatar) return null
  if (profile.avatarPath) {
    return `${API_BASE.replace(/\/+$/, '')}${profile.avatarPath}`
  }
  return profile.avatarUrl || null
}

export interface SeekerOtpSendResponse {
  channel: 'email' | 'phone'
  maskedPhone?: string
  maskedEmail?: string
  maskedTarget: string
  expiresInSec: number
  resendAfterSec: number
  deliveryMode: string
  provider: string
  isExistingUser: boolean
  note?: string
  devOtp?: string
}

export interface SeekerPhoneOtpSendResponse {
  channel: 'phone'
  maskedPhone: string
  maskedTarget: string
  expiresInSec: number
  resendAfterSec: number
  deliveryMode: string
  provider: string
  isExistingUser: boolean
  note?: string
  devOtp?: string
}

export interface SeekerPhoneOtpVerifyResponse {
  user: SeekerProfile
  csrfToken: string
  isNewAccount: boolean
}

export type SeekerOtpVerifyResponse = SeekerPhoneOtpVerifyResponse

export const seekerApi = {
  async getGoogleStatus(): Promise<SeekerGoogleStatus> {
    const res = await fetch(`${OAUTH_BASE}/google/status`, { credentials: 'include' })
    const payload = await res.json().catch(() => ({}))
    if (!res.ok || payload?.success === false) {
      const errObj = payload?.error || {}
      throw new SeekerApiError(
        errObj.message || `Request failed (${res.status})`,
        res.status,
        errObj.code || 'REQUEST_FAILED',
      )
    }
    return payload.data as SeekerGoogleStatus
  },

  async getGoogleStatusConditional(
    etag?: string | null,
  ): Promise<ConditionalFetchResult<SeekerGoogleStatus>> {
    const headers: Record<string, string> = {}
    if (etag) headers['If-None-Match'] = etag
    const res = await fetch(`${OAUTH_BASE}/google/status`, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers,
    })
    const nextEtag = res.headers.get('etag') || etag || null
    if (res.status === 304) {
      return { status: 'not_modified', etag: nextEtag }
    }
    const payload = await res.json().catch(() => ({}))
    if (!res.ok || payload?.success === false) {
      const errObj = payload?.error || {}
      throw new SeekerApiError(
        errObj.message || `Request failed (${res.status})`,
        res.status,
        errObj.code || 'REQUEST_FAILED',
      )
    }
    return { status: 'modified', data: payload.data as SeekerGoogleStatus, etag: nextEtag }
  },

  /**
   * Builds the one-click browser navigation URL handled 100% server-side by
   * `/api/v1/oauth/google/start` (strictly regular user / seeker accounts).
   */
  getGoogleStartUrl(opts: { next?: string; deviceUuid?: string } = {}): string {
    const params = new URLSearchParams()
    if (opts.next) params.set('next', opts.next)
    if (opts.deviceUuid) params.set('device_uuid', opts.deviceUuid)
    const qs = params.toString()
    return `${OAUTH_BASE}/google/start${qs ? `?${qs}` : ''}`
  },

  async sendLoginOtp(params: { identifier: string; displayAlias?: string }): Promise<SeekerOtpSendResponse> {
    return seekerFetch<SeekerOtpSendResponse>('/auth/send-otp', {
      method: 'POST',
      body: JSON.stringify(params),
    })
  },

  async verifyLoginOtp(params: {
    identifier: string
    code: string
    displayAlias?: string
    deviceUuid?: string
  }): Promise<SeekerOtpVerifyResponse> {
    return seekerFetch<SeekerOtpVerifyResponse>('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify(params),
    })
  },

  async sendPhoneOtp(params: { phone: string; displayAlias?: string }): Promise<SeekerPhoneOtpSendResponse> {
    return seekerFetch<SeekerPhoneOtpSendResponse>('/auth/phone/send-otp', {
      method: 'POST',
      body: JSON.stringify(params),
    })
  },

  async verifyPhoneOtp(params: {
    phone: string
    code: string
    displayAlias?: string
    deviceUuid?: string
  }): Promise<SeekerPhoneOtpVerifyResponse> {
    return seekerFetch<SeekerPhoneOtpVerifyResponse>('/auth/phone/verify-otp', {
      method: 'POST',
      body: JSON.stringify(params),
    })
  },

  async getMe(): Promise<SeekerProfile> {
    return seekerFetch<SeekerProfile>('/me')
  },

  async getMeConditional(etag?: string | null): Promise<ConditionalFetchResult<SeekerProfile>> {
    // Only send If-None-Match when CSRF token is already available (cookie on same-origin
    // or memory fallback); if absent on a cross-origin reload, fetch 200 once to hydrate CSRF.
    const effectiveEtag = etag && getSeekerCsrfToken() ? etag : null
    return seekerFetchConditional<SeekerProfile>('/me', effectiveEtag)
  },

  async updateProfile(patch: {
    displayAlias?: string
    preferredLanguages?: string[]
    genderPref?: 'any' | 'female' | 'male' | 'nonbinary' | null
    remindersOptIn?: boolean
  }): Promise<SeekerProfile> {
    return seekerFetch<SeekerProfile>('/me', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    })
  },

  async logout(allDevices = false): Promise<{ loggedOut: boolean }> {
    const res = await seekerFetch<{ loggedOut: boolean }>('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ allDevices }),
    })
    memoryCsrfToken = null
    return res
  },
}
