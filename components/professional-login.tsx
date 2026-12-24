'use client'

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import OtpBoxes from '@/components/professional-otp'
import { proMono, proSans } from '@/lib/pro-fonts'
import {
  clearProPrivateCache,
  readProProfileCache,
  reconcileProProfile,
} from '@/lib/professional-local-cache'
import {
  ProApiError,
  professionalRegistrationApi,
  warmBackend,
} from '@/lib/professional-registration-api'

type LoginView =
  | 'signin'
  | 'otp_verify'
  | 'forgot_identifier'
  | 'forgot_otp'
  | 'forgot_set_password'
  | 'granted'

export default function ProfessionalLoginPage() {
  const router = useRouter()
  const [notice, setNotice] = useState('')

  // Default sign-in method is Password; OTP is the second option
  const [authMethod, setAuthMethod] = useState<'password' | 'otp'>('password')
  const [view, setView] = useState<LoginView>('signin')

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [passwordNotSetPrompt, setPasswordNotSetPrompt] = useState(false)

  // Shared OTP state (used by both OTP sign-in and Forgot/Set Password via Redis)
  const [maskedTarget, setMaskedTarget] = useState('')
  const [deliveryChannel, setDeliveryChannel] = useState<'email' | 'phone'>('email')
  const [deliveryNote, setDeliveryNote] = useState('')
  const [devOtp, setDevOtp] = useState('')
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''))
  const [resendIn, setResendIn] = useState(0)

  // Forgot / First-time Set Password state (after Redis OTP verification)
  const [resetToken, setResetToken] = useState('')
  const [forgotHasPassword, setForgotHasPassword] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [grantedSubtitle, setGrantedSubtitle] = useState('Opening your workspace…')

  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [slowWakeHint, setSlowWakeHint] = useState(false)

  // Keep automatic sign-in active for both temporary (provisional) and verified professional sessions
  // while pre-warming the backend so password/OTP submit is snappy even after a Render cold start.
  useEffect(() => {
    let cancelled = false
    warmBackend()

    const params = new URLSearchParams(window.location.search)
    if (params.get('reason') === 'session_required') {
      clearProPrivateCache()
      setNotice('Please sign in to access your practitioner workspace.')
    }

    professionalRegistrationApi
      .getMe()
      .then((me) => {
        if (!cancelled && me) {
          reconcileProProfile(me, null)
          router.replace(me.verificationStage === 'draft' ? '/professional/register' : '/professional/dashboard')
        }
      })
      .catch((e) => {
        if (e instanceof ProApiError && (e.status === 401 || e.status === 403)) {
          clearProPrivateCache()
        }
        // No active session — login form is already visible
      })

    return () => {
      cancelled = true
    }
  }, [router])

  useEffect(() => {
    if (!busy) {
      setSlowWakeHint(false)
      return
    }
    const t = setTimeout(() => setSlowWakeHint(true), 3500)
    return () => clearTimeout(t)
  }, [busy])

  useEffect(() => {
    if (resendIn <= 0) return
    const t = setInterval(() => setResendIn((s) => s - 1), 1000)
    return () => clearInterval(t)
  }, [resendIn])

  function clearFeedback() {
    setErr('')
    setNotice('')
    setPasswordNotSetPrompt(false)
  }

  function returnToSignIn(method: 'password' | 'otp' = authMethod) {
    setAuthMethod(method)
    setView('signin')
    setErr('')
    setDeliveryNote('')
    setDevOtp('')
    setDigits(Array(6).fill(''))
    setResetToken('')
    setNewPassword('')
    setConfirmPassword('')
    setPasswordNotSetPrompt(false)
  }

  // ---- Password Sign-In (Default) ----
  async function signInWithPassword() {
    const clean = identifier.trim()
    if (!clean) {
      setErr('Enter your Temporary Login ID (PB-PROV-XXXXXX), email address, or 10-digit mobile number.')
      return
    }
    if (!password) {
      setErr('Enter your password.')
      return
    }
    setBusy(true)
    clearFeedback()
    try {
      const res = await professionalRegistrationApi.loginWithPassword({
        identifier: clean,
        password,
      })
      if (readProProfileCache()?.data?.accountId !== res.user.accountId) {
        clearProPrivateCache()
      }
      // Pre-warm full profile during the 450ms welcome animation so /dashboard renders immediately
      if (res.user.verificationStage !== 'draft') {
        void professionalRegistrationApi
          .getMe({ force: true })
          .then((me) => reconcileProProfile(me, null))
          .catch(() => {})
      }
      setGrantedSubtitle('Opening your workspace…')
      setView('granted')
      const dest = res.user.verificationStage === 'draft' ? '/professional/register' : '/professional/dashboard'
      setTimeout(() => {
        router.replace(dest)
      }, 450)
    } catch (e) {
      if (e instanceof ProApiError && e.code === 'PASSWORD_NOT_SET') {
        setPasswordNotSetPrompt(true)
        setErr(e.message)
      } else {
        setErr((e as Error).message)
      }
    } finally {
      setBusy(false)
    }
  }

  // ---- OTP Sign-In ----
  async function sendLoginCode() {
    const clean = identifier.trim()
    if (!clean) {
      setErr('Enter your Temporary Login ID (PB-PROV-XXXXXX), email address, or 10-digit mobile number.')
      return
    }
    setBusy(true)
    clearFeedback()
    setDeliveryNote('')
    setDevOtp('')
    try {
      const res = await professionalRegistrationApi.sendLoginOtp({ identifier: clean })
      setMaskedTarget(res.maskedTarget)
      setDeliveryChannel(res.channel)
      setDeliveryNote(
        res.deliveryMode === 'live'
          ? `Real 6-digit OTP sent via ${res.provider.toUpperCase()} to ${res.maskedTarget}.`
          : res.note || `OTP dispatched to ${res.maskedTarget}.`,
      )
      if (res.devOtp) setDevOtp(res.devOtp)
      setView('otp_verify')
      setDigits(Array(6).fill(''))
      setResendIn(res.resendAfterSec || 30)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function verifyLoginCode() {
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
      if (readProProfileCache()?.data?.accountId !== res.user.accountId) {
        clearProPrivateCache()
      }
      if (res.user.verificationStage !== 'draft') {
        void professionalRegistrationApi
          .getMe({ force: true })
          .then((me) => reconcileProProfile(me, null))
          .catch(() => {})
      }
      setGrantedSubtitle('Opening your workspace…')
      setView('granted')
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

  // ---- Forgot / First-Time Set Password via Redis OTP ----
  function openForgotPassword(autoSend = false) {
    clearFeedback()
    setDeliveryNote('')
    setDevOtp('')
    setDigits(Array(6).fill(''))
    setResetToken('')
    setNewPassword('')
    setConfirmPassword('')
    setView('forgot_identifier')
    if (autoSend && identifier.trim()) {
      void sendForgotCode(identifier.trim())
    }
  }

  async function sendForgotCode(explicitId?: string) {
    const clean = (explicitId ?? identifier).trim()
    if (!clean) {
      setErr('Enter your Temporary Login ID (PB-PROV-XXXXXX), email address, or 10-digit mobile number.')
      return
    }
    setBusy(true)
    clearFeedback()
    setDeliveryNote('')
    setDevOtp('')
    try {
      const res = await professionalRegistrationApi.sendForgotPasswordOtp({ identifier: clean })
      setMaskedTarget(res.maskedTarget)
      setDeliveryChannel(res.channel)
      setForgotHasPassword(Boolean(res.hasPassword))
      setDeliveryNote(
        res.deliveryMode === 'live'
          ? `6-digit verification OTP sent via ${res.provider.toUpperCase()} to ${res.maskedTarget}.`
          : res.note || `6-digit verification OTP dispatched to ${res.maskedTarget}.`,
      )
      if (res.devOtp) setDevOtp(res.devOtp)
      setView('forgot_otp')
      setDigits(Array(6).fill(''))
      setResendIn(res.resendAfterSec || 30)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function verifyForgotCode() {
    const entered = digits.join('')
    if (entered.length < 6) {
      setErr('Enter all 6 digits.')
      return
    }
    setBusy(true)
    setErr('')
    try {
      const res = await professionalRegistrationApi.verifyForgotPasswordOtp({
        identifier: identifier.trim(),
        code: entered,
        channel: deliveryChannel,
      })
      setResetToken(res.resetToken)
      setForgotHasPassword(Boolean(res.hasPassword))
      setDigits(Array(6).fill(''))
      setNewPassword('')
      setConfirmPassword('')
      setView('forgot_set_password')
    } catch (e) {
      setDigits(Array(6).fill(''))
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function saveNewPasswordAfterOtp() {
    if (newPassword.length < 8) {
      setErr('Password must be at least 8 characters long.')
      return
    }
    if (newPassword !== confirmPassword) {
      setErr('Passwords do not match.')
      return
    }
    setBusy(true)
    setErr('')
    try {
      const res = await professionalRegistrationApi.completeForgotPassword({
        resetToken,
        newPassword,
        confirmPassword,
      })
      if (readProProfileCache()?.data?.accountId !== res.user.accountId) {
        clearProPrivateCache()
      }
      if (res.user.verificationStage !== 'draft') {
        void professionalRegistrationApi
          .getMe({ force: true })
          .then((me) => reconcileProProfile(me, null))
          .catch(() => {})
      }
      setGrantedSubtitle(
        res.hadPassword ? 'Password updated — opening your workspace…' : 'Password saved — opening your workspace…',
      )
      setView('granted')
      const dest = res.user.verificationStage === 'draft' ? '/professional/register' : '/professional/dashboard'
      setTimeout(() => {
        router.replace(dest)
      }, 450)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={`${proSans.className} min-h-dvh bg-[#F9F5FA] text-[#231B38] flex flex-col justify-center px-3.5 sm:px-4 py-6 sm:py-10`}>
      <div className="mx-auto w-full max-w-md">
        <Link href="/professional" className="mb-5 sm:mb-7 inline-flex min-h-11 items-center gap-2.5 text-[#231B38] no-underline">
          <img src="/psycbridge-logo.png" alt="psycBridge" width={32} height={32} className="size-8 shrink-0 rounded-lg object-cover" />
          <span>
            <strong className="block text-sm font-semibold leading-tight">psycBridge</strong>
            <span className="block text-[11px] text-[#6B6285]">Practitioner Portal</span>
          </span>
        </Link>

        <main className="rounded-2xl border border-[#E8DFEE] bg-white p-5 sm:p-8 shadow-[0_1px_3px_rgba(10,37,64,0.06)]">
          <p className={`${proMono.className} text-[11px] font-medium uppercase tracking-wider text-[#584787]`}>
            {view.startsWith('forgot_') ? 'Password Setup & Recovery' : 'Practitioner Sign-In'}
          </p>

          {notice && !err && view === 'signin' && (
            <div className="mt-3 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2 text-xs text-[#1D4ED8]">
              {notice}
            </div>
          )}

          {slowWakeHint && busy && (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#E8DFEE] bg-[#FAF6FB] px-3 py-2 text-xs text-[#584787]">
              <Loader2 className="size-3.5 shrink-0 animate-spin" />
              <span>Waking secure server — first connection can take a few seconds…</span>
            </div>
          )}

          {view === 'granted' ? (
            <div className="flex flex-col items-center py-8 text-center">
              <span className="grid size-12 place-items-center rounded-full bg-[#ECFDF5] text-[#059669]">
                <ShieldCheck className="size-6" />
              </span>
              <h1 className="mt-4 text-xl font-semibold text-[#231B38]">Welcome back</h1>
              <p className="mt-1 text-sm text-[#6B6285]">{grantedSubtitle}</p>
              <Loader2 className="mt-4 size-4 animate-spin text-[#584787]" />
            </div>
          ) : view === 'otp_verify' ? (
            <>
              <h1 className="mt-1 text-xl font-semibold tracking-tight text-[#231B38]">
                Verify {deliveryChannel === 'email' ? 'your email OTP' : 'your mobile OTP'}
              </h1>
              <p className="mt-1 text-sm text-[#52496B]">
                Enter the 6-digit code sent to <strong className="text-[#231B38]">{maskedTarget}</strong>.
              </p>
              {deliveryNote && <p className="mt-1.5 text-xs text-[#584787]">{deliveryNote}</p>}
              {devOtp && (
                <div className="mt-3 rounded-lg border border-[#D8CBE6] bg-[#FAF6FB] px-3 py-2 text-xs text-[#3B2D5C]">
                  Local dev code: <strong className={proMono.className}>{devOtp}</strong>
                </div>
              )}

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
                onClick={() => void verifyLoginCode()}
                disabled={busy || digits.join('').length < 6}
                className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#584787] px-5 text-sm font-medium text-white hover:bg-[#473772] disabled:opacity-50"
              >
                {busy ? 'Verifying…' : 'Verify & continue'} <ArrowRight className="size-4" />
              </button>

              <div className="mt-4 flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  className="inline-flex min-h-10 items-center px-1 text-[#6B6285] hover:text-[#231B38]"
                  onClick={() => returnToSignIn('otp')}
                >
                  ← Change ID / email
                </button>
                {resendIn > 0 ? (
                  <span className="inline-flex min-h-10 items-center text-[#6B6285]">Resend in {resendIn}s</span>
                ) : (
                  <button
                    type="button"
                    className="inline-flex min-h-10 items-center px-1 font-semibold text-[#584787] hover:underline"
                    onClick={() => void sendLoginCode()}
                  >
                    Resend code
                  </button>
                )}
              </div>
            </>
          ) : view === 'forgot_identifier' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void sendForgotCode()
              }}
            >
              <h1 className="mt-1 text-xl font-semibold tracking-tight text-[#231B38]">
                Set or reset your password
              </h1>
              <p className="mt-1 text-sm text-[#52496B]">
                Enter your <strong>Temporary Login ID</strong> (<code className={proMono.className}>PB-PROV-XXXXXX</code>), registered email, or mobile number. After verifying your 6-digit OTP, you can set a new password even if you haven&apos;t created one yet.
              </p>

              <div className="mt-5">
                <label htmlFor="forgot-identifier" className="mb-1.5 block text-[13px] font-medium text-[#2E2448]">
                  Temporary Login ID, Email, or Mobile
                </label>
                <div className="flex h-11 items-center gap-2.5 rounded-lg border border-[#D8CBE6] bg-white px-3 focus-within:border-[#584787] focus-within:ring-3 focus-within:ring-[#584787]/12">
                  <KeyRound className="size-4 shrink-0 text-[#6B6285]" />
                  <input
                    id="forgot-identifier"
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value)
                      if (err) setErr('')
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
                type="submit"
                disabled={busy}
                className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#584787] px-5 text-sm font-medium text-white hover:bg-[#473772] disabled:opacity-50"
              >
                {busy ? 'Sending OTP…' : 'Send verification OTP'} <ArrowRight className="size-4" />
              </button>

              <div className="mt-4 flex items-center justify-between text-xs">
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-[#6B6285] hover:text-[#231B38]"
                  onClick={() => returnToSignIn('password')}
                >
                  <ArrowLeft className="size-3.5" /> Back to sign in
                </button>
                <button
                  type="button"
                  className="font-semibold text-[#584787] hover:underline"
                  onClick={() => returnToSignIn('otp')}
                >
                  Sign in with OTP instead
                </button>
              </div>
            </form>
          ) : view === 'forgot_otp' ? (
            <>
              <h1 className="mt-1 text-xl font-semibold tracking-tight text-[#231B38]">
                Verify OTP to {forgotHasPassword ? 'reset password' : 'set password'}
              </h1>
              <p className="mt-1 text-sm text-[#52496B]">
                Enter the 6-digit code sent to <strong className="text-[#231B38]">{maskedTarget}</strong>.
              </p>
              {deliveryNote && <p className="mt-1.5 text-xs text-[#584787]">{deliveryNote}</p>}
              {devOtp && (
                <div className="mt-3 rounded-lg border border-[#D8CBE6] bg-[#FAF6FB] px-3 py-2 text-xs text-[#3B2D5C]">
                  Local dev code: <strong className={proMono.className}>{devOtp}</strong>
                </div>
              )}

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
                onClick={() => void verifyForgotCode()}
                disabled={busy || digits.join('').length < 6}
                className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#584787] px-5 text-sm font-medium text-white hover:bg-[#473772] disabled:opacity-50"
              >
                {busy ? 'Verifying OTP…' : 'Verify OTP & continue'} <ArrowRight className="size-4" />
              </button>

              <div className="mt-4 flex items-center justify-between text-xs">
                <button
                  type="button"
                  className="text-[#6B6285] hover:text-[#231B38]"
                  onClick={() => {
                    setView('forgot_identifier')
                    setErr('')
                  }}
                >
                  ← Change ID / email
                </button>
                {resendIn > 0 ? (
                  <span className="text-[#6B6285]">Resend in {resendIn}s</span>
                ) : (
                  <button
                    type="button"
                    className="font-semibold text-[#584787] hover:underline"
                    onClick={() => void sendForgotCode()}
                  >
                    Resend code
                  </button>
                )}
              </div>
            </>
          ) : view === 'forgot_set_password' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void saveNewPasswordAfterOtp()
              }}
            >
              <h1 className="mt-1 text-xl font-semibold tracking-tight text-[#231B38]">
                {forgotHasPassword ? 'Create a new password' : 'Set your password'}
              </h1>
              <p className="mt-1 text-sm text-[#52496B]">
                OTP verified for <strong className="text-[#231B38]">{maskedTarget}</strong>. Choose a password (at least 8 characters) to sign in now and on future visits.
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label htmlFor="forgot-new-password" className="mb-1.5 block text-[13px] font-medium text-[#2E2448]">
                    New Password
                  </label>
                  <div className="flex h-11 items-center gap-2.5 rounded-lg border border-[#D8CBE6] bg-white px-3 focus-within:border-[#584787] focus-within:ring-3 focus-within:ring-[#584787]/12">
                    <Lock className="size-4 shrink-0 text-[#6B6285]" />
                    <input
                      id="forgot-new-password"
                      type={showNewPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value)
                        if (err) setErr('')
                      }}
                      placeholder="Minimum 8 characters"
                      autoFocus
                      className="h-full w-full bg-transparent text-sm text-[#231B38] outline-none placeholder:text-[#8D84A6]"
                    />
                    <button
                      type="button"
                      aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowNewPassword((v) => !v)}
                      className="grid size-10 -mr-2 shrink-0 place-items-center rounded-lg text-[#6B6285] hover:bg-[#FAF6FB] hover:text-[#231B38]"
                    >
                      {showNewPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="forgot-confirm-password" className="mb-1.5 block text-[13px] font-medium text-[#2E2448]">
                    Confirm Password
                  </label>
                  <div className="flex h-11 items-center gap-2.5 rounded-lg border border-[#D8CBE6] bg-white px-3 focus-within:border-[#584787] focus-within:ring-3 focus-within:ring-[#584787]/12">
                    <Lock className="size-4 shrink-0 text-[#6B6285]" />
                    <input
                      id="forgot-confirm-password"
                      type={showNewPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value)
                        if (err) setErr('')
                      }}
                      placeholder="Re-enter your password"
                      className="h-full w-full bg-transparent text-sm text-[#231B38] outline-none placeholder:text-[#8D84A6]"
                    />
                  </div>
                </div>
              </div>

              {err && (
                <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{err}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={busy || newPassword.length < 8 || confirmPassword.length < 8}
                className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#584787] px-5 text-sm font-medium text-white hover:bg-[#473772] disabled:opacity-50"
              >
                {busy ? 'Saving password…' : 'Save password & sign in'} <ArrowRight className="size-4" />
              </button>

              <div className="mt-4 text-xs">
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-[#6B6285] hover:text-[#231B38]"
                  onClick={() => returnToSignIn('password')}
                >
                  <ArrowLeft className="size-3.5" /> Cancel &amp; back to sign in
                </button>
              </div>
            </form>
          ) : (
            <>
              <h1 className="mt-1 text-xl font-semibold tracking-tight text-[#231B38]">Sign in to your practice</h1>
              <p className="mt-1 text-sm text-[#52496B]">
                Use your <strong>Temporary Login ID</strong> (<code className={proMono.className}>PB-PROV-XXXXXX</code>), registered email, or mobile number.
              </p>

              {/* 2 Sign-in options: Password (default) or OTP */}
              <div
                className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-[#E8DFEE] bg-[#FAF6FB] p-1"
                role="tablist"
                aria-label="Sign-in method"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMethod === 'password'}
                  onClick={() => {
                    setAuthMethod('password')
                    clearFeedback()
                  }}
                  className={`inline-flex min-h-10.5 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2 text-xs font-semibold transition-colors ${
                    authMethod === 'password'
                      ? 'bg-white text-[#231B38] shadow-xs ring-1 ring-[#E8DFEE]'
                      : 'text-[#6B6285] hover:text-[#231B38]'
                  }`}
                >
                  <Lock className="size-3.5 shrink-0" /> Password
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMethod === 'otp'}
                  onClick={() => {
                    setAuthMethod('otp')
                    clearFeedback()
                  }}
                  className={`inline-flex min-h-10.5 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2 text-xs font-semibold transition-colors ${
                    authMethod === 'otp'
                      ? 'bg-white text-[#231B38] shadow-xs ring-1 ring-[#E8DFEE]'
                      : 'text-[#6B6285] hover:text-[#231B38]'
                  }`}
                >
                  <KeyRound className="size-3.5 shrink-0" />
                  <span className="min-[360px]:hidden">OTP</span>
                  <span className="hidden min-[360px]:inline">Sign in with OTP</span>
                </button>
              </div>

              {authMethod === 'password' ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    void signInWithPassword()
                  }}
                  className="mt-5 space-y-4"
                >
                  <div>
                    <label htmlFor="login-identifier" className="mb-1.5 block text-[13px] font-medium text-[#2E2448]">
                      Temporary Login ID, Email, or Mobile
                    </label>
                    <div className="flex h-11 items-center gap-2.5 rounded-lg border border-[#D8CBE6] bg-white px-3 focus-within:border-[#584787] focus-within:ring-3 focus-within:ring-[#584787]/12">
                      <KeyRound className="size-4 shrink-0 text-[#6B6285]" />
                      <input
                        id="login-identifier"
                        autoComplete="username"
                        value={identifier}
                        onChange={(e) => {
                          setIdentifier(e.target.value)
                          if (err) clearFeedback()
                        }}
                        placeholder="PB-PROV-481920 or you@example.com"
                        autoFocus
                        className="h-full w-full bg-transparent text-sm text-[#231B38] outline-none placeholder:text-[#8D84A6]"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label htmlFor="login-password" className="block text-[13px] font-medium text-[#2E2448]">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => openForgotPassword(false)}
                        className="inline-flex min-h-10 items-center px-1 text-xs font-semibold text-[#584787] hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="flex h-11.5 items-center gap-2 rounded-lg border border-[#D8CBE6] bg-white px-3 focus-within:border-[#584787] focus-within:ring-3 focus-within:ring-[#584787]/12">
                      <Lock className="size-4 shrink-0 text-[#6B6285]" />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value)
                          if (err) clearFeedback()
                        }}
                        placeholder="Enter your password"
                        className="h-full w-full min-w-0 bg-transparent text-sm text-[#231B38] outline-none placeholder:text-[#8D84A6]"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword((v) => !v)}
                        className="grid size-10 -mr-2 shrink-0 place-items-center rounded-lg text-[#6B6285] hover:bg-[#FAF6FB] hover:text-[#231B38]"
                      >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                    <p className="mt-1.5 text-[11px] text-[#6B6285]">
                      Haven&apos;t set a password yet? Click <strong>Forgot password?</strong> to set one via OTP, or switch to OTP sign-in.
                    </p>
                  </div>

                  {err && (
                    <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-xs text-[#B91C1C] space-y-2">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="mt-0.5 size-4 shrink-0" />
                        <span>{err}</span>
                      </div>
                      {passwordNotSetPrompt && (
                        <div className="flex flex-wrap gap-2 pl-6">
                          <button
                            type="button"
                            onClick={() => openForgotPassword(true)}
                            className="rounded-md bg-[#584787] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#473772]"
                          >
                            Set password via OTP
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAuthMethod('otp')
                              clearFeedback()
                            }}
                            className="rounded-md border border-[#D8CBE6] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#231B38] hover:bg-[#FAF6FB]"
                          >
                            Sign in with OTP
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#584787] px-5 text-sm font-medium text-white hover:bg-[#473772] disabled:opacity-50"
                  >
                    {busy ? 'Signing in…' : 'Sign in'} <ArrowRight className="size-4" />
                  </button>
                </form>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    void sendLoginCode()
                  }}
                  className="mt-5"
                >
                  <div>
                    <label htmlFor="login-identifier-otp" className="mb-1.5 block text-[13px] font-medium text-[#2E2448]">
                      Temporary Login ID, Email, or Mobile
                    </label>
                    <div className="flex h-11 items-center gap-2.5 rounded-lg border border-[#D8CBE6] bg-white px-3 focus-within:border-[#584787] focus-within:ring-3 focus-within:ring-[#584787]/12">
                      <KeyRound className="size-4 shrink-0 text-[#6B6285]" />
                      <input
                        id="login-identifier-otp"
                        value={identifier}
                        onChange={(e) => {
                          setIdentifier(e.target.value)
                          if (err) clearFeedback()
                        }}
                        placeholder="PB-PROV-481920 or you@example.com"
                        autoFocus
                        className="h-full w-full bg-transparent text-sm text-[#231B38] outline-none placeholder:text-[#8D84A6]"
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-[#6B6285]">
                      We&apos;ll send a live 6-digit one-time code to your registered email or mobile.
                    </p>
                  </div>

                  {err && (
                    <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
                      <AlertCircle className="size-4 shrink-0" />
                      <span>{err}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#584787] px-5 text-sm font-medium text-white hover:bg-[#473772] disabled:opacity-50"
                  >
                    {busy ? 'Sending OTP…' : 'Send OTP'} <ArrowRight className="size-4" />
                  </button>
                </form>
              )}
            </>
          )}

          <div className="mt-6 border-t border-[#E8DFEE] pt-4 text-center text-xs text-[#52496B]">
            New to psycBridge?{' '}
            <Link
              href="/professional/register"
              className="inline-flex min-h-10 items-center px-1 font-semibold text-[#584787] hover:underline no-underline"
            >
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
