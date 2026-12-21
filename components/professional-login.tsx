'use client'

import { AlertCircle, ArrowRight, KeyRound, Loader2, Mail, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import OtpBoxes from '@/components/professional-otp'
import { proMono, proSans } from '@/lib/pro-fonts'
import { professionalRegistrationApi } from '@/lib/professional-registration-api'

export default function ProfessionalLoginPage() {
  const router = useRouter()
  const [checkingSession, setCheckingSession] = useState(true)
  const [notice, setNotice] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [stage, setStage] = useState<'identifier' | 'otp' | 'granted'>('identifier')
  const [maskedTarget, setMaskedTarget] = useState('')
  const [deliveryChannel, setDeliveryChannel] = useState<'email' | 'phone'>('email')
  const [deliveryNote, setDeliveryNote] = useState('')
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''))
  const [err, setErr] = useState('')
  const [resendIn, setResendIn] = useState(0)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    const params = new URLSearchParams(window.location.search)
    if (params.get('reason') === 'session_required') {
      setNotice('Please sign in to access your practitioner workspace.')
    }

    professionalRegistrationApi
      .getMe()
      .then((me) => {
        if (!cancelled && me) {
          router.replace(me.verificationStage === 'draft' ? '/professional/register' : '/professional/dashboard')
        }
      })
      .catch(() => {
        if (!cancelled) setCheckingSession(false)
      })

    return () => {
      cancelled = true
    }
  }, [router])

  useEffect(() => {
    if (resendIn <= 0) return
    const t = setInterval(() => setResendIn((s) => s - 1), 1000)
    return () => clearInterval(t)
  }, [resendIn])

  async function sendCode() {
    const clean = identifier.trim()
    if (!clean) {
      setErr('Enter your Temporary Login ID (PB-PROV-XXXXXX), email address, or 10-digit mobile number.')
      return
    }
    setBusy(true)
    setErr('')
    setNotice('')
    setDeliveryNote('')
    try {
      const res = await professionalRegistrationApi.sendLoginOtp({ identifier: clean })
      setMaskedTarget(res.maskedTarget)
      setDeliveryChannel(res.channel)
      setDeliveryNote(
        res.deliveryMode === 'live'
          ? `Real 6-digit OTP sent via ${res.provider.toUpperCase()} to ${res.maskedTarget}.`
          : res.note || `OTP dispatched to ${res.maskedTarget}.`,
      )
      setStage('otp')
      setDigits(Array(6).fill(''))
      setResendIn(res.resendAfterSec || 30)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function resend() {
    if (resendIn > 0 || busy) return
    await sendCode()
  }

  async function verify() {
    const entered = digits.join('')
    if (entered.length < 6) {
      setErr('Enter all 6 digits.')
      return
    }
    setBusy(true)
    setErr('')
    try {
      const res = await professionalRegistrationApi.verifyLoginOtp({
        identifier: identifier.trim(),
        code: entered,
        channel: deliveryChannel,
      })
      setStage('granted')
      const dest = res.user.verificationStage === 'draft' ? '/professional/register' : '/professional/dashboard'
      setTimeout(() => {
        router.replace(dest)
      }, 450)
    } catch (e) {
      setDigits(Array(6).fill(''))
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (checkingSession) {
    return (
      <div className={`${proSans.className} min-h-screen bg-[#F9F5FA] text-[#231B38] grid place-items-center px-4`}>
        <div className="flex items-center gap-2 text-sm text-[#52496B]">
          <Loader2 className="size-4 animate-spin text-[#584787]" />
          <span>Checking practitioner session…</span>
        </div>
      </div>
    )
  }

  return (
    <div className={`${proSans.className} min-h-screen bg-[#F9F5FA] text-[#231B38] flex flex-col justify-center px-4 py-10`}>
      <div className="mx-auto w-full max-w-md">
        <Link href="/professional" className="mb-7 flex items-center gap-2.5 text-[#231B38] no-underline">
          <img src="/psycbridge-logo.png" alt="psycBridge" width={32} height={32} className="size-8 shrink-0 rounded-lg object-cover" />
          <span>
            <strong className="block text-sm font-semibold leading-tight">psycBridge</strong>
            <span className="block text-[11px] text-[#6B6285]">Practitioner Portal</span>
          </span>
        </Link>

        <main className="rounded-xl border border-[#E8DFEE] bg-white p-6 sm:p-8 shadow-[0_1px_3px_rgba(10,37,64,0.06)]">
          <p className={`${proMono.className} text-[11px] font-medium uppercase tracking-wider text-[#584787]`}>
            Practitioner Sign-In
          </p>

          {notice && !err && stage === 'identifier' && (
            <div className="mt-3 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2 text-xs text-[#1D4ED8]">
              {notice}
            </div>
          )}

          {stage === 'granted' ? (
            <div className="flex flex-col items-center py-8 text-center">
              <span className="grid size-12 place-items-center rounded-full bg-[#ECFDF5] text-[#059669]">
                <ShieldCheck className="size-6" />
              </span>
              <h1 className="mt-4 text-xl font-semibold text-[#231B38]">Welcome back</h1>
              <p className="mt-1 text-sm text-[#6B6285]">Opening your workspace…</p>
              <Loader2 className="mt-4 size-4 animate-spin text-[#584787]" />
            </div>
          ) : stage === 'otp' ? (
            <>
              <h1 className="mt-1 text-xl font-semibold tracking-tight text-[#231B38]">
                Verify {deliveryChannel === 'email' ? 'your email OTP' : 'your mobile OTP'}
              </h1>
              <p className="mt-1 text-sm text-[#52496B]">
                Enter the 6-digit code sent to <strong className="text-[#231B38]">{maskedTarget}</strong>.
              </p>
              {deliveryNote && <p className="mt-1.5 text-xs text-[#584787]">{deliveryNote}</p>}

              <div className="mt-5">
                <OtpBoxes digits={digits} setDigits={setDigits} invalid={!!err && digits.join('').length === 6} />
              </div>

              {err && (
                <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{err}</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => void verify()}
                disabled={busy || digits.join('').length < 6}
                className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#584787] px-5 text-sm font-medium text-white hover:bg-[#473772] disabled:opacity-50"
              >
                {busy ? 'Verifying…' : 'Verify & continue'} <ArrowRight className="size-4" />
              </button>

              <div className="mt-4 flex items-center justify-between text-xs">
                <button
                  type="button"
                  className="text-[#6B6285] hover:text-[#231B38]"
                  onClick={() => {
                    setStage('identifier')
                    setErr('')
                  }}
                >
                  ← Change ID / email
                </button>
                {resendIn > 0 ? (
                  <span className="text-[#6B6285]">Resend in {resendIn}s</span>
                ) : (
                  <button type="button" className="font-semibold text-[#584787] hover:underline" onClick={() => void resend()}>
                    Resend code
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <h1 className="mt-1 text-xl font-semibold tracking-tight text-[#231B38]">Sign in to your practice</h1>
              <p className="mt-1 text-sm text-[#52496B]">
                Use your <strong>Temporary Login ID</strong> (<code className={proMono.className}>PB-PROV-XXXXXX</code>), registered email, or mobile number to receive a live 6-digit OTP.
              </p>

              <div className="mt-5">
                <label htmlFor="login-identifier" className="mb-1.5 block text-[13px] font-medium text-[#2E2448]">
                  Temporary Login ID, Email, or Mobile
                </label>
                <div className="flex h-11 items-center gap-2.5 rounded-lg border border-[#D8CBE6] bg-white px-3 focus-within:border-[#584787] focus-within:ring-3 focus-within:ring-[#584787]/12">
                  <KeyRound className="size-4 shrink-0 text-[#6B6285]" />
                  <input
                    id="login-identifier"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void sendCode()
                    }}
                    placeholder="PB-PROV-481920 or you@example.com"
                    autoFocus
                    className="h-full w-full bg-transparent text-sm text-[#231B38] outline-none placeholder:text-[#8D84A6]"
                  />
                </div>
              </div>

              {err && (
                <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{err}</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => void sendCode()}
                disabled={busy}
                className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#584787] px-5 text-sm font-medium text-white hover:bg-[#473772] disabled:opacity-50"
              >
                {busy ? 'Sending OTP…' : 'Send OTP'} <ArrowRight className="size-4" />
              </button>
            </>
          )}

          <div className="mt-6 border-t border-[#E8DFEE] pt-4 text-center text-xs text-[#52496B]">
            New to psycBridge?{' '}
            <Link href="/professional/register" className="font-semibold text-[#584787] hover:underline no-underline">
              Register your practice
            </Link>
          </div>
        </main>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs text-[#6B6285]">
          <span className="flex items-center gap-1.5">
            <Mail className="size-3.5" /> support@psycbridge.in
          </span>
        </div>
      </div>
    </div>
  )
}
