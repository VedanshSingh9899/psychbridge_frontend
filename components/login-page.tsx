'use client'

import {
  AlertCircle,
  ArrowRight,
  Headphones,
  KeyRound,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import OtpBoxes from '@/components/professional-otp'
import { adminApi } from '@/lib/admin-api'
import { getListenerSession, setListenerSession } from '@/lib/api'
import { professionalRegistrationApi } from '@/lib/professional-registration-api'

type LoginRole = 'practitioner' | 'admin' | 'listener'

const PILOT_LISTENER_OTP = '123456'

const INPUT =
  'h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0A2540] outline-none transition-all placeholder:text-[#94A3B8] hover:border-[#94A3B8] focus:border-[#0F5257] focus:ring-3 focus:ring-[#0F5257]/12'

function safeNextPath(raw: string | null, allowedPrefix: string, fallback: string): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return fallback
  if (!raw.startsWith(allowedPrefix)) return fallback
  return raw
}

export default function LoginPage() {
  const router = useRouter()
  const [role, setRole] = useState<LoginRole>('practitioner')
  const [nextParam, setNextParam] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [checkingExisting, setCheckingExisting] = useState(true)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  // Practitioner OTP state (live backend)
  const [proIdentifier, setProIdentifier] = useState('')
  const [proStage, setProStage] = useState<'identifier' | 'otp' | 'granted'>('identifier')
  const [proMaskedTarget, setProMaskedTarget] = useState('')
  const [proChannel, setProChannel] = useState<'email' | 'phone'>('email')
  const [proDeliveryNote, setProDeliveryNote] = useState('')
  const [proDigits, setProDigits] = useState<string[]>(Array(6).fill(''))
  const [proResendIn, setProResendIn] = useState(0)

  // Admin credentials state (live backend)
  const [adminEmail, setAdminEmail] = useState('')
  const [adminPassword, setAdminPassword] = useState('')

  // Listener pilot sign-in state
  const [listenerName, setListenerName] = useState('')
  const [phone, setPhone] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')

  // Parse query params (?role=..., ?next=..., ?reason=...) on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const rawRole = (params.get('role') || '').toLowerCase()
    const rawNext = params.get('next')
    const reason = params.get('reason')

    let initialRole: LoginRole = 'practitioner'
    if (rawRole === 'admin' || rawRole === 'coordinator') initialRole = 'admin'
    else if (rawRole === 'listener') initialRole = 'listener'
    else if (rawRole === 'practitioner' || rawRole === 'professional') initialRole = 'practitioner'

    setRole(initialRole)
    setNextParam(rawNext)
    if (reason === 'session_required') {
      setNotice('Please sign in to open your workspace.')
    }

    let cancelled = false
    async function checkExistingForInitialRole() {
      try {
        if (initialRole === 'practitioner') {
          const me = await professionalRegistrationApi.getMe()
          if (!cancelled && me) {
            const dest =
              me.verificationStage === 'draft'
                ? '/professional/register'
                : safeNextPath(rawNext, '/professional', '/professional/dashboard')
            router.replace(dest)
            return
          }
        } else if (initialRole === 'admin') {
          const adm = await adminApi.me()
          if (!cancelled && adm) {
            router.replace(safeNextPath(rawNext, '/admin', '/admin/dashboard'))
            return
          }
        } else if (initialRole === 'listener') {
          const ls = getListenerSession()
          if (!cancelled && ls) {
            router.replace(safeNextPath(rawNext, '/listener', '/listener/dashboard'))
            return
          }
        }
      } catch {
        // No active session for this role — show sign-in form
      } finally {
        if (!cancelled) setCheckingExisting(false)
      }
    }

    void checkExistingForInitialRole()
    return () => {
      cancelled = true
    }
  }, [router])

  useEffect(() => {
    if (proResendIn <= 0) return
    const t = setInterval(() => setProResendIn((s) => s - 1), 1000)
    return () => clearInterval(t)
  }, [proResendIn])

  function switchRole(nextRole: LoginRole) {
    setRole(nextRole)
    setErr('')
    setNotice('')
  }

  // ---- Practitioner Live OTP ----
  async function sendProOtp() {
    const clean = proIdentifier.trim()
    if (!clean) {
      setErr('Enter your Temporary Login ID (PB-PROV-XXXXXX), registered email, or 10-digit mobile number.')
      return
    }
    setBusy(true)
    setErr('')
    setProDeliveryNote('')
    try {
      const res = await professionalRegistrationApi.sendLoginOtp({ identifier: clean })
      setProMaskedTarget(res.maskedTarget)
      setProChannel(res.channel)
      setProDeliveryNote(
        res.deliveryMode === 'live'
          ? `6-digit OTP sent via ${res.provider.toUpperCase()} to ${res.maskedTarget}.`
          : res.note || `OTP dispatched to ${res.maskedTarget}.`,
      )
      setProStage('otp')
      setProDigits(Array(6).fill(''))
      setProResendIn(res.resendAfterSec || 30)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function verifyProOtp() {
    const entered = proDigits.join('')
    if (entered.length < 6) {
      setErr('Enter all 6 digits.')
      return
    }
    setBusy(true)
    setErr('')
    try {
      const res = await professionalRegistrationApi.verifyLoginOtp({
        identifier: proIdentifier.trim(),
        code: entered,
        channel: proChannel,
      })
      setProStage('granted')
      const dest =
        res.user.verificationStage === 'draft'
          ? '/professional/register'
          : safeNextPath(nextParam, '/professional', '/professional/dashboard')
      router.replace(dest)
    } catch (e) {
      setProDigits(Array(6).fill(''))
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  // ---- Admin Live Email + Password ----
  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    setBusy(true)
    try {
      await adminApi.login(adminEmail.trim(), adminPassword)
      setAdminPassword('')
      router.replace(safeNextPath(nextParam, '/admin', '/admin/dashboard'))
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  // ---- Listener Pilot OTP ----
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
    router.replace(safeNextPath(nextParam, '/listener', '/listener/dashboard'))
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
          <Link href="/?portal=1" className="flex items-center gap-2.5 text-[#0A2540] no-underline">
            <span className="grid size-8 place-items-center rounded-lg bg-[#0F5257] text-xs font-bold text-white">
              PB
            </span>
            <span>
              <strong className="block text-sm font-semibold leading-tight">psycBridge</strong>
              <span className="block text-[11px] text-[#64748B]">Clinical &amp; Listener Network</span>
            </span>
          </Link>

          <div className="flex items-center gap-4 text-xs">
            <Link href="/seeker" className="text-[#475569] hover:text-[#0A2540] no-underline">
              Talk Now (Seeker)
            </Link>
            <Link href="/professional/register" className="font-semibold text-[#0F5257] hover:underline no-underline">
              Join as Practitioner
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-[0_1px_3px_rgba(10,37,64,0.06)]">
          <p className="font-pro-mono text-[11px] font-medium uppercase tracking-wider text-[#0F5257]">
            Workspace Sign-In
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-[#0A2540]">
            Sign in to continue
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Select your role below. Seekers can{' '}
            <Link href="/seeker" className="font-medium text-[#0F5257] underline">
              start a talk without an account
            </Link>
            .
          </p>

          <div
            className="mt-5 grid grid-cols-3 gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1"
            role="tablist"
            aria-label="Workspace role"
          >
            {(
              [
                ['practitioner', 'Practitioner', Stethoscope],
                ['admin', 'Admin', ShieldCheck],
                ['listener', 'Listener', Headphones],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={role === id}
                onClick={() => switchRole(id)}
                className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition-all ${
                  role === id
                    ? 'bg-white text-[#0A2540] shadow-xs border border-[#E2E8F0]'
                    : 'text-[#64748B] hover:text-[#0A2540]'
                }`}
              >
                <Icon className="size-3.5" /> {label}
              </button>
            ))}
          </div>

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

          {/* TAB 1: PRACTITIONER (LIVE OTP) */}
          {role === 'practitioner' && (
            <div className="mt-5">
              {proStage === 'granted' ? (
                <div className="flex flex-col items-center py-6 text-center">
                  <span className="grid size-11 place-items-center rounded-full bg-[#ECFDF5] text-[#059669]">
                    <ShieldCheck className="size-5" />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-[#0A2540]">Signed in — opening workspace…</p>
                  <Loader2 className="mt-3 size-4 animate-spin text-[#0F5257]" />
                </div>
              ) : proStage === 'otp' ? (
                <div className="space-y-4">
                  <p className="text-sm text-[#475569]">
                    Enter the 6-digit code sent to <strong className="text-[#0A2540]">{proMaskedTarget}</strong>.
                  </p>
                  {proDeliveryNote && <p className="text-xs text-[#0F5257]">{proDeliveryNote}</p>}
                  <OtpBoxes
                    digits={proDigits}
                    setDigits={setProDigits}
                    invalid={!!err && proDigits.join('').length === 6}
                  />
                  <button
                    type="button"
                    onClick={() => void verifyProOtp()}
                    disabled={busy || proDigits.join('').length < 6}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0F5257] px-5 text-sm font-medium text-white hover:bg-[#0B3F43] disabled:opacity-50"
                  >
                    {busy ? 'Verifying…' : 'Verify & open workspace'} <ArrowRight className="size-4" />
                  </button>
                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      className="text-[#64748B] hover:text-[#0A2540]"
                      onClick={() => {
                        setProStage('identifier')
                        setErr('')
                      }}
                    >
                      ← Change ID / email
                    </button>
                    {proResendIn > 0 ? (
                      <span className="text-[#64748B]">Resend in {proResendIn}s</span>
                    ) : (
                      <button
                        type="button"
                        className="font-semibold text-[#0F5257] hover:underline"
                        onClick={() => void sendProOtp()}
                      >
                        Resend code
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    void sendProOtp()
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-[#1E293B]" htmlFor="pro-id">
                      Temporary Login ID, Email, or Mobile
                    </label>
                    <div className="flex h-11 items-center gap-2.5 rounded-lg border border-[#CBD5E1] bg-white px-3 focus-within:border-[#0F5257] focus-within:ring-3 focus-within:ring-[#0F5257]/12">
                      <KeyRound className="size-4 shrink-0 text-[#64748B]" />
                      <input
                        id="pro-id"
                        value={proIdentifier}
                        onChange={(e) => setProIdentifier(e.target.value)}
                        placeholder="PB-PROV-481920 or you@example.com"
                        className="h-full w-full bg-transparent text-sm text-[#0A2540] outline-none placeholder:text-[#94A3B8]"
                        required
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0F5257] px-5 text-sm font-medium text-white hover:bg-[#0B3F43] disabled:opacity-50"
                  >
                    {busy ? 'Sending OTP…' : 'Send Login OTP'} <ArrowRight className="size-4" />
                  </button>
                </form>
              )}
            </div>
          )}

          {/* TAB 2: ADMIN / CLINICAL REVIEWER (LIVE BCRYPT AUTH) */}
          {role === 'admin' && (
            <form onSubmit={handleAdminLogin} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#1E293B]" htmlFor="admin-email">
                  Admin email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="username"
                  placeholder="admin@psycbridge.in"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className={INPUT}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#1E293B]" htmlFor="admin-password">
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Enter admin password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className={INPUT}
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0F5257] px-5 text-sm font-medium text-white hover:bg-[#0B3F43] disabled:opacity-50"
              >
                {busy ? 'Signing in…' : 'Sign in to Admin Console'} <ArrowRight className="size-4" />
              </button>
            </form>
          )}

          {/* TAB 3: SUPERVISED LISTENER (PILOT SHIFT SIGN-IN) */}
          {role === 'listener' && (
            !otpSent ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  sendListenerOtp()
                }}
                className="mt-5 space-y-4"
              >
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-[#1E293B]" htmlFor="listener-name">
                    Display alias <span className="font-normal text-[#64748B]">(Optional)</span>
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
                  <label className="mb-1.5 block text-[13px] font-medium text-[#1E293B]" htmlFor="phone">
                    Registered shift phone (10-digit)
                  </label>
                  <input
                    className={`${INPUT} font-pro-mono`}
                    id="phone"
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
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0F5257] px-5 text-sm font-medium text-white hover:bg-[#0B3F43]"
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
                <p className="text-sm text-[#475569]">
                  Pilot shift code for <strong className="text-[#0A2540]">{phone}</strong>{' '}
                  <span className="text-xs text-[#64748B]">
                    (Phase 1 pilot code: <code className="font-pro-mono font-semibold text-[#0A2540]">{PILOT_LISTENER_OTP}</code>)
                  </span>
                </p>
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-[#1E293B]" htmlFor="otp">
                    6-digit shift code
                  </label>
                  <input
                    className={`${INPUT} font-pro-mono tracking-widest`}
                    id="otp"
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
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0F5257] px-5 text-sm font-medium text-white hover:bg-[#0B3F43]"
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
                  className="text-xs text-[#64748B] hover:text-[#0A2540]"
                >
                  ← Wrong number? Go back
                </button>
              </form>
            )
          )}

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

          <div className="mt-5 border-t border-[#E2E8F0] pt-4 text-center text-xs text-[#475569]">
            New psychologist, psychiatrist, or intern?{' '}
            <Link href="/professional/register" className="font-semibold text-[#0F5257] hover:underline no-underline">
              Register your practice →
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
