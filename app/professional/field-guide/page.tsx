import Link from 'next/link'
import { ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react'
import { proMono, proSans } from '@/lib/pro-fonts'

export const metadata = {
  title: 'psycBridge — Required vs Optional Registration Guide',
  description: 'What is mandatory vs optional when registering as a mental health practitioner on psycBridge.',
}

const STATUTORY_ROWS = [
  {
    role: 'Psychiatrist (MD / DNB / DPM)',
    regulator: 'NMC / State Medical Council',
    mandatory: 'SMC / NMC Registration No. + Council Name + Registration Year + Certificate scan',
    check: 'Indian Medical Register (IMR / NMR) + State Council verification',
  },
  {
    role: 'Clinical / Rehabilitation Psychologist',
    regulator: 'RCI (Rehabilitation Council of India)',
    mandatory: 'RCI CRR Number + Active Valid-Until Year + RCI Certificate scan',
    check: 'Central Rehabilitation Register (rehabcouncil.nic.in)',
  },
  {
    role: 'Counselling / Applied Psychologist & Therapist',
    regulator: 'NCAHP / UGC University Check',
    mandatory: 'Regular/Full-time PG Degree & University check (NCAHP UID is optional during rollout)',
    check: 'UGC university degree audit + NCAHP HPR UID if issued',
  },
  {
    role: 'Student / Supervised Clinical Intern',
    regulator: 'University + Clinical Supervisor',
    mandatory: 'College / University + Expected Grad Year + Clinical Supervisor Name & RCI/NMC ID',
    check: 'Bonafide / marksheet + Supervisor credential verification',
  },
]

const STEP_TABLES = [
  {
    step: 'Step 1 · Personal & Identity',
    required: [
      'Full legal name (must match degree & council registry)',
      'Date of birth (18+ years)',
      'Gender',
      'State / UT & City',
      'Work / primary email (required for verification)',
    ],
    optional: [
      '10-digit Indian mobile number (+91)',
      'Public display alias (used in anonymous 8–10 min Talk Now chats)',
      'LinkedIn or institutional profile URL',
      'GPS proximity coordinates',
    ],
  },
  {
    step: 'Step 2 · Contact Verification',
    required: ['6-digit Email OTP or one-click Email Verification Link'],
    optional: ['6-digit Mobile SMS OTP (when SMS provider is enabled)'],
  },
  {
    step: 'Step 3 · Credentials & Practice Scope',
    required: [
      'Student/Intern status, Professional Category & Highest Qualification',
      'Awarding University, Passing Year, Degree Study Mode (Regular vs Distance), Years of Experience',
      'Conditional License: NMC/SMC (Psychiatrists), RCI CRR (Clinical/Rehab), or Supervisor (Interns)',
      'Languages spoken (1+), Primary clinical focus areas (1–8), Consultation mode',
    ],
    optional: [
      'Session fee (₹0 – ₹20,000; defaults to ₹0 if deciding later)',
      'NCAHP UID / Allied Council ID (for Counselling Psychologists)',
      'Therapeutic approaches (CBT, DBT, ACT, REBT, etc.)',
      'Opt-in for free 8–10 min nightly Talk Now slots',
      'Association membership (IPS / IACP / APA), Malpractice insurance & Short bio',
    ],
  },
  {
    step: 'Step 4 · Practice Setting & KYC Addresses',
    required: [
      'Primary practice setting (Online-only / Private Clinic / Hospital OPD / NGO)',
      'Private residential KYC address (never published to seekers)',
      'Clinic name & address (required only if seeing in-person clients at a separate venue)',
    ],
    optional: [
      'Separate clinic address when consulting online from home',
      'Payout UPI ID / bank note (withdrawals unlock after audit clears)',
    ],
  },
  {
    step: 'Step 5 · Documents & Declarations',
    required: [
      'Government-issued photo ID (masked Aadhaar / PAN / Passport / Voter ID)',
      'Highest qualifying degree certificate (or bonafide/marksheet for interns)',
      'Council certificate (mandatory for NMC Psychiatrists & RCI Clinical Psychologists)',
      'Digital signature image (JPG/PNG under 2 MB)',
      'Good Standing & MHCA 2017 / Telemedicine / DPDP 2023 declarations',
    ],
    optional: [
      'Council/Association scan (for Counselling Psychologists & Interns)',
      'Clinic / OPD establishment proof',
      'Malpractice insurance / supervisor endorsement / work experience certificate',
    ],
  },
]

export default function ProfessionalFieldGuidePage() {
  return (
    <div className={`${proSans.className} min-h-screen bg-[#F9F5FA] text-[#231B38]`}>
      <header className="border-b border-[#E8DFEE] bg-white">
        <div className="mx-auto flex min-h-14 max-w-4xl flex-wrap items-center justify-between gap-2 px-3.5 sm:px-6 py-2">
          <Link href="/professional/register" className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-[#584787] hover:underline no-underline">
            <ArrowLeft className="size-4 shrink-0" /> Back to Registration
          </Link>
          <div className="flex items-center gap-3 text-xs">
            <Link href="/professional/terms" className="inline-flex min-h-10 items-center whitespace-nowrap text-[#52496B] hover:text-[#231B38] no-underline">
              Terms &amp; Compliance
            </Link>
            <Link href="/professional/login" className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg border border-[#D8CBE6] bg-[#FAF6FB] px-3 font-semibold text-[#584787] hover:bg-[#F3ECF8] no-underline">
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10 space-y-6">
        <div className="rounded-xl border border-[#E8DFEE] bg-white p-6 sm:p-8 shadow-[0_1px_3px_rgba(10,37,64,0.06)]">
          <p className={`${proMono.className} text-[11px] font-medium uppercase tracking-wider text-[#584787]`}>
            Practitioner Onboarding Guide
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#231B38]">
            Required vs. Optional Information
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#52496B]">
            psycBridge follows Indian statutory rules (NMC, RCI Act 1992, NCAHP Act 2021) and KYC best practices so clinical practitioners can onboard with minimal friction while keeping seekers safe.
          </p>

          {/* Mobile Stacked Cards for Statutory Matrix */}
          <div className="mt-5 space-y-3 sm:hidden">
            {STATUTORY_ROWS.map((row) => (
              <div key={row.role} className="rounded-xl border border-[#E8DFEE] bg-[#FAF6FB] p-4 text-xs space-y-2">
                <div className="border-b border-[#E8DFEE] pb-2">
                  <strong className="block text-sm font-semibold text-[#231B38]">{row.role}</strong>
                  <span className="mt-0.5 inline-block rounded bg-[#FCEBF0] px-2 py-0.5 text-[11px] font-medium text-[#584787]">
                    {row.regulator}
                  </span>
                </div>
                <div>
                  <span className="block text-[10.5px] font-semibold uppercase tracking-wide text-[#6B6285]">
                    Mandatory License Rule
                  </span>
                  <p className="mt-0.5 leading-relaxed text-[#3B2D5C]">{row.mandatory}</p>
                </div>
                <div>
                  <span className="block text-[10.5px] font-semibold uppercase tracking-wide text-[#6B6285]">
                    Verification Check
                  </span>
                  <p className="mt-0.5 leading-relaxed text-[#52496B]">{row.check}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop / Tablet Statutory Table */}
          <div className="mt-6 hidden sm:block overflow-x-auto rounded-lg border border-[#E8DFEE]">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-[#FAF6FB] text-[#3B2D5C]">
                <tr className="border-b border-[#E8DFEE]">
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Regulator</th>
                  <th className="px-4 py-3 font-semibold">Mandatory License Rule</th>
                  <th className="px-4 py-3 font-semibold">Verification Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8DFEE] text-[#52496B]">
                {STATUTORY_ROWS.map((row) => (
                  <tr key={row.role}>
                    <td className="px-4 py-3 font-medium text-[#231B38]">{row.role}</td>
                    <td className="px-4 py-3">{row.regulator}</td>
                    <td className="px-4 py-3">{row.mandatory}</td>
                    <td className="px-4 py-3">{row.check}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4">
          {STEP_TABLES.map((item) => (
            <section key={item.step} className="rounded-xl border border-[#E8DFEE] bg-white p-6 shadow-[0_1px_2px_rgba(10,37,64,0.04)]">
              <h2 className="text-base font-semibold text-[#231B38]">{item.step}</h2>
              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                <div className="rounded-lg border border-[#E8DFEE] bg-[#FAF6FB] p-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#231B38]">
                    <ShieldCheck className="size-4 text-[#584787]" /> Required
                  </p>
                  <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[#3B2D5C]">
                    {item.required.map((r) => (
                      <li key={r}>• {r}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5]/45 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#065F46]">
                    <CheckCircle2 className="size-4 text-[#059669]" /> Optional
                  </p>
                  <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[#047857]">
                    {item.optional.map((o) => (
                      <li key={o}>• {o}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          ))}
        </div>
      </main>
    </div>
  )
}
