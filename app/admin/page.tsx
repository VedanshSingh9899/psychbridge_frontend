'use client'

import { Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { adminApi } from '@/lib/admin-api'

export default function AdminIndexPage() {
  const router = useRouter()

  useEffect(() => {
    let cancelled = false
    adminApi
      .me()
      .then((user) => {
        if (!cancelled) {
          router.replace(user ? '/admin/dashboard' : '/admin/login')
        }
      })
      .catch(() => {
        if (!cancelled) router.replace('/admin/login')
      })
    return () => {
      cancelled = true
    }
  }, [router])

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0A2540] grid place-items-center px-4">
      <div className="flex items-center gap-2 text-sm text-[#475569]">
        <Loader2 className="size-4 animate-spin text-[#0F5257]" />
        <span>Opening Admin Console…</span>
      </div>
    </div>
  )
}
