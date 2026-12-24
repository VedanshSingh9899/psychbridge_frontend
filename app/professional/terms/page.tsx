import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { proMono, proSans } from '@/lib/pro-fonts'

export const metadata = {
  title: 'psycBridge — Practitioner Terms, Privacy & Clinical Compliance',
  description: 'Practitioner terms, MHCA 2017, Telemedicine Practice Guidelines, and DPDP Act 2023 compliance.',
}

export default function ProfessionalTermsPage() {
  return (
    <div className={`${proSans.className} min-h-screen bg-[#F9F5FA] text-[#231B38]`}>
      <header className="border-b border-[#E8DFEE] bg-white">
        <div className="mx-auto flex min-h-14 max-w-3xl flex-wrap items-center justify-between gap-2 px-3.5 sm:px-6 py-2">
          <Link href="/professional/register" className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-[#584787] hover:underline no-underline">
            <ArrowLeft className="size-4 shrink-0" /> Back to Registration
          </Link>
          <div className="flex items-center gap-3 text-xs">
            <Link href="/professional/field-guide" className="inline-flex min-h-10 items-center whitespace-nowrap text-[#52496B] hover:text-[#231B38] no-underline">
              Required vs Optional
            </Link>
            <Link href="/professional/login" className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg border border-[#D8CBE6] bg-[#FAF6FB] px-3 font-semibold text-[#584787] hover:bg-[#F3ECF8] no-underline">
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <article className="rounded-xl border border-[#E8DFEE] bg-white p-6 sm:p-8 shadow-[0_1px_3px_rgba(10,37,64,0.06)] space-y-6">
          <div className="border-b border-[#E8DFEE] pb-4">
            <p className={`${proMono.className} text-[11px] font-medium uppercase tracking-wider text-[#584787]`}>
              Legal &amp; Clinical Governance
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#231B38]">
              Practitioner Terms, Privacy &amp; Compliance
            </h1>
            <p className="mt-1 text-xs text-[#6B6285]">Applicable to all practitioners onboarding onto psycBridge (India)</p>
          </div>

          <section className="space-y-2 text-sm leading-relaxed text-[#3B2D5C]">
            <h2 className="text-base font-semibold text-[#231B38]">1. Credential Truthfulness &amp; Primary Source Verification</h2>
            <p>
              Practitioners must submit accurate legal names, university qualifications, and active statutory registration numbers (NMC / State Medical Council for Psychiatrists; RCI CRR for Clinical and Rehabilitation Psychologists). Submitting forged documents or practicing under an expired or suspended license results in immediate account termination.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#3B2D5C]">
            <h2 className="text-base font-semibold text-[#231B38]">2. Provisional Workspace vs. Verified Status</h2>
            <p>
              Upon submission, applicants receive a Provisional Workspace ID (<code className={proMono.className}>#PB-PROV-XXXX</code>) to configure schedules, bio, and test tele-health tools. Live seeker routing, public directory listing, Circle handoffs, and payouts remain locked until document verification and the 15-minute clinical onboarding call are completed (typically 24–48 business hours).
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#3B2D5C]">
            <h2 className="text-base font-semibold text-[#231B38]">3. Mental Healthcare Act (MHCA), 2017 &amp; Telemedicine Rules</h2>
            <p>
              Only NMC/SMC-registered Psychiatrists may prescribe psychiatric medications, strictly adhering to India&apos;s Telemedicine Practice Guidelines (including prohibitions on Schedule X / NDPS restricted drugs via tele-consultation). Psychologists, counsellors, and interns must uphold client confidentiality, informed consent, and acute self-harm escalation protocols.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#3B2D5C]">
            <h2 className="text-base font-semibold text-[#231B38]">4. DPDP Act, 2023 &amp; KYC Document Privacy</h2>
            <p>
              Identity documents, residential KYC addresses, and license certificates are used solely for regulatory verification and are never displayed to seekers. Public profiles display only your verified qualification title, languages, focus areas, clinic city (if applicable), and session fee.
            </p>
          </section>
        </article>
      </main>
    </div>
  )
}
