// Client / Seeker local-first cache and field/item-level diff-merge engine.
// Stores ONLY basic, non-sensitive UI/display data in localStorage + an in-memory mirror
// so page reloads render immediately, then revalidate with the server via ETag (`If-None-Match`)
// and patch ONLY the fields or list items that actually changed.
//
// Security invariants:
// - NEVER persists JWTs, refresh tokens, CSRF tokens, OTPs, raw emails, or home addresses.
// - Authenticated entries are tagged with `accountId` and purged on sign-out, 401/403, or account switch.

import type {
  BookablePractitioner,
  BookingItem,
  ClientServiceMode,
  PaymentGatewayConfig,
  PractitionerTier,
  VideoRoomInfo,
} from '@/lib/booking-api'
import type { SeekerGoogleStatus, SeekerProfile, SeekerSessionItem } from '@/lib/seeker-api'

const CACHE_VERSION = 1
const KEY_PREFIX = 'pb_cache_v1:'

const KEYS = {
  SEEKER_ME: `${KEY_PREFIX}seeker:me`,
  SEEKER_BOOKINGS: `${KEY_PREFIX}seeker:bookings`,
  SEEKER_PREFS: `${KEY_PREFIX}seeker:prefs`,
  VIDEO_ROOM_PREFIX: `${KEY_PREFIX}seeker:video_room:`,
  PAYMENT_CONFIG: `${KEY_PREFIX}public:payment_config`,
  GOOGLE_STATUS: `${KEY_PREFIX}public:google_status`,
  PRACTITIONERS_PREFIX: `${KEY_PREFIX}public:practitioners:`,
  PRACTITIONERS_INDEX: `${KEY_PREFIX}public:practitioners_index`,
  VIDEO_ROOMS_INDEX: `${KEY_PREFIX}seeker:video_rooms_index`,
} as const

const MAX_PRACTITIONER_BUCKETS = 8
const MAX_VIDEO_ROOM_BUCKETS = 6

export interface CachedEntry<T> {
  v: number
  etag: string | null
  savedAt: number
  accountId?: string | null
  data: T
}

export interface ObjectDiffResult<T> {
  value: T
  changed: boolean
  changedFields: string[]
}

export interface ListDiffResult<T> {
  value: T[]
  changed: boolean
  addedIds: string[]
  updatedIds: string[]
  removedIds: string[]
  orderChanged: boolean
}

export interface PractitionerDirectoryCachePayload {
  items: BookablePractitioner[]
  total: number
  defaultAtHomeSurchargeInr: number
}

export interface SeekerUiPrefs {
  lang?: 'hi' | 'en'
  serviceMode?: ClientServiceMode
  tierFilter?: 'all' | PractitionerTier
}

// ---------------------------------------------------------------------------
// 1. Pure structural diff & reference-preserving merge utilities
// ---------------------------------------------------------------------------

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== typeof b || a === null || b === null) return false

  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false
    for (let i = 0; i < a.length; i += 1) {
      if (!deepEqual(a[i], b[i])) return false
    }
    return true
  }

  if (isPlainObject(a) && isPlainObject(b)) {
    const keysA = Object.keys(a)
    const keysB = Object.keys(b)
    if (keysA.length !== keysB.length) return false
    for (const k of keysA) {
      if (!Object.prototype.hasOwnProperty.call(b, k)) return false
      if (!deepEqual(a[k], b[k])) return false
    }
    return true
  }

  return false
}

export interface MergeObjectOptions {
  /** Optional map of array field names -> stable item key extractor for item-level list diffing. */
  listKeyMaps?: Record<string, (item: Record<string, unknown>) => string>
}

/**
 * Merges `next` onto `prev` while retaining exact object/array references for every
 * unchanged field. If no field changed, returns `prev` directly so React bails out.
 */
export function mergeObjectDiff<T extends Record<string, unknown>>(
  prev: T | null | undefined,
  next: T,
  opts: MergeObjectOptions = {},
): ObjectDiffResult<T> {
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
      const listRes = mergeListById(
        prevVal as Record<string, unknown>[],
        nextVal as Record<string, unknown>[],
        listKeyFn,
      )
      merged[key] = listRes.value
      if (listRes.changed) changedFields.push(key)
      continue
    }

    if (isPlainObject(prevVal) && isPlainObject(nextVal)) {
      const subRes = mergeObjectDiff(prevVal, nextVal)
      merged[key] = subRes.value
      if (subRes.changed) changedFields.push(key)
      continue
    }

    if (hasPrev && deepEqual(prevVal, nextVal)) {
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

/**
 * Diffs and merges two lists of keyed objects by stable ID.
 * - Unchanged items keep their exact previous object reference.
 * - Updated items only replace their changed fields via `mergeObjectDiff`.
 * - If nothing was added, removed, updated, or reordered, returns `prev` directly.
 */
export function mergeListById<T extends Record<string, unknown>>(
  prev: readonly T[] | null | undefined,
  next: readonly T[],
  getId: (item: T) => string,
): ListDiffResult<T> {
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
    const diff = mergeObjectDiff(prevItem, nextItem)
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
// 2. Safe storage layer (memory mirror + localStorage persistence)
// ---------------------------------------------------------------------------

const memoryCache = new Map<string, CachedEntry<unknown>>()

function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function readEntry<T>(key: string): CachedEntry<T> | null {
  const mem = memoryCache.get(key)
  if (mem && mem.v === CACHE_VERSION) {
    return mem as CachedEntry<T>
  }

  const storage = getStorage()
  if (!storage) return null

  try {
    const raw = storage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CachedEntry<T>
    if (!parsed || parsed.v !== CACHE_VERSION || parsed.data === undefined) {
      storage.removeItem(key)
      return null
    }
    memoryCache.set(key, parsed as CachedEntry<unknown>)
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
  data: T,
  etag: string | null,
  accountId?: string | null,
): CachedEntry<T> {
  const entry: CachedEntry<T> = {
    v: CACHE_VERSION,
    etag: etag ?? null,
    savedAt: Date.now(),
    ...(accountId !== undefined ? { accountId } : {}),
    data,
  }
  memoryCache.set(key, entry as CachedEntry<unknown>)

  const storage = getStorage()
  if (storage) {
    try {
      storage.setItem(key, JSON.stringify(entry))
    } catch {
      // Storage full or restricted — keep in-memory cache working without crashing UI
    }
  }
  return entry
}

function touchEntryEtag(key: string, etag: string | null): void {
  const existing = readEntry<unknown>(key)
  if (!existing) return
  writeEntry(key, existing.data, etag || existing.etag, existing.accountId)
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

function trackLruKey(indexKey: string, bucketKey: string, maxItems: number): void {
  const storage = getStorage()
  let list: string[] = []
  try {
    const raw = storage?.getItem(indexKey)
    const parsed = raw ? JSON.parse(raw) : []
    if (Array.isArray(parsed)) {
      list = parsed.filter((x): x is string => typeof x === 'string')
    }
  } catch {
    list = []
  }

  const next = [bucketKey, ...list.filter((k) => k !== bucketKey)]
  while (next.length > maxItems) {
    const evicted = next.pop()
    if (evicted) removeEntry(evicted)
  }

  if (storage) {
    try {
      storage.setItem(indexKey, JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }
}

// ---------------------------------------------------------------------------
// 3. Sanitizers (keep local cache strictly basic & non-sensitive)
// ---------------------------------------------------------------------------

/**
 * Explicit whitelist of basic seeker profile display fields.
 * Strips raw `email` (retains `maskedEmail` / `maskedPhone`) and any `csrfToken` or tokens.
 */
export function sanitizeSeekerProfileForCache(profile: SeekerProfile): SeekerProfile {
  return {
    accountId: profile.accountId,
    role: 'seeker',
    email: null,
    maskedEmail: profile.maskedEmail ?? null,
    maskedPhone: profile.maskedPhone ?? null,
    authProvider: profile.authProvider,
    status: profile.status,
    displayAlias: profile.displayAlias,
    preferredLanguages: Array.isArray(profile.preferredLanguages)
      ? [...profile.preferredLanguages]
      : ['hi', 'en'],
    genderPref: profile.genderPref ?? null,
    remindersOptIn: Boolean(profile.remindersOptIn),
    emailVerified: Boolean(profile.emailVerified),
    phoneVerified: Boolean(profile.phoneVerified),
    hasAvatar: Boolean(profile.hasAvatar),
    avatarUrl: profile.avatarUrl ?? null,
    avatarPath: profile.avatarPath ?? null,
    lastLoginAt: profile.lastLoginAt ?? null,
    createdAt: profile.createdAt,
    recentSessions: Array.isArray(profile.recentSessions)
      ? profile.recentSessions.map((s: SeekerSessionItem) => ({
          caseId: s.caseId,
          sessionId: s.sessionId ?? null,
          alias: s.alias,
          lang: s.lang,
          status: s.status,
          durationSec: s.durationSec ?? null,
          helpedVote: s.helpedVote ?? null,
          endedAt: s.endedAt ?? null,
          createdAt: s.createdAt,
        }))
      : [],
  }
}

const SEEKER_PROFILE_LIST_KEYS: MergeObjectOptions = {
  listKeyMaps: {
    recentSessions: (item) => String(item.sessionId || item.caseId || ''),
  },
}

// ---------------------------------------------------------------------------
// 4. Seeker Profile Cache (private, account-scoped)
// ---------------------------------------------------------------------------

export function readSeekerProfileCache(): CachedEntry<SeekerProfile> | null {
  return readEntry<SeekerProfile>(KEYS.SEEKER_ME)
}

export function reconcileSeekerProfile(
  incoming: SeekerProfile,
  etag: string | null,
): ObjectDiffResult<SeekerProfile> & { accountSwitched: boolean } {
  const sanitized = sanitizeSeekerProfileForCache(incoming)
  const existing = readSeekerProfileCache()
  const accountSwitched = Boolean(
    existing?.data?.accountId && existing.data.accountId !== sanitized.accountId,
  )

  if (accountSwitched) {
    clearSeekerPrivateCache()
  }

  const diff = mergeObjectDiff(
    accountSwitched ? null : (existing?.data as unknown as Record<string, unknown> | null),
    sanitized as unknown as Record<string, unknown>,
    SEEKER_PROFILE_LIST_KEYS,
  ) as unknown as ObjectDiffResult<SeekerProfile>

  writeEntry(KEYS.SEEKER_ME, diff.value, etag, sanitized.accountId)
  return { ...diff, accountSwitched }
}

export function patchSeekerProfileCache(updated: SeekerProfile): SeekerProfile {
  // Invalidates etag (`null`) because this came from a local mutation response;
  // next reload still renders immediately and validates against the server ETag.
  const res = reconcileSeekerProfile(updated, null)
  return res.value
}

export function touchSeekerProfileEtag(etag: string | null): void {
  touchEntryEtag(KEYS.SEEKER_ME, etag)
}

// ---------------------------------------------------------------------------
// 5. Seeker Bookings Cache (private, account-scoped)
// ---------------------------------------------------------------------------

export function readSeekerBookingsCache(
  expectedAccountId?: string | null,
): CachedEntry<BookingItem[]> | null {
  const entry = readEntry<BookingItem[]>(KEYS.SEEKER_BOOKINGS)
  if (!entry) return null
  if (expectedAccountId && entry.accountId && entry.accountId !== expectedAccountId) {
    return null
  }
  return entry
}

export function reconcileSeekerBookings(
  incoming: BookingItem[],
  etag: string | null,
  accountId?: string | null,
): ListDiffResult<BookingItem> {
  const existing = readSeekerBookingsCache(accountId)
  const diff = mergeListById(
    existing?.data as unknown as Record<string, unknown>[] | null,
    incoming as unknown as Record<string, unknown>[],
    (item) => String(item.id || ''),
  ) as unknown as ListDiffResult<BookingItem>

  writeEntry(KEYS.SEEKER_BOOKINGS, diff.value, etag, accountId ?? existing?.accountId ?? null)
  return diff
}

export function upsertSeekerBookingCache(
  booking: BookingItem,
  accountId?: string | null,
): BookingItem[] {
  const existing = readSeekerBookingsCache(accountId)
  const prev = existing?.data || []
  const next = [booking, ...prev.filter((b) => b.id !== booking.id)]
  const diff = mergeListById(
    prev as unknown as Record<string, unknown>[],
    next as unknown as Record<string, unknown>[],
    (item) => String(item.id || ''),
  ) as unknown as ListDiffResult<BookingItem>
  writeEntry(KEYS.SEEKER_BOOKINGS, diff.value, null, accountId ?? existing?.accountId ?? null)
  return diff.value
}

export function touchSeekerBookingsEtag(etag: string | null): void {
  touchEntryEtag(KEYS.SEEKER_BOOKINGS, etag)
}

// ---------------------------------------------------------------------------
// 6. Public Payment Config / Talk Anonymously Plans Cache
// ---------------------------------------------------------------------------

const PAYMENT_CONFIG_LIST_KEYS: MergeObjectOptions = {
  listKeyMaps: {
    talkAnonymouslyPlans: (item) => String(item.id || ''),
  },
}

export function readPaymentConfigCache(): CachedEntry<PaymentGatewayConfig> | null {
  return readEntry<PaymentGatewayConfig>(KEYS.PAYMENT_CONFIG)
}

export function reconcilePaymentConfig(
  incoming: PaymentGatewayConfig,
  etag: string | null,
): ObjectDiffResult<PaymentGatewayConfig> {
  const existing = readPaymentConfigCache()
  const diff = mergeObjectDiff(
    existing?.data as unknown as Record<string, unknown> | null,
    incoming as unknown as Record<string, unknown>,
    PAYMENT_CONFIG_LIST_KEYS,
  ) as unknown as ObjectDiffResult<PaymentGatewayConfig>

  writeEntry(KEYS.PAYMENT_CONFIG, diff.value, etag)
  return diff
}

export function touchPaymentConfigEtag(etag: string | null): void {
  touchEntryEtag(KEYS.PAYMENT_CONFIG, etag)
}

// ---------------------------------------------------------------------------
// 7. Public Google OAuth Status Cache
// ---------------------------------------------------------------------------

export function readGoogleStatusCache(): CachedEntry<SeekerGoogleStatus> | null {
  return readEntry<SeekerGoogleStatus>(KEYS.GOOGLE_STATUS)
}

export function reconcileGoogleStatus(
  incoming: SeekerGoogleStatus,
  etag: string | null,
): ObjectDiffResult<SeekerGoogleStatus> {
  const existing = readGoogleStatusCache()
  const diff = mergeObjectDiff(
    existing?.data as unknown as Record<string, unknown> | null,
    incoming as unknown as Record<string, unknown>,
  ) as unknown as ObjectDiffResult<SeekerGoogleStatus>
  writeEntry(KEYS.GOOGLE_STATUS, diff.value, etag)
  return diff
}

export function touchGoogleStatusEtag(etag: string | null): void {
  touchEntryEtag(KEYS.GOOGLE_STATUS, etag)
}

// ---------------------------------------------------------------------------
// 8. Public Verified Practitioners Directory Cache (bounded LRU per filter)
// ---------------------------------------------------------------------------

export function practitionerDirectoryCacheKey(params: {
  serviceMode?: string
  tier?: string
  q?: string
}): string {
  const mode = String(params.serviceMode || 'online').trim().toLowerCase()
  const tier = String(params.tier || 'all').trim().toLowerCase()
  const q = String(params.q || '').trim().toLowerCase()
  return `${KEYS.PRACTITIONERS_PREFIX}${mode}|${tier}|${q}`
}

export function readPractitionerDirectoryCache(params: {
  serviceMode?: string
  tier?: string
  q?: string
}): CachedEntry<PractitionerDirectoryCachePayload> | null {
  return readEntry<PractitionerDirectoryCachePayload>(practitionerDirectoryCacheKey(params))
}

export function reconcilePractitionerDirectory(
  params: { serviceMode?: string; tier?: string; q?: string },
  incoming: PractitionerDirectoryCachePayload,
  etag: string | null,
): {
  value: PractitionerDirectoryCachePayload
  itemsDiff: ListDiffResult<BookablePractitioner>
  surchargeChanged: boolean
  changed: boolean
} {
  const key = practitionerDirectoryCacheKey(params)
  const existing = readEntry<PractitionerDirectoryCachePayload>(key)

  const itemsDiff = mergeListById(
    existing?.data?.items as unknown as Record<string, unknown>[] | null,
    incoming.items as unknown as Record<string, unknown>[],
    (item) => String(item.practitionerId || ''),
  ) as unknown as ListDiffResult<BookablePractitioner>

  const surchargeChanged =
    !existing || existing.data.defaultAtHomeSurchargeInr !== incoming.defaultAtHomeSurchargeInr
  const totalChanged = !existing || existing.data.total !== incoming.total
  const changed = itemsDiff.changed || surchargeChanged || totalChanged

  const value: PractitionerDirectoryCachePayload =
    !changed && existing
      ? existing.data
      : {
          items: itemsDiff.value,
          total: incoming.total,
          defaultAtHomeSurchargeInr: incoming.defaultAtHomeSurchargeInr,
        }

  writeEntry(key, value, etag)
  trackLruKey(KEYS.PRACTITIONERS_INDEX, key, MAX_PRACTITIONER_BUCKETS)

  return { value, itemsDiff, surchargeChanged, changed }
}

export function touchPractitionerDirectoryEtag(
  params: { serviceMode?: string; tier?: string; q?: string },
  etag: string | null,
): void {
  touchEntryEtag(practitionerDirectoryCacheKey(params), etag)
}

// ---------------------------------------------------------------------------
// 9. Video Room Metadata Cache (private, bounded LRU)
// ---------------------------------------------------------------------------

function videoRoomKey(roomId: string): string {
  return `${KEYS.VIDEO_ROOM_PREFIX}${roomId}`
}

export function readVideoRoomCache(roomId: string): CachedEntry<VideoRoomInfo> | null {
  return readEntry<VideoRoomInfo>(videoRoomKey(roomId))
}

export function reconcileVideoRoom(
  roomId: string,
  incoming: VideoRoomInfo,
  etag: string | null,
): ObjectDiffResult<VideoRoomInfo> {
  const key = videoRoomKey(roomId)
  const existing = readEntry<VideoRoomInfo>(key)
  const diff = mergeObjectDiff(
    existing?.data as unknown as Record<string, unknown> | null,
    incoming as unknown as Record<string, unknown>,
  ) as unknown as ObjectDiffResult<VideoRoomInfo>

  writeEntry(key, diff.value, etag)
  trackLruKey(KEYS.VIDEO_ROOMS_INDEX, key, MAX_VIDEO_ROOM_BUCKETS)
  return diff
}

export function touchVideoRoomEtag(roomId: string, etag: string | null): void {
  touchEntryEtag(videoRoomKey(roomId), etag)
}

export function removeVideoRoomCache(roomId: string): void {
  removeEntry(videoRoomKey(roomId))
}

// ---------------------------------------------------------------------------
// 10. Basic Seeker UI Preferences (non-PII)
// ---------------------------------------------------------------------------

export function readSeekerPrefsCache(): SeekerUiPrefs {
  const entry = readEntry<SeekerUiPrefs>(KEYS.SEEKER_PREFS)
  return entry?.data || {}
}

export function writeSeekerPrefsCache(patch: Partial<SeekerUiPrefs>): SeekerUiPrefs {
  const current = readSeekerPrefsCache()
  const next: SeekerUiPrefs = { ...current, ...patch }
  const diff = mergeObjectDiff(
    current as Record<string, unknown>,
    next as Record<string, unknown>,
  ) as unknown as ObjectDiffResult<SeekerUiPrefs>
  if (diff.changed) {
    writeEntry(KEYS.SEEKER_PREFS, diff.value, null)
  }
  return diff.value
}

// ---------------------------------------------------------------------------
// 11. Private Cache Purge & Cross-Tab Consistency
// ---------------------------------------------------------------------------

/**
 * Purges ALL authenticated seeker-private local cache entries (profile, bookings, video rooms).
 * Leaves public catalog/practitioner/payment-config caches intact.
 * Must be called on Sign Out, on 401/403 session expiration, and on account switch.
 */
export function clearSeekerPrivateCache(): void {
  removeEntry(KEYS.SEEKER_ME)
  removeEntry(KEYS.SEEKER_BOOKINGS)

  // Clear tracked video room entries
  const storage = getStorage()
  if (storage) {
    const keysToRemove: string[] = []
    try {
      for (let i = 0; i < storage.length; i += 1) {
        const k = storage.key(i)
        if (k && (k.startsWith(KEYS.VIDEO_ROOM_PREFIX) || k === KEYS.VIDEO_ROOMS_INDEX)) {
          keysToRemove.push(k)
        }
      }
    } catch {
      /* ignore */
    }
    for (const k of keysToRemove) {
      removeEntry(k)
    }
  }
  for (const k of [...memoryCache.keys()]) {
    if (k.startsWith(KEYS.VIDEO_ROOM_PREFIX)) {
      memoryCache.delete(k)
    }
  }
}

/**
 * Subscribes to cross-tab `storage` events so signing out or clearing seeker state
 * in another tab immediately clears this tab's memory mirror and notifies listeners.
 */
export function subscribeSeekerCacheEvents(handlers: {
  onSignedOut?: () => void
  onProfileUpdated?: (profile: SeekerProfile) => void
  onBookingsUpdated?: (bookings: BookingItem[]) => void
}): () => void {
  if (typeof window === 'undefined') return () => {}

  const onStorage = (ev: StorageEvent) => {
    if (!ev.key) return
    if (ev.key === KEYS.SEEKER_ME) {
      if (!ev.newValue) {
        memoryCache.delete(KEYS.SEEKER_ME)
        memoryCache.delete(KEYS.SEEKER_BOOKINGS)
        handlers.onSignedOut?.()
      } else {
        memoryCache.delete(KEYS.SEEKER_ME)
        const fresh = readSeekerProfileCache()
        if (fresh?.data) handlers.onProfileUpdated?.(fresh.data)
      }
    } else if (ev.key === KEYS.SEEKER_BOOKINGS) {
      memoryCache.delete(KEYS.SEEKER_BOOKINGS)
      const fresh = readSeekerBookingsCache()
      if (fresh?.data) handlers.onBookingsUpdated?.(fresh.data)
    }
  }

  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}
