'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { professionalRegistrationApi } from '@/lib/professional-registration-api'

export default function ProfessionalIndexPage() {
  const router = useRouter()

  useEffect(() => {
    let cancelled = false

    async function routePractitioner() {
      try {
        const me = await professionalRegistrationApi.getMe()
        if (cancelled) return
        router.replace(me.verificationStage === 'draft' ? '/professional/register' : '/professional/dashboard')
        return
      } catch {
        // Not signed into full session — check if an onboarding draft cookie is active
      }

      try {
        await professionalRegistrationApi.getDraft()
        if (!cancelled) router.replace('/professional/register')
        return
      } catch {
        if (!cancelled) router.replace('/professional/login')
      }
    }

    void routePractitioner()
    return () => {
      cancelled = true
    }
  }, [router])

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0A2540] grid place-items-center px-4">
      <div className="flex items-center gap-2 text-sm text-[#475569]">
        <Loader2 className="size-4 animate-spin text-[#0F5257]" />
        <span>Opening Practitioner Portal…</span>
      </div>
    </div>
  )
}
