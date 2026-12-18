'use client'

import { AlertCircle, Loader2, ShieldCheck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { adminApi } from '@/lib/admin-api'

export default function AdminLogin() {
  const router = useRouter()
  const [checkingSession, setCheckingSession] = useState(true)
  const [emailInput, setEmailInput] = useState('')
  const [passwordInput, setPasswordInput] = useState('')
  const [loginErr, setLoginErr] = useState('')
  const [loginBusy, setLoginBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    adminApi
      .me()
      .then((user) => {
        if (!cancelled && user) {
          router.replace('/admin/dashboard')
        }
      })
      .catch(() => {
        if (!cancelled) setCheckingSession(false)
      })
    return () => {
      cancelled = true
    }
  }, [router])

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoginErr('')
    setLoginBusy(true)
    try {
      await adminApi.login(emailInput.trim(), passwordInput)
      setPasswordInput('')
      router.replace('/admin/dashboard')
    } catch (err) {
      setLoginErr((err as Error).message)
    } finally {
      setLoginBusy(false)
    }
  }

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#F6F8FA] text-[#0A2540] grid place-items-center px-4">
        <div className="flex items-center gap-2 text-sm text-[#475569]">
          <Loader2 className="size-4 animate-spin text-[#0F5257]" />
          <span>Checking admin session…</span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0A2540] flex flex-col justify-center px-4">
      <div className="mx-auto mb-5 flex items-center justify-center gap-2.5 text-[#0A2540]">
        <img src="/psycbridge-logo.png" alt="psycBridge" width={32} height={32} className="size-8 shrink-0 rounded-lg object-cover" />
        <span>
          <strong className="block text-sm font-semibold leading-tight">psycBridge</strong>
          <span className="block text-[11px] text-[#64748B]">Admin Console</span>
        </span>
      </div>

      <main className="mx-auto w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-[0_1px_3px_rgba(10,37,64,0.06)]">
        <div className="flex items-center gap-2.5 text-[#0F5257]">
          <ShieldCheck className="size-5" />
          <span className="font-pro-mono text-xs font-medium uppercase tracking-wider">Admin Verification Portal</span>
        </div>
        <h1 className="mt-2 text-xl font-semibold text-[#0A2540]">Sign in to Admin Console</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Authorized <span className="font-pro-mono text-xs">clinical_reviewer</span> and{' '}
          <span className="font-pro-mono text-xs">super_admin</span> access only. All document views and approval
          decisions are audit-logged.
        </p>

        {loginErr && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
            <AlertCircle className="size-4 shrink-0" />
            <span>{loginErr}</span>
          </div>
        )}

        <form className="mt-5 space-y-3.5" onSubmit={handleLogin}>
          <div>
            <label htmlFor="admin-email" className="block text-xs font-medium text-[#334155] mb-1">
              Admin email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="username"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="admin@psycbridge.in"
              className="h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0A2540] outline-none focus:border-[#0F5257] focus:ring-3 focus:ring-[#0F5257]/12"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-[#334155] mb-1">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Enter admin password"
              className="h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0A2540] outline-none focus:border-[#0F5257] focus:ring-3 focus:ring-[#0F5257]/12"
            />
          </div>

          <button
            type="submit"
            disabled={loginBusy}
            className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#0F5257] px-5 text-sm font-medium text-white hover:bg-[#0B3F43] disabled:opacity-60"
          >
            {loginBusy ? 'Signing in…' : 'Sign in to Admin Panel →'}
          </button>
        </form>
      </main>
    </div>
  )
}
