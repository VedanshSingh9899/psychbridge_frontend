'use client'

import { AlertCircle, ArrowRight, Headphones, Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { getListenerSession, setListenerSession } from '@/lib/api'

const PILOT_LISTENER_OTP = '123456'

const INPUT =
  'h-11 w-full rounded-lg border border-[#D8CBE6] bg-white px-3.5 text-sm text-[#231B38] outline-none transition-all placeholder:text-[#8D84A6] hover:border-[#8D84A6] focus:border-[#584787] focus:ring-3 focus:ring-[#584787]/12'

export default function ListenerLogin() {
  const router = useRouter()
  const [checkingSession, setCheckingSession] = useState(true)
  const [notice, setNotice] = useState('')
  const [listenerName, setListenerName] = useState('')
  const [phone, setPhone] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('reason') === 'session_required') {
      setNotice('Please sign in to open your Listener Desk.')
    }
    const existing = getListenerSession()
    if (existing) {
      router.replace('/listener/dashboard')
      return
    }
    setCheckingSession(false)
  }, [router])

  function sendListenerOtp() {
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 10) {
      setErr('Enter a valid 10-digit mobile number.')
      return
    }
    setErr('')
    setOtpSent(true)
  }

  function verifyListenerOtp() {
    if (otp.trim() !== PILOT_LISTENER_OTP) {
      setErr(`Incorrect code. Pilot shift verification code is ${PILOT_LISTENER_OTP}.`)
      return
    }
    const cleanPhone = phone.replace(/\D/g, '').slice(-10)
    const displayName = listenerName.trim() || `Listener ${cleanPhone.slice(-4)}`
    const listenerId = `listener-${cleanPhone.slice(-4)}`
    setListenerSession({ listenerId, displayName, phone: cleanPhone })
    router.replace('/listener/dashboard')
  }

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#F9F5FA] text-[#231B38] grid place-items-center px-4">
        <div className="flex items-center gap-2 text-sm text-[#52496B]">
          <Loader2 className="size-4 animate-spin text-[#584787]" />
          <span>Checking listener session…</span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-[#F9F5FA] text-[#231B38] flex flex-col justify-center px-3.5 sm:px-4 py-8">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2.5 text-[#231B38]">
          <img src="/psycbridge-logo.png" alt="psycBridge" width={32} height={32} className="size-8 shrink-0 rounded-lg object-cover" />
          <span>
            <strong className="block text-sm font-semibold leading-tight">psycBridge</strong>
            <span className="block text-[11px] text-[#6B6285]">Listener Desk</span>
          </span>
        </div>

        <main className="rounded-2xl border border-[#E8DFEE] bg-white p-5 sm:p-8 shadow-[0_1px_3px_rgba(10,37,64,0.06)]">
          <div className="flex items-center gap-2 text-[#584787]">
            <Headphones className="size-4.5" />
            <p className="font-pro-mono text-[11px] font-medium uppercase tracking-wider">
              Supervised Listener Shift Sign-In
            </p>
          </div>
          <h1 className="mt-2 text-xl font-semibold tracking-tight text-[#231B38]">
            Sign in to Listener Desk
          </h1>

          {notice && !err && (
            <div className="mt-4 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2 text-xs text-[#1D4ED8]">
              {notice}
            </div>
          )}

          {err && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              <AlertCircle className="size-4 shrink-0" />
              <span>{err}</span>
            </div>
          )}

          {!otpSent ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                sendListenerOtp()
              }}
              className="mt-5 space-y-4"
            >
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#2E2448]" htmlFor="listener-name">
                  Display alias <span className="font-normal text-[#6B6285]">(Optional)</span>
                </label>
                <input
                  id="listener-name"
                  type="text"
                  maxLength={40}
                  placeholder="e.g. Aarav R."
                  value={listenerName}
                  onChange={(e) => setListenerName(e.target.value)}
                  className={INPUT}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#2E2448]" htmlFor="listener-phone">
                  Registered shift phone (10-digit)
                </label>
                <input
                  className={`${INPUT} font-pro-mono`}
                  id="listener-phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={13}
                  placeholder="98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#584787] px-5 text-sm font-medium text-white hover:bg-[#473772]"
              >
                Send Shift Code <ArrowRight className="size-4" />
              </button>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                verifyListenerOtp()
              }}
              className="mt-5 space-y-4"
            >
              <p className="text-sm text-[#52496B]">
                Pilot shift code for <strong className="text-[#231B38]">{phone}</strong>{' '}
                <span className="text-xs text-[#6B6285]">
                  (Phase 1 pilot code: <code className="font-pro-mono font-semibold text-[#231B38]">{PILOT_LISTENER_OTP}</code>)
                </span>
              </p>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#2E2448]" htmlFor="listener-otp">
                  6-digit shift code
                </label>
                <input
                  className={`${INPUT} font-pro-mono tracking-widest`}
                  id="listener-otp"
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="••••••"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#584787] px-5 text-sm font-medium text-white hover:bg-[#473772]"
              >
                Open Listener Desk <ArrowRight className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setOtpSent(false)
                  setOtp('')
                  setErr('')
                }}
                className="inline-flex min-h-10 items-center text-xs text-[#6B6285] hover:text-[#231B38]"
              >
                ← Wrong number? Go back
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  )
}
