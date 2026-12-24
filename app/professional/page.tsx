'use client'

import { useEffect, useLayoutEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import {
  clearProPrivateCache,
  readProDraftHint,
  readProProfileCache,
  reconcileProProfile,
  setProDraftHint,
} from '@/lib/professional-local-cache'
import {
  ProApiError,
  professionalRegistrationApi,
  warmBackend,
} from '@/lib/professional-registration-api'

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

// Never trap visitors on a blank loading spinner for minutes while a cold backend wakes up.
// If no session resolves quickly, route to /professional/login where the login UI is usable
// immediately and background auto-sign-in still redirects if a session cookie exists.
const COLD_START_ROUTE_CAP_MS = 2500

export default function ProfessionalIndexPage() {
  const router = useRouter()

  // 0ms pre-paint local-first routing for returning signed-in practitioners or active drafts
  useIsomorphicLayoutEffect(() => {
    const cached = readProProfileCache()
    if (cached?.data) {
      router.replace(
        cached.data.verificationStage === 'draft' ? '/professional/register' : '/professional/dashboard',
      )
      return
    }
    const draftHint = readProDraftHint()
    if (draftHint?.hasDraft) {
      router.replace('/professional/register')
    }
  }, [router])

  useEffect(() => {
    // If local-first cache already triggered immediate route replacement, let destination revalidate
    if (readProProfileCache()?.data || readProDraftHint()?.hasDraft) {
      return
    }

    let cancelled = false
    warmBackend()

    async function routePractitioner() {
      let timer: ReturnType<typeof setTimeout> | null = null

      // Run session + draft checks IN PARALLEL (eliminating sequential double-waterfall)
      // and cap total wait so a cold-starting Render backend never hangs this route for minutes.
      const meCheck = professionalRegistrationApi
        .getMe()
        .then((me) => ({ ok: true as const, me }))
        .catch((err: unknown) => ({ ok: false as const, err }))

      const draftCheck = professionalRegistrationApi
        .getDraft()
        .then((draft) => ({ ok: true as const, draft }))
        .catch((err: unknown) => ({ ok: false as const, err }))

      const resolutionPromise = (async (): Promise<string> => {
        const meRes = await meCheck
        if (meRes.ok) {
          reconcileProProfile(meRes.me, null)
          return meRes.me.verificationStage === 'draft'
            ? '/professional/register'
            : '/professional/dashboard'
        }
        if (meRes.err instanceof ProApiError && (meRes.err.status === 401 || meRes.err.status === 403)) {
          clearProPrivateCache()
        }

        const draftRes = await draftCheck
        if (draftRes.ok) {
          setProDraftHint(true, draftRes.draft.verificationStage)
          return ['submitted', 'in_review', 'onboarding_call', 'verified'].includes(
            draftRes.draft.verificationStage,
          )
            ? '/professional/dashboard'
            : '/professional/register'
        }
        return '/professional/login'
      })()

      const timeoutPromise = new Promise<string>((resolve) => {
        timer = setTimeout(() => resolve('/professional/login'), COLD_START_ROUTE_CAP_MS)
      })

      const dest = await Promise.race([resolutionPromise, timeoutPromise])
      if (timer) clearTimeout(timer)
      if (!cancelled) {
        router.replace(dest)
      }
    }

    void routePractitioner()
    return () => {
      cancelled = true
    }
  }, [router])

  return (
    <div className="min-h-screen bg-[#F9F5FA] text-[#231B38] grid place-items-center px-4">
      <div className="flex items-center gap-2 text-sm text-[#52496B]">
        <Loader2 className="size-4 animate-spin text-[#584787]" />
        <span>Opening Practitioner Portal…</span>
      </div>
    </div>
  )
}
