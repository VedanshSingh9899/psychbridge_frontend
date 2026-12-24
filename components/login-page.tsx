'use client'

import {
  AlertCircle,
  ArrowRight,
  Loader2,
  Mail,
  Phone,
  PhoneCall,
  ShieldCheck,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useLayoutEffect, useState } from 'react'
import GoogleSignInButton from '@/components/google-signin-button'
import OtpBoxes from '@/components/otp-boxes'
import { getDeviceUuid } from '@/lib/api'
import { getOAuthErrorMessage, seekerApi, SeekerApiError } from '@/lib/seeker-api'
import {
  clearSeekerPrivateCache,
  patchSeekerProfileCache,
  readGoogleStatusCache,
  readSeekerProfileCache,
  reconcileGoogleStatus,
  reconcileSeekerProfile,
  touchGoogleStatusEtag,
  touchSeekerProfileEtag,
} from '@/lib/seeker-local-cache'

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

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

  useIsomorphicLayoutEffect(() => {
    const cachedGoogle = readGoogleStatusCache()
    if (cachedGoogle?.data) {
      setGoogleConfigured(cachedGoogle.data.configured)
    }
  }, [])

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
    const cachedGoogle = readGoogleStatusCache()
    seekerApi
      .getGoogleStatusConditional(cachedGoogle?.etag)
      .then((res) => {
        if (cancelled) return
        if (res.status === 'not_modified') {
          touchGoogleStatusEtag(res.etag)
          return
        }
        const diff = reconcileGoogleStatus(res.data, res.etag)
        if (!cachedGoogle || diff.changedFields.includes('configured')) {
          setGoogleConfigured(diff.value.configured)
        }
      })
      .catch(() => {
        // Leave cached or unknown so button remains clickable
      })

    async function checkExistingUserSession() {
      if (oauthError) return
      const cachedMe = readSeekerProfileCache()
      try {
        const res = await seekerApi.getMeConditional(cachedMe?.etag)
        if (cancelled) return
        if (res.status === 'not_modified') {
          touchSeekerProfileEtag(res.etag)
          if (cachedMe?.data) {
            router.replace(safeUserNextPath(rawNext))
          }
          return
        }
        const diff = reconcileSeekerProfile(res.data, res.etag)
        if (diff.value) {
          router.replace(safeUserNextPath(rawNext))
        }
      } catch (e) {
        if (e instanceof SeekerApiError && (e.status === 401 || e.status === 403)) {
          clearSeekerPrivateCache()
        }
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
      const verified = await seekerApi.verifyLoginOtp({
        identifier: identifier.trim(),
        code,
        deviceUuid: deviceUuid && deviceUuid !== 'ssr' ? deviceUuid : undefined,
      })
      if (verified?.user) {
        patchSeekerProfileCache(verified.user)
      }
      setStage('granted')
      router.replace(safeUserNextPath(nextParam))
    } catch (e) {
      setDigits(Array(6).fill(''))
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const phoneMode = looksLikePhone(identifier)

  return (
    <div className="min-h-dvh lavender-paper-bg text-[#231B38] flex flex-col">
      {/* Top 24x7 Crisis Strip */}
      <div className="border-b border-[#DFD6F1] bg-[#EDE7F8] px-3 py-1 text-center text-[11px] font-medium text-[#362857]">
        <a
          href="tel:14416"
          className="inline-flex min-h-10 items-center justify-center gap-1.5 py-1 text-[#362857] no-underline hover:text-[#231B38]"
        >
          <PhoneCall className="size-3 shrink-0 text-[#584787]" />
          <span>
            In crisis? Call <strong className="font-semibold whitespace-nowrap">Tele-MANAS 24×7 (14416)</strong>
          </span>
        </a>
      </div>

      <header className="sticky top-0 z-20 border-b border-[#E6E0F3] bg-[#F8F6FC]/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-14 sm:min-h-16 max-w-6xl items-center justify-between gap-2.5 px-3.5 sm:px-6 py-1.5">
          <Link href="/" className="flex min-h-11 items-center gap-2 sm:gap-2.5 text-[#231B38] no-underline min-w-0">
            <img
              src="/psycbridge-logo.png"
              alt="psycBridge"
              width={34}
              height={34}
              className="size-8.5 shrink-0 rounded-xl object-cover ring-1 ring-[#DDD4F0]"
            />
            <span className="truncate">
              <strong className="block text-sm font-semibold leading-tight">psycBridge</strong>
              <span className="hidden sm:block text-[11px] text-[#6B6285]">Private Mental Health Support</span>
            </span>
          </Link>

          <Link
            href="/seeker"
            className="inline-flex min-h-10.5 shrink-0 items-center whitespace-nowrap rounded-xl border border-[#D4C6EE] bg-white px-3.5 text-xs font-semibold text-[#4D3C7A] hover:bg-[#F2EEFA] no-underline"
          >
            Talk anonymously
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-3.5 sm:px-4 py-5 sm:py-10">
        <div className="rounded-3xl border border-[#E5DFF2] bg-white/95 p-5 sm:p-8 shadow-[0_12px_34px_rgba(59,45,92,0.08)]">
          <p className="font-pro-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#584787]">
            Private Client Access
          </p>
          <h1 className="font-editorial mt-1 text-2xl sm:text-[28px] font-semibold tracking-tight text-[#231B38]">
            Welcome back
          </h1>
          <p className="mt-1 text-sm text-[#52496B]">
            {stage === 'otp'
              ? `Enter the 6-digit code sent to ${maskedTarget}.`
              : 'Sign in with email, phone number, or Google to book sessions and sync your alias.'}
          </p>

          {notice && !err && (
            <div className="mt-4 rounded-xl border border-[#D4C6EE] bg-[#F3EFFB] px-3.5 py-2.5 text-xs text-[#3B2D5C]">
              {notice}
            </div>
          )}

          {err && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#B91C1C]">
              <AlertCircle className="size-4 shrink-0" />
              <span>{err}</span>
            </div>
          )}

          <div className="mt-5 space-y-4">
            {stage === 'granted' ? (
              <div className="flex flex-col items-center py-6 text-center">
                <span className="grid size-12 place-items-center rounded-full bg-[#ECFDF5] text-[#059669]">
                  <ShieldCheck className="size-5.5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-[#231B38]">Signed in — opening your space…</p>
                <Loader2 className="mt-3 size-4 animate-spin text-[#584787]" />
              </div>
            ) : stage === 'otp' ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  void verifyOtp()
                }}
                className="space-y-4"
              >
                {otpNote && <p className="text-xs text-[#4D3C7A]">{otpNote}</p>}
                {devOtp && (
                  <div className="rounded-xl border border-[#D4C6EE] bg-[#F3EFFB] px-3.5 py-2.5 text-xs text-[#3B2D5C]">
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
                  className="inline-flex h-11.5 w-full items-center justify-center gap-2 rounded-xl bg-[#584787] px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#473772] disabled:opacity-50"
                >
                  {busy ? 'Verifying…' : 'Verify & Sign in'} <ArrowRight className="size-4" />
                </button>
                <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                  <button
                    type="button"
                    className="inline-flex min-h-10 items-center px-1 text-[#6B6285] hover:text-[#231B38]"
                    onClick={() => {
                      setStage('input')
                      setErr('')
                    }}
                  >
                    ← Change email or phone
                  </button>
                  {resendIn > 0 ? (
                    <span className="inline-flex min-h-10 items-center text-[#6B6285]">Resend in {resendIn}s</span>
                  ) : (
                    <button
                      type="button"
                      className="inline-flex min-h-10 items-center px-1 font-semibold text-[#584787] hover:underline"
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
                      className="mb-1.5 block text-[13px] font-medium text-[#2E2448]"
                      htmlFor="client-identifier"
                    >
                      Email or phone number
                    </label>
                    <div className="flex h-11.5 items-center gap-2.5 rounded-xl border border-[#D4CBE6] bg-white px-3.5 transition-all hover:border-[#B6A6D4] focus-within:border-[#584787] focus-within:ring-3 focus-within:ring-[#584787]/12">
                      {phoneMode ? (
                        <Phone className="size-4 shrink-0 text-[#766E8F]" />
                      ) : (
                        <Mail className="size-4 shrink-0 text-[#766E8F]" />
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
                        placeholder="Email or 10-digit phone"
                        className="h-full w-full min-w-0 bg-transparent text-sm text-[#231B38] outline-none placeholder:text-[#9A91B2]"
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex h-11.5 w-full items-center justify-center gap-2 rounded-xl bg-[#584787] px-5 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(88,71,135,0.22)] transition-colors hover:bg-[#473772] disabled:opacity-50"
                  >
                    {busy ? 'Sending code…' : 'Continue'} <ArrowRight className="size-4" />
                  </button>
                </form>

                {/* Standard secondary Google option */}
                <div className="flex items-center gap-3 text-xs text-[#8D84A6]">
                  <span className="h-px flex-1 bg-[#E6E0F3]" />
                  <span>or</span>
                  <span className="h-px flex-1 bg-[#E6E0F3]" />
                </div>

                <GoogleSignInButton
                  label="Continue with Google"
                  nextPath={safeUserNextPath(nextParam)}
                  disabled={googleConfigured === false}
                />

                {googleConfigured === false && (
                  <p className="text-center text-[11px] text-[#6B6285]">
                    Google sign-in is currently unavailable. Use email or phone above.
                  </p>
                )}
              </>
            )}
          </div>

          <div className="mt-6 border-t border-[#EFEAF9] pt-4 text-center space-y-2.5">
            <Link
              href="/seeker"
              className="inline-flex min-h-10 items-center justify-center rounded-lg px-2 text-xs font-medium text-[#6B6285] hover:text-[#584787] no-underline"
            >
              <span>
                Continue anonymously without{' '}
                <span className="whitespace-nowrap">signing in →</span>
              </span>
            </Link>
            <p className="text-[11px] leading-6 text-[#7A7194]">
              By continuing, you agree to PsycBridge&apos;s{' '}
              <Link
                href="/terms-of-service"
                className="inline-block py-0.5 font-medium text-[#584787] hover:underline no-underline"
              >
                Terms of Service
              </Link>
              ,{' '}
              <Link
                href="/terms"
                className="inline-block py-0.5 font-medium text-[#584787] hover:underline no-underline"
              >
                Terms &amp; Conditions
              </Link>
              , and{' '}
              <Link
                href="/privacy"
                className="inline-block py-0.5 font-medium text-[#584787] hover:underline no-underline"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
