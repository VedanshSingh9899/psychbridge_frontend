'use client'

import {
  AlertCircle,
  ArrowRight,
  Loader2,
  Mail,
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

function safeUserNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/seeker'
  if (!['/seeker', '/video-call'].some((p) => raw.startsWith(p))) return '/seeker'
  return raw
}

function looksLikePhone(val: string): boolean {
  const t = val.trim()
  return Boolean(t) && !t.includes('@') && /^[+\d][\d\s-]*$/.test(t)
}

export default function LoginPage() {
  const router = useRouter()
  const [nextParam, setNextParam] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [googleConfigured, setGoogleConfigured] = useState<boolean | null>(null)
  const [checkingExisting, setCheckingExisting] = useState(true)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  // Unified Email / Phone OTP sign-in state
  const [identifier, setIdentifier] = useState('')
  const [stage, setStage] = useState<'input' | 'otp' | 'granted'>('input')
  const [channel, setChannel] = useState<'email' | 'phone'>('email')
  const [maskedTarget, setMaskedTarget] = useState('')
  const [otpNote, setOtpNote] = useState('')
  const [devOtp, setDevOtp] = useState('')
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''))
  const [resendIn, setResendIn] = useState(0)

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
    if (resendIn <= 0) return
    const t = setInterval(() => setResendIn((s) => s - 1), 1000)
    return () => clearInterval(t)
  }, [resendIn])

  async function sendOtp() {
    const clean = identifier.trim()
    if (!clean) {
      setErr('Enter your email address or phone number.')
      return
    }
    setBusy(true)
    setErr('')
    setOtpNote('')
    setDevOtp('')
    try {
      const res = await seekerApi.sendLoginOtp({ identifier: clean })
      setChannel(res.channel)
      setMaskedTarget(res.maskedTarget || res.maskedEmail || res.maskedPhone || clean)
      setOtpNote(
        res.deliveryMode === 'live'
          ? `6-digit verification code sent to ${res.maskedTarget}.`
          : res.note || `6-digit verification code sent to ${res.maskedTarget}.`,
      )
      if (res.devOtp) setDevOtp(res.devOtp)
      setStage('otp')
      setDigits(Array(6).fill(''))
      setResendIn(res.resendAfterSec || 30)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function verifyOtp() {
    const code = digits.join('')
    if (code.length < 6) {
      setErr('Enter all 6 digits.')
      return
    }
    setBusy(true)
    setErr('')
    try {
      const deviceUuid = getDeviceUuid()
      await seekerApi.verifyLoginOtp({
        identifier: identifier.trim(),
        code,
        deviceUuid: deviceUuid && deviceUuid !== 'ssr' ? deviceUuid : undefined,
      })
      setStage('granted')
      router.replace(safeUserNextPath(nextParam))
    } catch (e) {
      setDigits(Array(6).fill(''))
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (checkingExisting) {
    return (
      <div className="min-h-dvh bg-[#F6F8FA] text-[#0A2540] grid place-items-center px-4">
        <div className="flex items-center gap-2 text-sm text-[#475569]">
          <Loader2 className="size-4 animate-spin text-[#0F5257]" />
          <span>Checking active session…</span>
        </div>
      </div>
    )
  }

  const phoneMode = looksLikePhone(identifier)

  return (
    <div className="min-h-dvh bg-[#F6F8FA] text-[#0A2540] flex flex-col">
      <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-14 sm:h-15 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 text-[#0A2540] no-underline min-w-0">
            <img
              src="/psycbridge-logo.png"
              alt="psycBridge"
              width={32}
              height={32}
              className="size-8 shrink-0 rounded-lg object-cover"
            />
            <span className="truncate">
              <strong className="block text-sm font-semibold leading-tight">psycBridge</strong>
              <span className="hidden sm:block text-[11px] text-[#64748B]">Private Mental Health Support</span>
            </span>
          </Link>

          <Link
            href="/seeker"
            className="shrink-0 text-xs font-medium text-[#0F5257] hover:underline no-underline"
          >
            Talk anonymously
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-6 sm:py-10">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-8 shadow-[0_1px_3px_rgba(10,37,64,0.06)]">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0A2540]">
            Sign in
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {stage === 'otp'
              ? `Enter the 6-digit code sent to ${maskedTarget}.`
              : 'Enter your email or phone number to continue.'}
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
            {stage === 'granted' ? (
              <div className="flex flex-col items-center py-6 text-center">
                <span className="grid size-11 place-items-center rounded-full bg-[#ECFDF5] text-[#059669]">
                  <ShieldCheck className="size-5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-[#0A2540]">Signed in — opening your portal…</p>
                <Loader2 className="mt-3 size-4 animate-spin text-[#0F5257]" />
              </div>
            ) : stage === 'otp' ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  void verifyOtp()
                }}
                className="space-y-4"
              >
                {otpNote && <p className="text-xs text-[#0F5257]">{otpNote}</p>}
                {devOtp && (
                  <div className="rounded-lg border border-[#BAE6FD] bg-[#F0F9FF] px-3 py-2 text-xs text-[#0369A1]">
                    Local dev code ({channel}): <strong className="font-pro-mono">{devOtp}</strong>
                  </div>
                )}
                <OtpBoxes
                  digits={digits}
                  setDigits={setDigits}
                  invalid={!!err && digits.join('').length === 6}
                />
                <button
                  type="submit"
                  disabled={busy || digits.join('').length < 6}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0F5257] px-5 text-sm font-medium text-white hover:bg-[#0B3F43] disabled:opacity-50"
                >
                  {busy ? 'Verifying…' : 'Verify & Sign in'} <ArrowRight className="size-4" />
                </button>
                <div className="flex items-center justify-between pt-1 text-xs">
                  <button
                    type="button"
                    className="text-[#64748B] hover:text-[#0A2540]"
                    onClick={() => {
                      setStage('input')
                      setErr('')
                    }}
                  >
                    ← Change email or phone
                  </button>
                  {resendIn > 0 ? (
                    <span className="text-[#64748B]">Resend in {resendIn}s</span>
                  ) : (
                    <button
                      type="button"
                      className="font-semibold text-[#0F5257] hover:underline"
                      onClick={() => void sendOtp()}
                    >
                      Resend code
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    void sendOtp()
                  }}
                  className="space-y-3.5"
                >
                  <div>
                    <label
                      className="mb-1.5 block text-[13px] font-medium text-[#1E293B]"
                      htmlFor="client-identifier"
                    >
                      Email or phone number
                    </label>
                    <div className="flex h-11 items-center gap-2.5 rounded-lg border border-[#CBD5E1] bg-white px-3 transition-all hover:border-[#94A3B8] focus-within:border-[#0F5257] focus-within:ring-3 focus-within:ring-[#0F5257]/12">
                      {phoneMode ? (
                        <Phone className="size-4 shrink-0 text-[#64748B]" />
                      ) : (
                        <Mail className="size-4 shrink-0 text-[#64748B]" />
                      )}
                      <input
                        id="client-identifier"
                        type="text"
                        autoComplete="username"
                        autoCapitalize="none"
                        autoCorrect="off"
                        value={identifier}
                        onChange={(e) => {
                          setIdentifier(e.target.value)
                          if (err) setErr('')
                        }}
                        placeholder="you@example.com or 98765 43210"
                        className="h-full w-full min-w-0 bg-transparent text-sm text-[#0A2540] outline-none placeholder:text-[#94A3B8]"
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0F5257] px-5 text-sm font-medium text-white hover:bg-[#0B3F43] disabled:opacity-50"
                  >
                    {busy ? 'Sending code…' : 'Continue'} <ArrowRight className="size-4" />
                  </button>
                </form>

                {/* Standard secondary Google option */}
                <div className="flex items-center gap-3 text-xs text-[#94A3B8]">
                  <span className="h-px flex-1 bg-[#E2E8F0]" />
                  <span>or</span>
                  <span className="h-px flex-1 bg-[#E2E8F0]" />
                </div>

                <GoogleSignInButton
                  label="Continue with Google"
                  nextPath={safeUserNextPath(nextParam)}
                  disabled={googleConfigured === false}
                />

                {googleConfigured === false && (
                  <p className="text-center text-[11px] text-[#64748B]">
                    Google sign-in is currently unavailable. Use email or phone above.
                  </p>
                )}
              </>
            )}
          </div>

          <div className="mt-6 border-t border-[#F1F5F9] pt-4 text-center">
            <Link
              href="/seeker"
              className="text-xs font-medium text-[#64748B] hover:text-[#0F5257] no-underline"
            >
              Continue anonymously without signing in →
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
