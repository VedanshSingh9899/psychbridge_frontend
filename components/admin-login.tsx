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
      <div className="min-h-screen bg-[#F9F5FA] text-[#231B38] grid place-items-center px-4">
        <div className="flex items-center gap-2 text-sm text-[#52496B]">
          <Loader2 className="size-4 animate-spin text-[#584787]" />
          <span>Checking admin session…</span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F9F5FA] text-[#231B38] flex flex-col justify-center px-4">
      <div className="mx-auto mb-5 flex items-center justify-center gap-2.5 text-[#231B38]">
        <img src="/psycbridge-logo.png" alt="psycBridge" width={32} height={32} className="size-8 shrink-0 rounded-lg object-cover" />
        <span>
          <strong className="block text-sm font-semibold leading-tight">psycBridge</strong>
          <span className="block text-[11px] text-[#6B6285]">Admin Console</span>
        </span>
      </div>

      <main className="mx-auto w-full max-w-md rounded-xl border border-[#E8DFEE] bg-white p-6 sm:p-8 shadow-[0_1px_3px_rgba(10,37,64,0.06)]">
        <div className="flex items-center gap-2.5 text-[#584787]">
          <ShieldCheck className="size-5" />
          <span className="font-pro-mono text-xs font-medium uppercase tracking-wider">Admin Verification Portal</span>
        </div>
        <h1 className="mt-2 text-xl font-semibold text-[#231B38]">Sign in to Admin Console</h1>
        <p className="mt-1 text-sm text-[#52496B]">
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
            <label htmlFor="admin-email" className="block text-xs font-medium text-[#3B2D5C] mb-1">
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
              className="h-11 w-full rounded-lg border border-[#D8CBE6] bg-white px-3.5 text-sm text-[#231B38] outline-none focus:border-[#584787] focus:ring-3 focus:ring-[#584787]/12"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-[#3B2D5C] mb-1">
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
              className="h-11 w-full rounded-lg border border-[#D8CBE6] bg-white px-3.5 text-sm text-[#231B38] outline-none focus:border-[#584787] focus:ring-3 focus:ring-[#584787]/12"
            />
          </div>

          <button
            type="submit"
            disabled={loginBusy}
            className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#584787] px-5 text-sm font-medium text-white hover:bg-[#473772] disabled:opacity-60"
          >
            {loginBusy ? 'Signing in…' : 'Sign in to Admin Panel →'}
          </button>
        </form>
      </main>
    </div>
  )
}
