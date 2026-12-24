// Practitioner Portal local-first cache and reference-preserving diff-merge engine.
// Eliminates blank loading spinners on reloads and Render cold starts by hydrating
// safe, non-sensitive clinician display state immediately before first paint, then
// revalidating in the background via RFC 9110 ETag (`If-None-Match` -> `304 Not Modified`).
//
// Security & DPDP Act 2023 invariants:
// - NEVER persists JWTs, refresh tokens, CSRF tokens, OTPs, raw emails, raw phone numbers,
//   residential/clinic addresses, decrypted client home-visit addresses, or clinical notes.
// - Account-scoped (`accountId`) and purged immediately on Sign Out, 401/403, or account switch.
// - Strictly isolated to the Practitioner portal (`/professional/*`).

import type { PractitionerBookingItem } from '@/lib/booking-api'
import type { PractitionerMeResponse } from '@/lib/professional-registration-api'

const CACHE_VERSION = 1
const KEY_PREFIX = 'pb_pro_cache_v1:'

const KEYS = {
  PRO_ME: `${KEY_PREFIX}me`,
  PRO_BOOKINGS: `${KEY_PREFIX}bookings`,
  PRO_DRAFT_HINT: `${KEY_PREFIX}draft_hint`,
} as const

export interface ProCachedEntry<T> {
  v: number
  etag: string | null
  savedAt: number
  accountId?: string | null
  data: T
}

export interface ProObjectDiffResult<T> {
  value: T
  changed: boolean
  changedFields: string[]
}

export interface ProListDiffResult<T> {
  value: T[]
  changed: boolean
  addedIds: string[]
  updatedIds: string[]
  removedIds: string[]
  orderChanged: boolean
}

export interface ProDraftHint {
  hasDraft: boolean
  verificationStage?: string
  updatedAt: number
}

// ---------------------------------------------------------------------------
// 1. Pure structural diff & reference-preserving merge utilities
// ---------------------------------------------------------------------------

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

export function proDeepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== typeof b || a === null || b === null) return false

  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false
    for (let i = 0; i < a.length; i += 1) {
      if (!proDeepEqual(a[i], b[i])) return false
    }
    return true
  }

  if (isPlainObject(a) && isPlainObject(b)) {
    const keysA = Object.keys(a)
    const keysB = Object.keys(b)
    if (keysA.length !== keysB.length) return false
    for (const k of keysA) {
      if (!Object.prototype.hasOwnProperty.call(b, k)) return false
      if (!proDeepEqual(a[k], b[k])) return false
    }
    return true
  }

  return false
}

export interface ProMergeObjectOptions {
  listKeyMaps?: Record<string, (item: Record<string, unknown>) => string>
}

export function mergeProObjectDiff<T extends Record<string, unknown>>(
  prev: T | null | undefined,
  next: T,
  opts: ProMergeObjectOptions = {},
): ProObjectDiffResult<T> {
  if (!prev) {
    return { value: next, changed: true, changedFields: Object.keys(next) }
  }

  const keySet = new Set([...Object.keys(prev), ...Object.keys(next)])
  const merged: Record<string, unknown> = {}
  const changedFields: string[] = []

  for (const key of keySet) {
    const hasPrev = Object.prototype.hasOwnProperty.call(prev, key)
    const hasNext = Object.prototype.hasOwnProperty.call(next, key)
    const prevVal = prev[key]
    const nextVal = next[key]

    if (!hasNext) {
      if (hasPrev && prevVal !== undefined) {
        changedFields.push(key)
      }
      continue
    }

    const listKeyFn = opts.listKeyMaps?.[key]
    if (listKeyFn && Array.isArray(prevVal) && Array.isArray(nextVal)) {
      const listRes = mergeProListById(
        prevVal as Record<string, unknown>[],
        nextVal as Record<string, unknown>[],
        listKeyFn,
      )
      merged[key] = listRes.value
      if (listRes.changed) changedFields.push(key)
      continue
    }

    if (isPlainObject(prevVal) && isPlainObject(nextVal)) {
      const subRes = mergeProObjectDiff(prevVal, nextVal)
      merged[key] = subRes.value
      if (subRes.changed) changedFields.push(key)
      continue
    }

    if (hasPrev && proDeepEqual(prevVal, nextVal)) {
      merged[key] = prevVal
    } else {
      merged[key] = nextVal
      changedFields.push(key)
    }
  }

  if (changedFields.length === 0) {
    return { value: prev, changed: false, changedFields: [] }
  }

  return { value: merged as T, changed: true, changedFields }
}

export function mergeProListById<T extends Record<string, unknown>>(
  prev: readonly T[] | null | undefined,
  next: readonly T[],
  getId: (item: T) => string,
): ProListDiffResult<T> {
  if (!prev) {
    return {
      value: [...next],
      changed: true,
      addedIds: next.map(getId),
      updatedIds: [],
      removedIds: [],
      orderChanged: false,
    }
  }

  const prevMap = new Map<string, T>()
  const prevOrder: string[] = []
  for (const item of prev) {
    const id = getId(item)
    prevMap.set(id, item)
    prevOrder.push(id)
  }

  const nextIdSet = new Set<string>()
  const addedIds: string[] = []
  const updatedIds: string[] = []
  const mergedList: T[] = []

  for (const nextItem of next) {
    const id = getId(nextItem)
    nextIdSet.add(id)
    const prevItem = prevMap.get(id)
    if (!prevItem) {
      addedIds.push(id)
      mergedList.push(nextItem)
      continue
    }
    const diff = mergeProObjectDiff(prevItem, nextItem)
    if (diff.changed) {
      updatedIds.push(id)
      mergedList.push(diff.value)
    } else {
      mergedList.push(prevItem)
    }
  }

  const removedIds = prevOrder.filter((id) => !nextIdSet.has(id))
  const orderChanged =
    prev.length === next.length &&
    addedIds.length === 0 &&
    removedIds.length === 0 &&
    next.some((item, idx) => getId(item) !== prevOrder[idx])

  const changed =
    addedIds.length > 0 || updatedIds.length > 0 || removedIds.length > 0 || orderChanged

  if (!changed) {
    return {
      value: prev as T[],
      changed: false,
      addedIds: [],
      updatedIds: [],
      removedIds: [],
      orderChanged: false,
    }
  }

  return {
    value: mergedList,
    changed: true,
    addedIds,
    updatedIds,
    removedIds,
    orderChanged,
  }
}

// ---------------------------------------------------------------------------
// 2. Storage layer (memory mirror + safe localStorage persistence)
// ---------------------------------------------------------------------------

const memoryCache = new Map<string, ProCachedEntry<unknown>>()

function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function readEntry<T>(key: string): ProCachedEntry<T> | null {
  const mem = memoryCache.get(key)
  if (mem && mem.v === CACHE_VERSION) {
    return mem as ProCachedEntry<T>
  }

  const storage = getStorage()
  if (!storage) return null

  try {
    const raw = storage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as ProCachedEntry<T>
    if (!parsed || parsed.v !== CACHE_VERSION || parsed.data === undefined) {
      storage.removeItem(key)
      return null
    }
    memoryCache.set(key, parsed as ProCachedEntry<unknown>)
    return parsed
  } catch {
    try {
      storage.removeItem(key)
    } catch {
      /* ignore */
    }
    return null
  }
}

function writeEntry<T>(
  key: string,
  memoryData: T,
  storageData: T,
  etag: string | null,
  accountId?: string | null,
): ProCachedEntry<T> {
  const now = Date.now()
  const memEntry: ProCachedEntry<T> = {
    v: CACHE_VERSION,
    etag: etag ?? null,
    savedAt: now,
    ...(accountId !== undefined ? { accountId } : {}),
    data: memoryData,
  }
  memoryCache.set(key, memEntry as ProCachedEntry<unknown>)

  const storage = getStorage()
  if (storage) {
    try {
      const persistedEntry: ProCachedEntry<T> = {
        v: CACHE_VERSION,
        etag: etag ?? null,
        savedAt: now,
        ...(accountId !== undefined ? { accountId } : {}),
        data: storageData,
      }
      storage.setItem(key, JSON.stringify(persistedEntry))
    } catch {
      // Storage full or restricted — keep in-memory cache working without crashing UI
    }
  }
  return memEntry
}

function touchEntryEtag(key: string, etag: string | null): void {
  const existing = readEntry<unknown>(key)
  if (!existing) return
  const nextEtag = etag || existing.etag
  const updatedMem: ProCachedEntry<unknown> = { ...existing, etag: nextEtag, savedAt: Date.now() }
  memoryCache.set(key, updatedMem)

  const storage = getStorage()
  if (storage) {
    try {
      const raw = storage.getItem(key)
      if (raw) {
        const parsed = JSON.parse(raw) as ProCachedEntry<unknown>
        parsed.etag = nextEtag
        parsed.savedAt = updatedMem.savedAt
        storage.setItem(key, JSON.stringify(parsed))
      }
    } catch {
      /* ignore */
    }
  }
}

function removeEntry(key: string): void {
  memoryCache.delete(key)
  const storage = getStorage()
  if (!storage) return
  try {
    storage.removeItem(key)
  } catch {
    /* ignore */
  }
}

// ---------------------------------------------------------------------------
// 3. Sanitizers (keep localStorage strictly free of sensitive PII & tokens)
// ---------------------------------------------------------------------------

export function sanitizePractitionerMeForCache(me: PractitionerMeResponse): PractitionerMeResponse {
  return {
    accountId: me.accountId,
    role: me.role,
    accountStatus: me.accountStatus,
    hasPassword: Boolean(me.hasPassword),
    authProvider: me.authProvider,
    temporaryLoginId: me.temporaryLoginId ?? null,
    provisionalWorkspaceId: me.provisionalWorkspaceId ?? null,
    applicationId: me.applicationId ?? null,
    verificationStage: me.verificationStage,
    isPubliclyListed: Boolean(me.isPubliclyListed),
    availabilityMode: me.availabilityMode,
    contact: {
      maskedEmail: me.contact?.maskedEmail ?? null,
      maskedPhone: me.contact?.maskedPhone ?? null,
      emailVerified: Boolean(me.contact?.emailVerified),
      phoneVerified: Boolean(me.contact?.phoneVerified),
    },
    profile: {
      fullLegalName: me.profile?.fullLegalName || '',
      publicAlias: me.profile?.publicAlias ?? null,
      dob: '',
      gender: me.profile?.gender || '',
      state: me.profile?.state || '',
      city: me.profile?.city || '',
      linkedinUrl: me.profile?.linkedinUrl ?? null,
      isStudentIntern: Boolean(me.profile?.isStudentIntern),
      category: me.profile?.category ?? null,
      customCategory: me.profile?.customCategory ?? null,
      languages: Array.isArray(me.profile?.languages) ? [...me.profile.languages] : [],
      focusAreas: Array.isArray(me.profile?.focusAreas) ? [...me.profile.focusAreas] : [],
      therapeuticApproaches: Array.isArray(me.profile?.therapeuticApproaches)
        ? [...me.profile.therapeuticApproaches]
        : [],
      consultationMode: me.profile?.consultationMode ?? null,
      practitionerTier: me.profile?.practitionerTier,
      tierLabel: me.profile?.tierLabel,
      isPremiumEligible: me.profile?.isPremiumEligible,
      serviceModes: Array.isArray(me.profile?.serviceModes) ? [...me.profile.serviceModes] : undefined,
      atHomeSurchargeInr: me.profile?.atHomeSurchargeInr,
      sessionFeeInr: me.profile?.sessionFeeInr ?? null,
      optInTalkNow: Boolean(me.profile?.optInTalkNow),
      shortBio: me.profile?.shortBio ?? null,
      maskedPayoutUpi: me.profile?.maskedPayoutUpi ?? null,
      payoutVerified: Boolean(me.profile?.payoutVerified),
      submittedAt: me.profile?.submittedAt ?? null,
      verifiedAt: me.profile?.verifiedAt ?? null,
    },
    credentials: me.credentials
      ? {
          statutoryGroup: me.credentials.statutoryGroup,
          highestQualification: me.credentials.highestQualification,
          universityName: me.credentials.universityName,
          qualifyingYear: me.credentials.qualifyingYear,
          degreeMode: me.credentials.degreeMode,
          experienceYears: me.credentials.experienceYears,
          licenseNumber: me.credentials.licenseNumber ?? null,
          stateMedicalCouncil: me.credentials.stateMedicalCouncil ?? null,
          psvStatus: me.credentials.psvStatus,
        }
      : null,
    documents: Array.isArray(me.documents)
      ? me.documents.map((d) => ({
          id: d.id,
          kind: d.kind,
          originalFilename: d.originalFilename,
          mimeType: d.mimeType,
          sizeBytes: d.sizeBytes,
          storageAddress: null,
          processingStatus: d.processingStatus,
          reviewStatus: d.reviewStatus,
          rejectionNote: d.rejectionNote ?? null,
        }))
      : [],
    reviews: Array.isArray(me.reviews)
      ? me.reviews.map((r) => ({
          id: r.id,
          decision: r.decision,
          applicant_feedback: r.applicant_feedback ?? null,
          created_at: r.created_at,
        }))
      : [],
    capabilities: {
      unlocked: Array.isArray(me.capabilities?.unlocked) ? [...me.capabilities.unlocked] : [],
      locked: Array.isArray(me.capabilities?.locked) ? [...me.capabilities.locked] : [],
    },
  }
}

/**
 * Strips decrypted client home addresses and clinical notes before persisting bookings
 * to localStorage. Full fields remain in the in-memory session cache only.
 */
export function sanitizePractitionerBookingsForCache(
  items: readonly PractitionerBookingItem[],
): PractitionerBookingItem[] {
  return items.map((b) => ({
    id: b.id,
    seekerAlias: b.seekerAlias,
    serviceMode: b.serviceMode,
    serviceModeLabel: b.serviceModeLabel,
    isPremiumService: Boolean(b.isPremiumService),
    practitionerTier: b.practitionerTier,
    scheduledStartAt: b.scheduledStartAt,
    scheduledEndAt: b.scheduledEndAt,
    totalFeeInr: b.totalFeeInr,
    status: b.status,
    paymentStatus: b.paymentStatus,
    videoRoomId: b.videoRoomId ?? null,
    videoCallPath: b.videoCallPath ?? null,
    videoCallUrl: b.videoCallUrl ?? null,
    homeVisitAddress: null,
    homeCity: b.homeCity ?? null,
    homePincode: null,
    clientNotes: null,
    createdAt: b.createdAt,
  }))
}

const PRO_ME_LIST_KEYS: ProMergeObjectOptions = {
  listKeyMaps: {
    documents: (item) => String(item.id || item.kind || ''),
    reviews: (item) => String(item.id || item.created_at || ''),
  },
}

// ---------------------------------------------------------------------------
// 4. Practitioner Profile Cache (`/professionals/me`)
// ---------------------------------------------------------------------------

export function readProProfileCache(): ProCachedEntry<PractitionerMeResponse> | null {
  return readEntry<PractitionerMeResponse>(KEYS.PRO_ME)
}

export function reconcileProProfile(
  incoming: PractitionerMeResponse,
  etag: string | null,
): ProObjectDiffResult<PractitionerMeResponse> & { accountSwitched: boolean } {
  const sanitized = sanitizePractitionerMeForCache(incoming)
  const existing = readProProfileCache()
  const accountSwitched = Boolean(
    existing?.data?.accountId && existing.data.accountId !== sanitized.accountId,
  )

  if (accountSwitched) {
    clearProPrivateCache()
  }

  const diff = mergeProObjectDiff(
    accountSwitched ? null : (existing?.data as unknown as Record<string, unknown> | null),
    sanitized as unknown as Record<string, unknown>,
    PRO_ME_LIST_KEYS,
  ) as unknown as ProObjectDiffResult<PractitionerMeResponse>

  writeEntry(KEYS.PRO_ME, diff.value, diff.value, etag, sanitized.accountId)
  return { ...diff, accountSwitched }
}

export function patchProProfileCache(
  updater: (prev: PractitionerMeResponse) => PractitionerMeResponse,
): PractitionerMeResponse | null {
  const existing = readProProfileCache()
  if (!existing?.data) return null
  const updated = sanitizePractitionerMeForCache(updater(existing.data))
  const diff = mergeProObjectDiff(
    existing.data as unknown as Record<string, unknown>,
    updated as unknown as Record<string, unknown>,
    PRO_ME_LIST_KEYS,
  ) as unknown as ProObjectDiffResult<PractitionerMeResponse>
  writeEntry(KEYS.PRO_ME, diff.value, diff.value, null, diff.value.accountId)
  return diff.value
}

export function touchProProfileEtag(etag: string | null): void {
  touchEntryEtag(KEYS.PRO_ME, etag)
}

// ---------------------------------------------------------------------------
// 5. Practitioner Bookings Cache (`/bookings/practitioner`)
// ---------------------------------------------------------------------------

export function readProBookingsCache(
  expectedAccountId?: string | null,
): ProCachedEntry<PractitionerBookingItem[]> | null {
  const entry = readEntry<PractitionerBookingItem[]>(KEYS.PRO_BOOKINGS)
  if (!entry) return null
  if (expectedAccountId && entry.accountId && entry.accountId !== expectedAccountId) {
    return null
  }
  return entry
}

export function reconcileProBookings(
  incoming: PractitionerBookingItem[],
  etag: string | null,
  accountId?: string | null,
): ProListDiffResult<PractitionerBookingItem> {
  const existing = readProBookingsCache(accountId)
  const diff = mergeProListById(
    existing?.data as unknown as Record<string, unknown>[] | null,
    incoming as unknown as Record<string, unknown>[],
    (item) => String(item.id || ''),
  ) as unknown as ProListDiffResult<PractitionerBookingItem>

  const storageSafe = sanitizePractitionerBookingsForCache(diff.value)
  writeEntry(KEYS.PRO_BOOKINGS, diff.value, storageSafe, etag, accountId ?? existing?.accountId ?? null)
  return diff
}

export function touchProBookingsEtag(etag: string | null): void {
  touchEntryEtag(KEYS.PRO_BOOKINGS, etag)
}

// ---------------------------------------------------------------------------
// 6. Lightweight Non-PII Onboarding Draft Hint
// ---------------------------------------------------------------------------

const DRAFT_HINT_MAX_AGE_MS = 2 * 60 * 60 * 1000 // matches 2h onboarding cookie

export function readProDraftHint(): ProDraftHint | null {
  const entry = readEntry<ProDraftHint>(KEYS.PRO_DRAFT_HINT)
  if (!entry?.data?.hasDraft) return null
  if (Date.now() - entry.data.updatedAt > DRAFT_HINT_MAX_AGE_MS) {
    removeEntry(KEYS.PRO_DRAFT_HINT)
    return null
  }
  return entry.data
}

export function setProDraftHint(hasDraft: boolean, verificationStage?: string): void {
  if (!hasDraft) {
    removeEntry(KEYS.PRO_DRAFT_HINT)
    return
  }
  const data: ProDraftHint = { hasDraft: true, verificationStage, updatedAt: Date.now() }
  writeEntry(KEYS.PRO_DRAFT_HINT, data, data, null)
}

// ---------------------------------------------------------------------------
// 7. Purge & Cross-Tab Sync
// ---------------------------------------------------------------------------

export function clearProPrivateCache(): void {
  removeEntry(KEYS.PRO_ME)
  removeEntry(KEYS.PRO_BOOKINGS)
  removeEntry(KEYS.PRO_DRAFT_HINT)
}

export function subscribeProCacheEvents(handlers: {
  onSignedOut?: () => void
  onProfileUpdated?: (profile: PractitionerMeResponse) => void
  onBookingsUpdated?: (bookings: PractitionerBookingItem[]) => void
}): () => void {
  if (typeof window === 'undefined') return () => {}

  const onStorage = (ev: StorageEvent) => {
    if (!ev.key) return
    if (ev.key === KEYS.PRO_ME) {
      if (!ev.newValue) {
        memoryCache.delete(KEYS.PRO_ME)
        memoryCache.delete(KEYS.PRO_BOOKINGS)
        handlers.onSignedOut?.()
      } else {
        memoryCache.delete(KEYS.PRO_ME)
        const fresh = readProProfileCache()
        if (fresh?.data) handlers.onProfileUpdated?.(fresh.data)
      }
    } else if (ev.key === KEYS.PRO_BOOKINGS) {
      memoryCache.delete(KEYS.PRO_BOOKINGS)
      const fresh = readProBookingsCache()
      if (fresh?.data) handlers.onBookingsUpdated?.(fresh.data)
    }
  }

  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}
