'use client'

import Link from 'next/link'
import {
  COMPANY_LEGAL_INFO,
  POLICY_DOCUMENTS,
  type PolicyBlock,
  type PolicyDocument,
} from '@/lib/policy-content'

interface PolicyCenterProps {
  initialSlug?: string
  mode?: 'hub' | 'document'
  titleOverride?: string
  subtitleOverride?: string
}

const DOC_NAV_LINKS = [
  { label: 'Terms of Service', href: '/terms-of-service', slug: 'terms-of-service' },
  { label: 'Terms & Conditions', href: '/terms', slug: 'terms-and-conditions' },
  { label: 'Privacy Policy', href: '/privacy', slug: 'privacy-policy' },
  {
    label: 'Cancellation & Refund',
    href: '/refund-policy',
    slug: 'cancellation-and-refund-policy',
  },
  {
    label: 'Tele-Therapy Consent',
    href: '/tele-therapy-consent',
    slug: 'informed-tele-therapy-consent',
  },
  {
    label: 'Practitioner Onboarding',
    href: '/policies/practitioner-onboarding-agreement',
    slug: 'practitioner-onboarding-agreement',
  },
  {
    label: 'Contractor Agreement',
    href: '/policies/independent-contractor-agreement',
    slug: 'independent-contractor-agreement',
  },
] as const

function renderBlock(block: PolicyBlock, idx: number) {
  if (block.type === 'subheading') {
    return (
      <h3 key={idx} className="mt-4 mb-1.5 text-[13px] font-semibold text-neutral-900">
        {block.title}
      </h3>
    )
  }

  if (block.type === 'paragraph') {
    return (
      <p key={idx} className="my-2 text-[13px] leading-6 text-neutral-700">
        {block.label && <strong className="font-semibold text-neutral-900">{block.label}: </strong>}
        {block.text}
      </p>
    )
  }

  if (block.type === 'list') {
    return (
      <ul key={idx} className="my-2 list-disc pl-5 space-y-1.5 text-[13px] leading-6 text-neutral-700">
        {block.items.map((item, i) => (
          <li key={i}>
            {item.label && (
              <strong className="font-semibold text-neutral-900">{item.label}: </strong>
            )}
            <span>{item.text}</span>
            {item.subItems && item.subItems.length > 0 && (
              <ul className="mt-1.5 list-[circle] pl-5 space-y-1">
                {item.subItems.map((sub, j) => (
                  <li key={j}>
                    {sub.label && (
                      <strong className="font-semibold text-neutral-900">{sub.label}: </strong>
                    )}
                    <span>{sub.text}</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    )
  }

  if (block.type === 'table') {
    return (
      <div key={idx} className="my-4 space-y-1">
        {/* Stacked mobile cards for small viewports, crisp table on sm+ */}
        <div className="space-y-2.5 sm:hidden">
          {block.table.rows.map((row, rIdx) => (
            <div
              key={rIdx}
              className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5 text-xs space-y-2"
            >
              {row.map((cell, cIdx) => (
                <div key={cIdx} className={cIdx === 0 ? 'border-b border-neutral-200 pb-1.5' : ''}>
                  <span className="block text-[10.5px] font-semibold uppercase tracking-wide text-neutral-500">
                    {block.table.headers[cIdx]}
                  </span>
                  <span
                    className={`mt-0.5 block leading-5 ${
                      cIdx === 0 ? 'font-semibold text-neutral-900' : 'text-neutral-700'
                    }`}
                  >
                    {cell}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="hidden sm:block overflow-x-auto rounded-lg border border-neutral-200">
          <table className="w-full border-collapse text-left text-xs text-neutral-700">
            <thead>
              <tr className="bg-neutral-50 text-neutral-900">
                {block.table.headers.map((h, i) => (
                  <th key={i} className="border-b border-r last:border-r-0 border-neutral-200 px-3 py-2.5 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.table.rows.map((row, rIdx) => (
                <tr key={rIdx} className="border-b last:border-b-0 border-neutral-200">
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className={`border-r last:border-r-0 border-neutral-200 px-3 py-2.5 align-top leading-5 ${
                        cIdx === 0 ? 'font-medium text-neutral-900' : ''
                      }`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  return null
}

function PlainLegalDocument({
  doc,
  titleOverride,
}: {
  doc: PolicyDocument
  titleOverride?: string
}) {
  return (
    <article id={doc.slug} className="py-8 first:pt-2 border-b border-neutral-200 last:border-b-0">
      <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-900">
        {titleOverride || doc.title}
      </h1>
      <p className="mt-1 text-xs text-neutral-500">
        {doc.entity} · {doc.effectiveOrUpdatedLabel}: {doc.effectiveOrUpdatedValue}
      </p>

      <div className="mt-4 space-y-2">
        {doc.intro.map((para, i) => (
          <p key={i} className="text-[13px] leading-6 text-neutral-700">
            {para}
          </p>
        ))}
      </div>

      <div className="mt-5 space-y-5">
        {doc.sections.map((sec) => (
          <section key={sec.id} id={`${doc.slug}-${sec.id}`}>
            <h2 className="text-sm font-semibold text-neutral-900">
              {sec.number ? `${sec.number}. ` : ''}
              {sec.title}
            </h2>
            <div>{sec.blocks.map((b, i) => renderBlock(b, i))}</div>
          </section>
        ))}
      </div>
    </article>
  )
}

export default function PolicyCenter({
  initialSlug = 'terms-and-conditions',
  mode = 'hub',
  titleOverride,
}: PolicyCenterProps) {
  const activeDoc =
    POLICY_DOCUMENTS.find((d) => d.slug === initialSlug) ?? POLICY_DOCUMENTS[0]

  const activeNavKey =
    titleOverride === 'Terms of Service' ? 'terms-of-service' : activeDoc.slug

  return (
    <div className="min-h-dvh bg-white text-neutral-800">
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-8 sm:py-12">
        {/* Minimal Top Navigation */}
        <header className="border-b border-neutral-200 pb-4 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500">
            <Link
              href="/?home=1"
              className="inline-flex min-h-10 items-center rounded-lg pr-2 font-medium text-neutral-700 hover:text-neutral-900 no-underline"
            >
              ← psycBridge
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/login"
                className="inline-flex min-h-10 items-center rounded-lg border border-neutral-200 bg-neutral-50 px-3 font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900 no-underline"
              >
                Sign In
              </Link>
              <Link
                href="/professional/register"
                className="inline-flex min-h-10 items-center rounded-lg border border-neutral-200 px-3 font-medium text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900 no-underline"
              >
                Practitioner Sign Up
              </Link>
            </div>
          </div>

          <nav
            aria-label="Legal documents"
            className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible text-xs"
          >
            <Link
              href="/policies"
              className={`inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-lg border px-3 no-underline transition-colors ${
                mode === 'hub'
                  ? 'border-neutral-900 bg-neutral-900 font-semibold text-white'
                  : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900'
              }`}
            >
              All Policies
            </Link>
            {DOC_NAV_LINKS.map((item) => {
              const isCurrent = mode === 'document' && activeNavKey === item.slug
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-lg border px-3 no-underline transition-colors ${
                    isCurrent
                      ? 'border-neutral-900 bg-neutral-900 font-semibold text-white'
                      : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900'
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </header>

        {/* Main Plain Legal Text */}
        <main>
          {mode === 'hub' ? (
            <div>
              {POLICY_DOCUMENTS.map((doc) => (
                <PlainLegalDocument key={doc.slug} doc={doc} />
              ))}
            </div>
          ) : (
            <PlainLegalDocument doc={activeDoc} titleOverride={titleOverride} />
          )}
        </main>

        {/* Minimal Dry Footer */}
        <footer className="mt-10 border-t border-neutral-200 pt-5 text-[11.5px] leading-5 text-neutral-500 space-y-2">
          <p className="m-0">
            {COMPANY_LEGAL_INFO.companyName} · {COMPANY_LEGAL_INFO.registeredOffice} · Grievance
            Officer: {COMPANY_LEGAL_INFO.grievanceOfficer} ·{' '}
            <a href={`mailto:${COMPANY_LEGAL_INFO.email}`} className="underline text-neutral-600">
              {COMPANY_LEGAL_INFO.email}
            </a>{' '}
            · {COMPANY_LEGAL_INFO.phone}
          </p>
          <p className="m-0">
            In a crisis? Please visit the nearest hospital or call India&apos;s national 24/7 Tele
            MANAS helpline at 14416 or 1-800-891-4416.
          </p>
          <p className="m-0 text-neutral-400">{COMPANY_LEGAL_INFO.copyrightLabel}</p>
        </footer>
      </div>
    </div>
  )
}
