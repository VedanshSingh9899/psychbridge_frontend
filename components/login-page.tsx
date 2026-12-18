'use client'

import {
  AlertCircle,
  ArrowRight,
  Loader2,
  LockKeyhole,
  Phone,
  ShieldCheck,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import GoogleSignInButton from '@/components/google-signin-button'
import OtpBoxes from '@/components/otp-boxes'
import { getDeviceUuid } from '@/lib/api'
import { getOAuthErrorMessage, seekerApi } from '@/lib/seeker-api'

const INPUT =
  'h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0A2540] outline-none transition-all placeholder:text-[#94A3B8] hover:border-[#94A3B8] focus:border-[#0F5257] focus:ring-3 focus:ring-[#0F5257]/12'

function safeUserNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/seeker'
  if (!['/seeker', '/video-call'].some((p) => raw.startsWith(p))) return '/seeker'
  return raw
}

export default function LoginPage() {
  const router = useRouter()
  const [nextParam, setNextParam] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [googleConfigured, setGoogleConfigured] = useState<boolean | null>(null)
  const [checkingExisting, setCheckingExisting] = useState(true)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  // User (Client / Seeker) Phone OTP state
  const [clientPhone, setClientPhone] = useState('')
  const [clientAlias, setClientAlias] = useState('')
  const [clientStage, setClientStage] = useState<'phone' | 'otp' | 'granted'>('phone')
  const [clientMaskedPhone, setClientMaskedPhone] = useState('')
  const [clientOtpNote, setClientOtpNote] = useState('')
  const [clientDevOtp, setClientDevOtp] = useState('')
  const [clientDigits, setClientDigits] = useState<string[]>(Array(6).fill(''))
  const [clientResendIn, setClientResendIn] = useState(0)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const rawNext = params.get('next')
    const reason = params.get('reason')
    const oauthError = params.get('oauth_error')

    setNextParam(rawNext)
    if (oauthError) {
      setErr(getOAuthErrorMessage(oauthError))
    } else if (reason === 'session_required') {
      setNotice('Please sign in to continue.')
    }

    let cancelled = false
    seekerApi
      .getGoogleStatus()
      .then((status) => {
        if (!cancelled) setGoogleConfigured(status.configured)
      })
      .catch(() => {
        // Leave unknown so button remains clickable
      })

    async function checkExistingUserSession() {
      if (oauthError) {
        if (!cancelled) setCheckingExisting(false)
        return
      }
      try {
        const seeker = await seekerApi.getMe()
        if (!cancelled && seeker) {
          router.replace(safeUserNextPath(rawNext))
          return
        }
      } catch {
        // No active user session — display sign-in form
      } finally {
        if (!cancelled) setCheckingExisting(false)
      }
    }

    void checkExistingUserSession()
    return () => {
      cancelled = true
    }
  }, [router])

  useEffect(() => {
    if (clientResendIn <= 0) return
    const t = setInterval(() => setClientResendIn((s) => s - 1), 1000)
    return () => clearInterval(t)
  }, [clientResendIn])

  async function sendClientPhoneOtp() {
    const cleanPhone = clientPhone.trim()
    if (!cleanPhone) {
      setErr('Enter your 10-digit mobile number.')
      return
    }
    setBusy(true)
    setErr('')
    setClientOtpNote('')
    setClientDevOtp('')
    try {
      const res = await seekerApi.sendPhoneOtp({
        phone: cleanPhone,
        displayAlias: clientAlias.trim() || undefined,
      })
      setClientMaskedPhone(res.maskedPhone)
      setClientOtpNote(
        res.deliveryMode === 'live'
          ? `6-digit SMS code sent to ${res.maskedPhone}.`
          : res.note || `6-digit verification code sent to ${res.maskedPhone}.`,
      )
      if (res.devOtp) setClientDevOtp(res.devOtp)
      setClientStage('otp')
      setClientDigits(Array(6).fill(''))
      setClientResendIn(res.resendAfterSec || 30)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function verifyClientPhoneOtp() {
    const code = clientDigits.join('')
    if (code.length < 6) {
      setErr('Enter all 6 digits.')
      return
    }
    setBusy(true)
    setErr('')
    try {
      const deviceUuid = getDeviceUuid()
      await seekerApi.verifyPhoneOtp({
        phone: clientPhone.trim(),
        code,
        displayAlias: clientAlias.trim() || undefined,
        deviceUuid: deviceUuid && deviceUuid !== 'ssr' ? deviceUuid : undefined,
      })
      setClientStage('granted')
      router.replace(safeUserNextPath(nextParam))
    } catch (e) {
      setClientDigits(Array(6).fill(''))
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (checkingExisting) {
    return (
      <div className="min-h-screen bg-[#F6F8FA] text-[#0A2540] grid place-items-center px-4">
        <div className="flex items-center gap-2 text-sm text-[#475569]">
          <Loader2 className="size-4 animate-spin text-[#0F5257]" />
          <span>Checking active session…</span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0A2540] flex flex-col">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-15 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 text-[#0A2540] no-underline">
            <img src="/psycbridge-logo.png" alt="psycBridge" width={32} height={32} className="size-8 shrink-0 rounded-lg object-cover" />
            <span>
              <strong className="block text-sm font-semibold leading-tight">psycBridge</strong>
              <span className="block text-[11px] text-[#64748B]">Private Mental Health Support</span>
            </span>
          </Link>

          <Link href="/seeker" className="text-xs font-medium text-[#0F5257] hover:underline no-underline">
            Talk Now (Anonymous)
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-[0_1px_3px_rgba(10,37,64,0.06)]">
          <p className="font-pro-mono text-[11px] font-medium uppercase tracking-wider text-[#0F5257]">
            Sign In
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-[#0A2540]">
            Welcome to psycBridge
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Sign in with your phone number or Google to book sessions and save your history.
          </p>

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

          <div className="mt-5 space-y-4">
            {clientStage === 'granted' ? (
              <div className="flex flex-col items-center py-6 text-center">
                <span className="grid size-11 place-items-center rounded-full bg-[#ECFDF5] text-[#059669]">
                  <ShieldCheck className="size-5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-[#0A2540]">Signed in — opening your portal…</p>
                <Loader2 className="mt-3 size-4 animate-spin text-[#0F5257]" />
              </div>
            ) : clientStage === 'otp' ? (
              <div className="space-y-4">
                <p className="text-sm text-[#475569]">
                  Enter the 6-digit code sent to <strong className="text-[#0A2540]">{clientMaskedPhone}</strong>.
                </p>
                {clientOtpNote && <p className="text-xs text-[#0F5257]">{clientOtpNote}</p>}
                {clientDevOtp && (
                  <div className="rounded-lg border border-[#BAE6FD] bg-[#F0F9FF] px-3 py-2 text-xs text-[#0369A1]">
                    Local dev OTP: <strong className="font-pro-mono">{clientDevOtp}</strong>
                  </div>
                )}
                <OtpBoxes
                  digits={clientDigits}
                  setDigits={setClientDigits}
                  invalid={!!err && clientDigits.join('').length === 6}
                />
                <button
                  type="button"
                  onClick={() => void verifyClientPhoneOtp()}
                  disabled={busy || clientDigits.join('').length < 6}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0F5257] px-5 text-sm font-medium text-white hover:bg-[#0B3F43] disabled:opacity-50"
                >
                  {busy ? 'Verifying…' : 'Verify & Continue'} <ArrowRight className="size-4" />
                </button>
                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    className="text-[#64748B] hover:text-[#0A2540]"
                    onClick={() => {
                      setClientStage('phone')
                      setErr('')
                    }}
                  >
                    ← Change phone number
                  </button>
                  {clientResendIn > 0 ? (
                    <span className="text-[#64748B]">Resend in {clientResendIn}s</span>
                  ) : (
                    <button
                      type="button"
                      className="font-semibold text-[#0F5257] hover:underline"
                      onClick={() => void sendClientPhoneOtp()}
                    >
                      Resend code
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    void sendClientPhoneOtp()
                  }}
                  className="space-y-3"
                >
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-[#1E293B]" htmlFor="client-phone">
                      Mobile Number
                    </label>
                    <div className="flex h-11 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3 focus-within:border-[#0F5257] focus-within:ring-3 focus-within:ring-[#0F5257]/12">
                      <Phone className="size-4 shrink-0 text-[#64748B]" />
                      <span className="font-pro-mono text-xs font-medium text-[#64748B]">+91</span>
                      <input
                        id="client-phone"
                        type="tel"
                        inputMode="tel"
                        maxLength={16}
                        value={clientPhone}
                        onChange={(e) => setClientPhone(e.target.value)}
                        placeholder="98765 43210"
                        className="h-full w-full bg-transparent font-pro-mono text-sm text-[#0A2540] outline-none placeholder:text-[#94A3B8]"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-[#1E293B]" htmlFor="client-alias">
                      Preferred Alias <span className="font-normal text-[#64748B]">(Optional for new users)</span>
                    </label>
                    <input
                      id="client-alias"
                      type="text"
                      maxLength={32}
                      value={clientAlias}
                      onChange={(e) => setClientAlias(e.target.value)}
                      placeholder="e.g. QuietPine or your first name"
                      className={INPUT}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0F5257] px-5 text-sm font-medium text-white hover:bg-[#0B3F43] disabled:opacity-50"
                  >
                    {busy ? 'Sending code…' : 'Continue with Phone Number'} <ArrowRight className="size-4" />
                  </button>
                </form>

                <div className="flex items-center gap-3 text-xs text-[#94A3B8]">
                  <span className="h-px flex-1 bg-[#E2E8F0]" />
                  <span>or</span>
                  <span className="h-px flex-1 bg-[#E2E8F0]" />
                </div>

                {/* One-Click Backend-Driven Google OAuth (zero frontend OAuth processing) */}
                <GoogleSignInButton
                  label="Continue with Google"
                  nextPath={safeUserNextPath(nextParam)}
                />

                {googleConfigured === false && (
                  <p className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
                    Google sign-in is temporarily unavailable on the server. You can still sign in with your mobile
                    number above.
                  </p>
                )}
              </>
            )}
          </div>

          <div className="my-5 flex items-center gap-3 text-xs text-[#94A3B8]">
            <span className="h-px flex-1 bg-[#E2E8F0]" />
            <span>or</span>
            <span className="h-px flex-1 bg-[#E2E8F0]" />
          </div>

          <Link href="/seeker" className="no-underline">
            <button
              type="button"
              className="inline-flex h-10.5 w-full items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 text-sm font-medium text-[#0A2540] hover:bg-[#F8FAFC]"
            >
              <LockKeyhole className="size-4 text-[#0F5257]" /> Continue anonymously as seeker
            </button>
          </Link>
        </div>
      </main>
    </div>
  )
}
