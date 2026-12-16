'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  CheckCircle2,
  Headphones,
  HeartHandshake,
  Loader2,
  LockKeyhole,
  MessageCircle,
  ShieldCheck,
  Stethoscope,
  UserCheck,
} from 'lucide-react'
import { adminApi, type AdminUser } from '@/lib/admin-api'
import { getListenerSession, type ListenerSession } from '@/lib/api'
import {
  professionalRegistrationApi,
  type PractitionerMeResponse,
} from '@/lib/professional-registration-api'
import { seekerApi, type SeekerProfile } from '@/lib/seeker-api'
import GoogleSignInButton from '@/components/google-signin-button'

interface ActiveSessions {
  seeker: SeekerProfile | null
  practitioner: PractitionerMeResponse | null
  admin: AdminUser | null
  listener: ListenerSession | null
}

const PRACTITIONER_FLOW = [
  { step: '01', title: 'Personal & Identity', desc: 'Legal name, DOB, state & work email' },
  { step: '02', title: 'Email Verification', desc: 'Mandatory live 6-digit OTP or one-click link' },
  { step: '03', title: 'Credentials & KYC', desc: 'NMC / RCI / NCAHP license, fee & vault docs' },
  { step: '04', title: 'Admin Audit & Go Live', desc: 'Provisional workspace unlocks full live routing on approval' },
]

const SEEKER_FLOW = [
  { step: '01', title: 'Zero-Friction Entry', desc: 'No login, phone, or real name — alias assigned automatically' },
  { step: '02', title: 'Optional Safety Check', desc: 'Immediate Tele-MANAS (14416) SOS escalation if unsafe' },
  { step: '03', title: 'Private Live Chat', desc: 'AES-256-GCM encrypted 8–10 min talk, auto-purged in 48h' },
]

export default function AppHome() {
  const router = useRouter()
  const [checking, setChecking] = useState(true)
  const [redirectingTo, setRedirectingTo] = useState<string | null>(null)
  const [sessions, setSessions] = useState<ActiveSessions>({
    seeker: null,
    practitioner: null,
    admin: null,
    listener: null,
  })

  useEffect(() => {
    let cancelled = false
    const params = new URLSearchParams(window.location.search)
    const stayOnPortal = params.get('portal') === '1'

    async function detectSessions() {
      const listener = getListenerSession()
      const [seekerRes, proRes, adminRes] = await Promise.allSettled([
        seekerApi.getMe(),
        professionalRegistrationApi.getMe(),
        adminApi.me(),
      ])

      if (cancelled) return

      const seeker = seekerRes.status === 'fulfilled' ? seekerRes.value : null
      const practitioner = proRes.status === 'fulfilled' ? proRes.value : null
      const admin = adminRes.status === 'fulfilled' ? adminRes.value : null

      setSessions({ seeker, practitioner, admin, listener })

      const activeTargets: Array<{ label: string; href: string }> = []
      if (seeker) {
        activeTargets.push({ label: 'Seeker Portal', href: '/seeker' })
      }
      if (practitioner) {
        activeTargets.push({
          label: 'Clinician Workspace',
          href: practitioner.verificationStage === 'draft' ? '/professional/register' : '/professional/dashboard',
        })
      }
      if (admin) {
        activeTargets.push({ label: 'Admin Console', href: '/admin/dashboard' })
      }
      if (listener) {
        activeTargets.push({ label: 'Listener Desk', href: '/listener/dashboard' })
      }

      // Auto-route directly to the user's workspace when exactly one session is active
      // and the user did not explicitly ask to browse the portal hub (`?portal=1`).
      if (!stayOnPortal && activeTargets.length === 1) {
        setRedirectingTo(activeTargets[0].label)
        router.replace(activeTargets[0].href)
        return
      }

      setChecking(false)
    }

    void detectSessions()
    return () => {
      cancelled = true
    }
  }, [router])

  if (checking || redirectingTo) {
    return (
      <div className="min-h-screen bg-[#F6F8FA] text-[#0A2540] grid place-items-center px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <img
            src="/psycbridge-logo.png"
            alt="psycBridge"
            width={40}
            height={40}
            className="size-10 rounded-xl object-cover shadow-xs"
          />
          <div className="flex items-center gap-2 text-sm font-medium text-[#334155]">
            <Loader2 className="size-4 animate-spin text-[#0F5257]" />
            <span>{redirectingTo ? `Opening your ${redirectingTo}…` : 'Checking your workspace session…'}</span>
          </div>
        </div>
      </div>
    )
  }

  const hasAnySession = Boolean(sessions.seeker || sessions.practitioner || sessions.admin || sessions.listener)

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0A2540] flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-15 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/?portal=1" className="flex items-center gap-2.5 text-[#0A2540] no-underline">
            <img src="/psycbridge-logo.png" alt="psycBridge" width={32} height={32} className="size-8 shrink-0 rounded-lg object-cover" />
            <span>
              <strong className="block text-sm font-semibold leading-tight">psycBridge</strong>
              <span className="block text-[11px] text-[#64748B]">Clinical Support &amp; Practitioner Network</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-5 text-xs font-medium text-[#475569]">
            <Link href="/seeker" className="hover:text-[#0A2540] no-underline">
              Talk Now (Anonymous)
            </Link>
            <Link href="/professional/register" className="hover:text-[#0A2540] no-underline">
              For Practitioners
            </Link>
            <Link href="/login?role=listener" className="hover:text-[#0A2540] no-underline">
              Listener Desk
            </Link>
            <Link href="/admin" className="hover:text-[#0A2540] no-underline">
              Admin Console
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 text-xs">
            <Link
              href="/login"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 font-medium text-[#0A2540] hover:bg-[#F8FAFC] no-underline"
            >
              Sign in
            </Link>
            <Link
              href="/seeker"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0F5257] px-3.5 font-medium text-white hover:bg-[#0B3F43] no-underline"
            >
              Talk Now
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 space-y-8">
        {/* Active Sessions Switcher (shown if user has multiple sessions or visited /?portal=1) */}
        {hasAnySession && (
          <section className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/80 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#065F46]">
                <CheckCircle2 className="size-4 text-[#059669]" />
                <span>Active workspace session(s) detected — resume where you left off:</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {sessions.seeker && (
                  <Link
                    href="/seeker"
                    className="inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-[#059669] px-3 text-xs font-medium text-white hover:bg-[#047857] no-underline"
                  >
                    <HeartHandshake className="size-3.5" />
                    User ({sessions.seeker.displayAlias}) →
                  </Link>
                )}
                {sessions.practitioner && (
                  <Link
                    href={sessions.practitioner.verificationStage === 'draft' ? '/professional/register' : '/professional/dashboard'}
                    className="inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-[#0F5257] px-3 text-xs font-medium text-white hover:bg-[#0B3F43] no-underline"
                  >
                    <Stethoscope className="size-3.5" />
                    {sessions.practitioner.profile.fullLegalName} ({sessions.practitioner.verificationStage}) →
                  </Link>
                )}
                {sessions.admin && (
                  <Link
                    href="/admin/dashboard"
                    className="inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-[#0A2540] px-3 text-xs font-medium text-white hover:bg-[#1E293B] no-underline"
                  >
                    <ShieldCheck className="size-3.5" />
                    Admin ({sessions.admin.email}) →
                  </Link>
                )}
                {sessions.listener && (
                  <Link
                    href="/listener/dashboard"
                    className="inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-[#0F5257] bg-white px-3 text-xs font-medium text-[#0F5257] hover:bg-[#F0FDFA] no-underline"
                  >
                    <Headphones className="size-3.5" />
                    Listener ({sessions.listener.displayName}) →
                  </Link>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Hero Section */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-10 shadow-[0_1px_3px_rgba(10,37,64,0.06)]">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 font-pro-mono text-[11px] font-semibold uppercase tracking-wider text-[#0F5257]">
              <span className="size-2 rounded-full bg-[#059669]" /> India Mental Health Care &amp; Support Network
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-[#0A2540]">
              Private support when you need it. Verified clinicians you can trust.
            </h1>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#475569]">
              Choose your role to start immediately — seekers can begin an anonymous Talk Now conversation with zero
              sign-up, while practitioners, supervised listeners, and clinical admins sign directly into their dedicated
              workspaces.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/seeker"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#0F5257] px-5 text-sm font-medium text-white hover:bg-[#0B3F43] no-underline"
              >
                <MessageCircle className="size-4" /> Start Anonymous Talk Now
              </Link>
              <Link
                href="/login"
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-5 text-sm font-medium text-[#0A2540] hover:bg-[#F8FAFC] no-underline"
              >
                Sign In to Workspace <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/professional/register"
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#99F6E4] bg-[#F0FDFA] px-5 text-sm font-medium text-[#0F5257] hover:bg-[#CCFBF1] no-underline"
              >
                Register as Practitioner
              </Link>
            </div>
          </div>
        </section>

        {/* Role Entry Cards */}
        <section aria-label="Role portals">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0A2540]">Choose your portal</h2>
            <span className="text-xs text-[#64748B]">Signed-in users are automatically routed to their workspace</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Seeker */}
            <article className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(10,37,64,0.04)]">
              <div>
                <span className="inline-flex size-10 items-center justify-center rounded-lg bg-[#F0FDFA] text-[#0F5257]">
                  <HeartHandshake className="size-5" />
                </span>
                <p className="mt-3 font-pro-mono text-[10px] font-semibold uppercase tracking-wider text-[#059669]">
                  Phone · Google · Anonymous
                </p>
                <h3 className="mt-1 text-base font-semibold text-[#0A2540]">Client · Talk &amp; Book</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                  Talk Anonymously (free or extended pass) or book Online, Offline &amp; At Home (Premium) Psychologist sessions.
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-[#E2E8F0] space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <Link
                    href="/seeker"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#0F5257] hover:underline no-underline"
                  >
                    Open Client Portal <ArrowRight className="size-3.5" />
                  </Link>
                  {!sessions.seeker && (
                    <Link
                      href="/login?role=user"
                      className="font-medium text-[#475569] hover:text-[#0A2540] no-underline"
                    >
                      Phone Sign-In →
                    </Link>
                  )}
                </div>
                {!sessions.seeker && (
                  <GoogleSignInButton
                    compact
                    label="Continue with Google"
                    nextPath="/seeker"
                    className="w-full"
                  />
                )}
              </div>
            </article>

            {/* Practitioner */}
            <article className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(10,37,64,0.04)]">
              <div>
                <span className="inline-flex size-10 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8]">
                  <Stethoscope className="size-5" />
                </span>
                <p className="mt-3 font-pro-mono text-[10px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                  NMC · RCI · NCAHP · Interns
                </p>
                <h3 className="mt-1 text-base font-semibold text-[#0A2540]">Practitioner Portal</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                  Register credentials &amp; KYC documents, track Clinical Quality Board verification, and manage your practice.
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2 text-xs">
                <Link
                  href="/professional/login"
                  className="inline-flex items-center gap-1 font-semibold text-[#0F5257] hover:underline no-underline"
                >
                  Sign in <ArrowRight className="size-3.5" />
                </Link>
                <Link
                  href="/professional/register"
                  className="font-medium text-[#475569] hover:text-[#0A2540] no-underline"
                >
                  Register →
                </Link>
              </div>
            </article>

            {/* Supervised Listener */}
            <article className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(10,37,64,0.04)]">
              <div>
                <span className="inline-flex size-10 items-center justify-center rounded-lg bg-[#FFFBEB] text-[#B45309]">
                  <Headphones className="size-5" />
                </span>
                <p className="mt-3 font-pro-mono text-[10px] font-semibold uppercase tracking-wider text-[#B45309]">
                  Shift Sign-In Required
                </p>
                <h3 className="mt-1 text-base font-semibold text-[#0A2540]">Listener Desk</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                  Manage live availability, accept priority-sorted Talk Now cases, and support seekers under supervision.
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-[#E2E8F0]">
                <Link
                  href={sessions.listener ? '/listener/dashboard' : '/login?role=listener'}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5257] hover:underline no-underline"
                >
                  {sessions.listener ? 'Open Listener Desk' : 'Sign in as Listener'} <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </article>

            {/* Admin / Clinical Quality Board */}
            <article className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(10,37,64,0.04)]">
              <div>
                <span className="inline-flex size-10 items-center justify-center rounded-lg bg-[#F5F3FF] text-[#6D28D9]">
                  <UserCheck className="size-5" />
                </span>
                <p className="mt-3 font-pro-mono text-[10px] font-semibold uppercase tracking-wider text-[#6D28D9]">
                  Reviewer / Super Admin
                </p>
                <h3 className="mt-1 text-base font-semibold text-[#0A2540]">Admin Verification</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                  Inspect submitted practitioner KYC documents, approve or request changes, monitor queue health, and audit logs.
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-[#E2E8F0]">
                <Link
                  href={sessions.admin ? '/admin/dashboard' : '/admin'}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5257] hover:underline no-underline"
                >
                  {sessions.admin ? 'Open Admin Console' : 'Admin Sign-In'} <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </article>
          </div>
        </section>

        {/* Visual Platform Workflows */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <p className="font-pro-mono text-[11px] font-medium uppercase tracking-wider text-[#0F5257]">
              Practitioner Onboarding Workflow
            </p>
            <h2 className="mt-1 text-base font-semibold text-[#0A2540]">From registration to verified workspace</h2>
            <ol className="mt-4 space-y-3">
              {PRACTITIONER_FLOW.map((item) => (
                <li key={item.step} className="flex items-start gap-3 text-xs">
                  <span className="font-pro-mono grid size-6 shrink-0 place-items-center rounded-md bg-[#F0FDFA] border border-[#99F6E4] font-semibold text-[#0F5257]">
                    {item.step}
                  </span>
                  <div>
                    <strong className="block text-[#0A2540]">{item.title}</strong>
                    <span className="text-[#64748B]">{item.desc}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <p className="font-pro-mono text-[11px] font-medium uppercase tracking-wider text-[#0F5257]">
              Seeker Talk Now Workflow
            </p>
            <h2 className="mt-1 text-base font-semibold text-[#0A2540]">Anonymous, encrypted, zero-PII support</h2>
            <ol className="mt-4 space-y-3">
              {SEEKER_FLOW.map((item) => (
                <li key={item.step} className="flex items-start gap-3 text-xs">
                  <span className="font-pro-mono grid size-6 shrink-0 place-items-center rounded-md bg-[#F8FAFC] border border-[#CBD5E1] font-semibold text-[#0A2540]">
                    {item.step}
                  </span>
                  <div>
                    <strong className="block text-[#0A2540]">{item.title}</strong>
                    <span className="text-[#64748B]">{item.desc}</span>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#475569]">
              In immediate crisis? Call <strong className="font-pro-mono text-[#0A2540]">14416</strong> (Tele-MANAS 24×7 National Helpline) anytime.
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white py-4">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 text-xs text-[#64748B]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <LockKeyhole className="size-3.5 text-[#059669]" /> MHCA 2017 &amp; DPDP Act 2023 Compliant
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-[#0F5257]" /> Crisis SOS: Tele-MANAS <strong className="font-pro-mono text-[#0A2540]">14416</strong>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/professional/field-guide" className="text-[#64748B] hover:text-[#0A2540] no-underline">
              Registration Guide
            </Link>
            <Link href="/professional/terms" className="text-[#64748B] hover:text-[#0A2540] no-underline">
              Terms &amp; Compliance
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
