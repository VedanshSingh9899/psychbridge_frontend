'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  HeartHandshake,
  Loader2,
  LockKeyhole,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react'
import GoogleSignInButton from '@/components/google-signin-button'
import { seekerApi, type SeekerProfile } from '@/lib/seeker-api'

const SEEKER_FLOW = [
  { step: '01', title: 'Zero-Friction Entry', desc: 'Start an anonymous Talk Now session immediately, or sign in with Phone / Google' },
  { step: '02', title: 'Optional Safety Check', desc: 'Immediate Tele-MANAS (14416) SOS escalation whenever you feel unsafe' },
  { step: '03', title: 'Private Live Support', desc: 'AES-256-GCM encrypted anonymous talk or booked Online, Offline & At Home sessions' },
]

export default function AppHome() {
  const router = useRouter()
  const [checking, setChecking] = useState(true)
  const [redirecting, setRedirecting] = useState(false)
  const [seeker, setSeeker] = useState<SeekerProfile | null>(null)

  useEffect(() => {
    let cancelled = false
    const params = new URLSearchParams(window.location.search)
    const stayOnHome = params.get('portal') === '1'

    async function detectUserSession() {
      try {
        const me = await seekerApi.getMe()
        if (cancelled) return
        setSeeker(me)
        if (!stayOnHome && me) {
          setRedirecting(true)
          router.replace('/seeker')
          return
        }
      } catch {
        // Not signed in as a regular user
      } finally {
        if (!cancelled) setChecking(false)
      }
    }

    void detectUserSession()
    return () => {
      cancelled = true
    }
  }, [router])

  if (checking || redirecting) {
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
            <span>{redirecting ? 'Opening your portal…' : 'Loading psycBridge…'}</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0A2540] flex flex-col">
      {/* Top Navigation — strictly Client / User portal */}
      <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-15 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 text-[#0A2540] no-underline">
            <img src="/psycbridge-logo.png" alt="psycBridge" width={32} height={32} className="size-8 shrink-0 rounded-lg object-cover" />
            <span>
              <strong className="block text-sm font-semibold leading-tight">psycBridge</strong>
              <span className="block text-[11px] text-[#64748B]">Private Mental Health Support</span>
            </span>
          </Link>

          <div className="flex items-center gap-2.5 text-xs">
            {seeker ? (
              <Link
                href="/seeker"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0F5257] px-3.5 font-medium text-white hover:bg-[#0B3F43] no-underline"
              >
                Open Portal ({seeker.displayAlias}) →
              </Link>
            ) : (
              <>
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
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10 space-y-8">
        {seeker && (
          <section className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/80 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#065F46]">
              <CheckCircle2 className="size-4 text-[#059669]" />
              <span>Signed in as {seeker.displayAlias}</span>
            </div>
            <Link
              href="/seeker"
              className="inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-[#059669] px-3 text-xs font-medium text-white hover:bg-[#047857] no-underline"
            >
              <HeartHandshake className="size-3.5" />
              Continue to Client Portal →
            </Link>
          </section>
        )}

        {/* Hero Section */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-10 shadow-[0_1px_3px_rgba(10,37,64,0.06)]">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 font-pro-mono text-[11px] font-semibold uppercase tracking-wider text-[#0F5257]">
              <span className="size-2 rounded-full bg-[#059669]" /> Private, Confidential Support
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-[#0A2540]">
              Private support when you need it. Verified psychologists you can trust.
            </h1>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#475569]">
              Start an anonymous Talk Now conversation with zero sign-up, or sign in with your phone number or Google to
              book Online, Offline, or At Home sessions with verified practitioners.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/seeker"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#0F5257] px-5 text-sm font-medium text-white hover:bg-[#0B3F43] no-underline"
              >
                <MessageCircle className="size-4" /> Start Anonymous Talk Now
              </Link>
              {!seeker && (
                <Link
                  href="/login"
                  className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-5 text-sm font-medium text-[#0A2540] hover:bg-[#F8FAFC] no-underline"
                >
                  Sign In <ArrowRight className="size-4" />
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Client Actions */}
        <section className="grid gap-6 md:grid-cols-2">
          <article className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_2px_rgba(10,37,64,0.04)]">
            <div>
              <span className="inline-flex size-10 items-center justify-center rounded-lg bg-[#F0FDFA] text-[#0F5257]">
                <CalendarCheck2 className="size-5" />
              </span>
              <p className="mt-3 font-pro-mono text-[10px] font-semibold uppercase tracking-wider text-[#059669]">
                Phone · Google · Anonymous
              </p>
              <h2 className="mt-1 text-base font-semibold text-[#0A2540]">Client Portal · Talk &amp; Book</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                Talk Anonymously (free or extended pass) or book Online, Offline, and At Home (Premium) sessions with
                verified psychologists.
              </p>
            </div>
            <div className="mt-5 pt-4 border-t border-[#E2E8F0] space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <Link
                  href="/seeker"
                  className="inline-flex items-center gap-1.5 font-semibold text-[#0F5257] hover:underline no-underline"
                >
                  Open Client Portal <ArrowRight className="size-3.5" />
                </Link>
                {!seeker && (
                  <Link
                    href="/login"
                    className="font-medium text-[#475569] hover:text-[#0A2540] no-underline"
                  >
                    Phone Sign-In →
                  </Link>
                )}
              </div>
              {!seeker && (
                <GoogleSignInButton
                  compact
                  label="Continue with Google"
                  nextPath="/seeker"
                  className="w-full"
                />
              )}
            </div>
          </article>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <p className="font-pro-mono text-[11px] font-medium uppercase tracking-wider text-[#0F5257]">
              How It Works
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
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 text-xs text-[#64748B]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <LockKeyhole className="size-3.5 text-[#059669]" /> MHCA 2017 &amp; DPDP Act 2023 Compliant
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-[#0F5257]" /> Crisis SOS: Tele-MANAS <strong className="font-pro-mono text-[#0A2540]">14416</strong>
            </span>
          </div>
          <span>psycBridge</span>
        </div>
      </footer>
    </div>
  )
}
