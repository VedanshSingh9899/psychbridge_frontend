'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { getListenerSession } from '@/lib/api'

export default function ListenerIndexPage() {
  const router = useRouter()

  useEffect(() => {
    const sess = getListenerSession()
    if (sess) {
      router.replace('/listener/dashboard')
    } else {
      router.replace('/login?role=listener&next=/listener/dashboard')
    }
  }, [router])

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0A2540] grid place-items-center px-4">
      <div className="flex items-center gap-2 text-sm text-[#475569]">
        <Loader2 className="size-4 animate-spin text-[#0F5257]" />
        <span>Opening Listener Desk…</span>
      </div>
    </div>
  )
}
