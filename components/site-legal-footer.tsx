import Link from 'next/link'
import { HeartHandshake, LockKeyhole, Mail, MapPin, PhoneCall, ShieldAlert } from 'lucide-react'
import { COMPANY_LEGAL_INFO, LANDING_BOTTOM_CONTENT } from '@/lib/policy-content'

interface SiteLegalFooterProps {
  onInstallClick?: () => void
  showInstallButton?: boolean
}

export default function SiteLegalFooter({
  onInstallClick,
  showInstallButton = false,
}: SiteLegalFooterProps) {
  return (
    <footer className="border-t border-[#E5DFF2] bg-[#F2EEFA]/85 text-[#231B38] print:hidden">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 space-y-6">
        {/* Contact Strip — directly from Webpage Landing page Bottom.docx */}
        <div className="flex flex-col gap-4 rounded-2xl border border-[#DFD6F1] bg-white/90 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 shadow-[0_4px_18px_rgba(88,71,135,0.05)]">
          <div className="flex items-start gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F3EFFB] text-[#584787] ring-1 ring-[#E2D8F5]">
              <HeartHandshake className="size-5" />
            </div>
            <div>
              <p className="font-editorial text-base sm:text-lg font-semibold text-[#231B38]">
                {LANDING_BOTTOM_CONTENT.contactHeading}
              </p>
              <p className="mt-0.5 text-xs sm:text-[13px] text-[#5F5678]">
                {LANDING_BOTTOM_CONTENT.contactCta} — Grievance &amp; Client Support Desk (
                {COMPANY_LEGAL_INFO.companyName})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={`mailto:${LANDING_BOTTOM_CONTENT.contactEmail}`}
              className="inline-flex h-9.5 items-center gap-2 rounded-xl bg-[#584787] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#473772] no-underline"
            >
              <Mail className="size-3.5" />
              <span>{LANDING_BOTTOM_CONTENT.contactEmail}</span>
            </a>
            <a
              href={`tel:${COMPANY_LEGAL_INFO.phoneHref}`}
              className="inline-flex h-9.5 items-center gap-1.5 rounded-xl border border-[#D6CBEB] bg-white px-3.5 text-xs font-semibold text-[#3B2D5C] transition-colors hover:bg-[#F5F1FC] no-underline"
            >
              <PhoneCall className="size-3.5 text-[#584787]" />
              <span>{COMPANY_LEGAL_INFO.phone}</span>
            </a>
          </div>
        </div>

        {/* Crisis Disclaimer Box — directly from Webpage Landing page Bottom.docx */}
        <div
          role="note"
          aria-label="Mental health crisis helpline notice"
          className="rounded-2xl border border-[#F2C9D6] bg-[#FCEBF0]/75 px-4 py-3.5 sm:px-5 sm:py-4"
        >
          <div className="flex items-start gap-2.5 text-xs sm:text-[13px] leading-relaxed text-[#5D233A]">
            <ShieldAlert className="mt-0.5 size-4.5 shrink-0 text-[#B85272]" />
            <p className="m-0">
              <strong className="font-semibold text-[#4A182C]">
                {LANDING_BOTTOM_CONTENT.crisisTitle}
              </strong>{' '}
              If you or someone you know is facing a life-threatening emergency or severe mental
              health distress, please visit the nearest hospital or contact a trusted loved one for
              support. For immediate, 24/7 mental health assistance, call the national{' '}
              <strong className="font-semibold text-[#4A182C]">Tele MANAS</strong> helpline at{' '}
              <a
                href="tel:14416"
                className="font-semibold text-[#7A2847] underline decoration-[#D58CA5] underline-offset-2 hover:text-[#4A182C]"
              >
                14416
              </a>{' '}
              or{' '}
              <a
                href="tel:18008914416"
                className="font-semibold text-[#7A2847] underline decoration-[#D58CA5] underline-offset-2 hover:text-[#4A182C]"
              >
                1-800-891-4416
              </a>
              .
            </p>
          </div>
        </div>

        {/* Registered Entity + Navigation Links Row */}
        <div className="flex flex-col gap-4 border-t border-[#E2DAF0] pt-5 text-xs text-[#5F5678]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 font-medium">
              <span className="font-semibold text-[#231B38]">
                {LANDING_BOTTOM_CONTENT.copyright}
              </span>
              <span aria-hidden="true" className="text-[#C7BBE2]">
                ·
              </span>
              <Link
                href="/privacy"
                className="text-[#4D3C7A] hover:text-[#231B38] hover:underline no-underline"
              >
                Privacy Policy
              </Link>
              <span aria-hidden="true" className="text-[#C7BBE2]">
                ·
              </span>
              <Link
                href="/terms"
                className="text-[#4D3C7A] hover:text-[#231B38] hover:underline no-underline"
              >
                Terms &amp; Conditions
              </Link>
              <span aria-hidden="true" className="text-[#C7BBE2]">
                ·
              </span>
              <Link
                href="/terms-of-service"
                className="text-[#4D3C7A] hover:text-[#231B38] hover:underline no-underline"
              >
                Terms of Service
              </Link>
              <span aria-hidden="true" className="text-[#C7BBE2]">
                ·
              </span>
              <Link
                href="/refund-policy"
                className="text-[#4D3C7A] hover:text-[#231B38] hover:underline no-underline"
              >
                Cancellation &amp; Refund Policy
              </Link>
              <span aria-hidden="true" className="text-[#C7BBE2]">
                ·
              </span>
              <Link
                href="/tele-therapy-consent"
                className="text-[#4D3C7A] hover:text-[#231B38] hover:underline no-underline"
              >
                Tele-Therapy Consent
              </Link>
              <span aria-hidden="true" className="text-[#C7BBE2]">
                ·
              </span>
              <Link
                href="/policies"
                className="text-[#4D3C7A] hover:text-[#231B38] hover:underline no-underline"
              >
                All Policies &amp; Agreements
              </Link>
              <span aria-hidden="true" className="text-[#C7BBE2]">
                ·
              </span>
              <Link
                href="/policies#sitemap"
                className="text-[#4D3C7A] hover:text-[#231B38] hover:underline no-underline"
              >
                Sitemap
              </Link>
            </div>

            <div className="flex items-center gap-3">
              {showInstallButton && onInstallClick && (
                <button
                  type="button"
                  onClick={onInstallClick}
                  className="font-semibold text-[#4D3C7A] hover:underline"
                >
                  Install Web App
                </button>
              )}
              <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[#5F5678]">
                <LockKeyhole className="size-3.5 text-[#584787]" />
                MHCA 2017 &amp; DPDP Act 2023
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B6285]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5 shrink-0 text-[#7A6BA3]" />
              <span>
                {COMPANY_LEGAL_INFO.companyName} · Registered Office:{' '}
                {COMPANY_LEGAL_INFO.registeredOffice}
              </span>
            </span>
            <span>Grievance Officer: {COMPANY_LEGAL_INFO.grievanceOfficer}</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
