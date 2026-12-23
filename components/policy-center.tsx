'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Compass,
  FileCheck2,
  FileText,
  Layers,
  LockKeyhole,
  Mail,
  MapPin,
  PhoneCall,
  Printer,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react'
import {
  COMPANY_LEGAL_INFO,
  POLICY_DOCUMENTS,
  type PolicyAudience,
  type PolicyBlock,
  type PolicyDocument,
  type PolicySection,
} from '@/lib/policy-content'
import SiteLegalFooter from '@/components/site-legal-footer'

interface PolicyCenterProps {
  /** Initial active document slug */
  initialSlug?: string
  /**
   * 'hub' renders the full Policy & Legal Center switcher with search & read-all mode;
   * 'document' renders a dedicated standalone legal page (e.g. /terms, /terms-of-service, /privacy)
   * while still offering quick links to sibling policies.
   */
  mode?: 'hub' | 'document'
  /** Optional custom heading override (e.g. "Terms of Service" on /terms-of-service) */
  titleOverride?: string
  /** Optional custom subtitle override */
  subtitleOverride?: string
}

function sectionMatchesQuery(section: PolicySection, q: string): boolean {
  if (section.title.toLowerCase().includes(q)) return true
  for (const block of section.blocks) {
    if (block.type === 'paragraph') {
      if (
        block.text.toLowerCase().includes(q) ||
        (block.label && block.label.toLowerCase().includes(q))
      ) {
        return true
      }
    } else if (block.type === 'subheading') {
      if (block.title.toLowerCase().includes(q)) return true
    } else if (block.type === 'list') {
      for (const item of block.items) {
        if (
          item.text.toLowerCase().includes(q) ||
          (item.label && item.label.toLowerCase().includes(q))
        ) {
          return true
        }
        if (item.subItems) {
          for (const sub of item.subItems) {
            if (
              sub.text.toLowerCase().includes(q) ||
              (sub.label && sub.label.toLowerCase().includes(q))
            ) {
              return true
            }
          }
        }
      }
    } else if (block.type === 'table') {
      if (block.table.headers.some((h) => h.toLowerCase().includes(q))) return true
      if (block.table.rows.some((r) => r.some((c) => c.toLowerCase().includes(q)))) return true
    }
  }
  return false
}

function renderPolicyBlock(block: PolicyBlock, idx: number) {
  if (block.type === 'subheading') {
    return (
      <h4
        key={idx}
        className="mt-5 mb-2 text-[14.5px] sm:text-[15px] font-semibold tracking-tight text-[#2E2050]"
      >
        {block.title}
      </h4>
    )
  }

  if (block.type === 'paragraph') {
    if (block.emphasis === 'alert') {
      return (
        <div
          key={idx}
          className="my-3 flex items-start gap-2.5 rounded-xl border border-[#F2C9D6] bg-[#FCEBF0]/75 px-4 py-3 text-xs sm:text-[13.5px] font-medium text-[#5D233A]"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#B85272]" />
          <p className="m-0 leading-relaxed">
            {block.label && <strong className="font-semibold">{block.label}: </strong>}
            {block.text}
          </p>
        </div>
      )
    }

    if (block.emphasis === 'note') {
      return (
        <div
          key={idx}
          className="my-3 rounded-xl border border-[#DFD6F1] bg-[#F7F4FC] px-4 py-3 text-xs sm:text-[13px] leading-relaxed text-[#3D315B]"
        >
          {block.label && (
            <strong className="font-semibold text-[#231B38]">{block.label}: </strong>
          )}
          <span>{block.text}</span>
        </div>
      )
    }

    return (
      <p
        key={idx}
        className="my-2.5 text-[13.5px] sm:text-[14.5px] leading-relaxed text-[#3F3659]"
      >
        {block.label && <strong className="font-semibold text-[#231B38]">{block.label}: </strong>}
        {block.text}
      </p>
    )
  }

  if (block.type === 'list') {
    return (
      <ul key={idx} className="my-3 space-y-2.5 pl-0 list-none">
        {block.items.map((item, itemIdx) => (
          <li
            key={itemIdx}
            className="text-[13.5px] sm:text-[14.5px] leading-relaxed text-[#3F3659]"
          >
            <div className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-2 size-1.5 shrink-0 rounded-full bg-[#584787]"
              />
              <div className="min-w-0 flex-1">
                {item.label && (
                  <strong className="font-semibold text-[#231B38]">{item.label}: </strong>
                )}
                <span>{item.text}</span>

                {item.subItems && item.subItems.length > 0 && (
                  <ul className="mt-2 space-y-2 rounded-xl border border-[#ECE6F6] bg-[#FAF8FD] p-3 sm:p-3.5 list-none">
                    {item.subItems.map((sub, subIdx) => (
                      <li
                        key={subIdx}
                        className="flex items-start gap-2 text-[13px] sm:text-[13.5px] leading-relaxed text-[#483E63]"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2 size-1.5 shrink-0 rounded-full border border-[#584787] bg-white"
                        />
                        <div>
                          {sub.label && (
                            <strong className="font-semibold text-[#231B38]">
                              {sub.label}:{' '}
                            </strong>
                          )}
                          <span>{sub.text}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    )
  }

  if (block.type === 'table') {
    return (
      <div
        key={idx}
        className="my-4 overflow-x-auto rounded-xl border border-[#DFD6F1] bg-white shadow-2xs"
      >
        <table className="w-full min-w-[520px] border-collapse text-left text-xs sm:text-[13px]">
          <thead>
            <tr className="border-b border-[#DFD6F1] bg-[#F4EFFC] text-[#2E2050]">
              {block.table.headers.map((header, hIdx) => (
                <th key={hIdx} className="px-3.5 py-3 font-semibold">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEAF8]">
            {block.table.rows.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-[#FAF8FD] transition-colors">
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={`px-3.5 py-3 align-top leading-relaxed ${
                      cIdx === 0 ? 'font-semibold text-[#231B38]' : 'text-[#483E63]'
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
    )
  }

  return null
}

function getDocIcon(slug: string) {
  switch (slug) {
    case 'terms-and-conditions':
      return Scale
    case 'privacy-policy':
      return LockKeyhole
    case 'cancellation-and-refund-policy':
      return FileCheck2
    case 'informed-tele-therapy-consent':
      return ShieldCheck
    case 'practitioner-onboarding-agreement':
      return Sparkles
    case 'independent-contractor-agreement':
      return UserCheck
    default:
      return FileText
  }
}

function DocumentArticle({
  doc,
  titleOverride,
  subtitleOverride,
  filteredSections,
  showStandaloneLink = false,
}: {
  doc: PolicyDocument
  titleOverride?: string
  subtitleOverride?: string
  filteredSections?: PolicySection[]
  showStandaloneLink?: boolean
}) {
  const sectionsToRender = filteredSections ?? doc.sections
  const Icon = getDocIcon(doc.slug)

  return (
    <article
      id={`doc-${doc.slug}`}
      className="scroll-mt-24 rounded-2xl sm:rounded-3xl border border-[#E3DCF2] bg-white/98 p-5 sm:p-8 lg:p-10 shadow-[0_8px_30px_rgba(35,27,56,0.05)]"
    >
      {/* Document Header */}
      <div className="border-b border-[#ECE6F7] pb-5 sm:pb-6">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD4F5] bg-[#F4EFFC] px-3 py-1 font-pro-mono text-[11px] font-semibold text-[#4D3C7A]">
            <Icon className="size-3.5 text-[#584787]" />
            {doc.categoryLabel}
          </span>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6285]">
            <span className="rounded-lg bg-[#F7F4FC] px-2.5 py-1 font-medium text-[#4D3C7A]">
              {doc.effectiveOrUpdatedLabel}:{' '}
              <strong className="font-semibold text-[#231B38]">
                {doc.effectiveOrUpdatedValue}
              </strong>
            </span>
            {showStandaloneLink && (
              <Link
                href={doc.canonicalHref}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DDD4F0] bg-white px-2.5 py-1 font-semibold text-[#584787] hover:bg-[#F3EFFB] no-underline print:hidden"
              >
                <span>Standalone Page</span>
                <ArrowUpRight className="size-3.5" />
              </Link>
            )}
          </div>
        </div>

        <h2 className="font-editorial mt-3.5 text-2xl sm:text-3xl lg:text-[34px] font-semibold tracking-tight text-[#231B38] leading-tight">
          {titleOverride || doc.title}
        </h2>
        <p className="mt-1.5 text-xs sm:text-sm text-[#6B6285]">
          {subtitleOverride || doc.subtitle} · <span className="font-medium">{doc.entity}</span>
        </p>

        {/* Lead / Preamble Paragraphs */}
        {doc.intro.length > 0 && (
          <div className="mt-4 space-y-2.5 rounded-2xl border border-[#EDE7F8] bg-[#FAF8FE] p-4 sm:p-5">
            {doc.intro.map((para, i) => (
              <p
                key={i}
                className="m-0 text-[13.5px] sm:text-[14.5px] leading-relaxed text-[#3B3254]"
              >
                {para}
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Sections */}
      <div className="divide-y divide-[#F0EBF9]">
        {sectionsToRender.map((sec) => (
          <section
            key={sec.id}
            id={`${doc.slug}-${sec.id}`}
            className="scroll-mt-24 py-5 sm:py-6 first:pt-6 last:pb-2"
          >
            <h3 className="font-editorial flex items-baseline gap-2.5 text-lg sm:text-[21px] font-semibold text-[#231B38]">
              {sec.number && (
                <span className="inline-flex size-6 sm:size-7 shrink-0 items-center justify-center rounded-lg bg-[#F3EFFB] font-pro-mono text-xs font-semibold text-[#584787] ring-1 ring-[#E2D8F5]">
                  {sec.number}
                </span>
              )}
              <span>{sec.title}</span>
            </h3>
            <div className="mt-2.5">{sec.blocks.map((b, i) => renderPolicyBlock(b, i))}</div>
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
  subtitleOverride,
}: PolicyCenterProps) {
  const initialDoc =
    POLICY_DOCUMENTS.find((d) => d.slug === initialSlug) ?? POLICY_DOCUMENTS[0]

  const [activeSlug, setActiveSlug] = useState<string>(initialDoc.slug)
  const [audienceFilter, setAudienceFilter] = useState<'all' | PolicyAudience>('all')
  const [readAllMode, setReadAllMode] = useState<boolean>(false)
  const [searchQuery, setSearchQuery] = useState<string>('')

  const activeDoc = useMemo(
    () => POLICY_DOCUMENTS.find((d) => d.slug === activeSlug) ?? initialDoc,
    [activeSlug, initialDoc],
  )

  const visibleDocs = useMemo(() => {
    return POLICY_DOCUMENTS.filter((doc) =>
      audienceFilter === 'all' ? true : doc.audience === audienceFilter,
    )
  }, [audienceFilter])

  const trimmedQuery = searchQuery.trim().toLowerCase()

  const searchMatches = useMemo(() => {
    if (!trimmedQuery) return null
    return POLICY_DOCUMENTS.map((doc) => {
      const introMatch =
        doc.title.toLowerCase().includes(trimmedQuery) ||
        doc.intro.some((p) => p.toLowerCase().includes(trimmedQuery))
      const matchedSections = doc.sections.filter((s) => sectionMatchesQuery(s, trimmedQuery))
      if (!introMatch && matchedSections.length === 0) return null
      return {
        doc,
        sections: matchedSections.length > 0 ? matchedSections : doc.sections,
      }
    }).filter((x): x is { doc: PolicyDocument; sections: PolicySection[] } => x !== null)
  }, [trimmedQuery])

  function handleSelectDoc(slug: string) {
    setActiveSlug(slug)
    setReadAllMode(false)
    setSearchQuery('')
  }

  return (
    <div className="min-h-dvh lavender-paper-bg text-[#231B38] flex flex-col">
      {/* Top 24x7 Crisis Helpline Bar */}
      <div className="border-b border-[#DFD6F1] bg-[#EDE7F8] px-3 py-2 text-center text-[11px] sm:text-xs font-medium text-[#362857] print:hidden">
        <a
          href="tel:14416"
          className="inline-flex items-center justify-center gap-1.5 text-[#362857] hover:text-[#231B38] no-underline"
        >
          <PhoneCall className="size-3.5 shrink-0 text-[#584787]" />
          <span>
            In immediate crisis? Call{' '}
            <strong className="font-semibold underline decoration-[#9B8AC4] underline-offset-2">
              Tele-MANAS 24×7 (14416 / 1-800-891-4416)
            </strong>{' '}
            anytime
          </span>
        </a>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#E6E0F3]/90 bg-[#F8F6FC]/92 backdrop-blur-md print:static print:bg-white">
        <div className="mx-auto flex h-15 sm:h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/?portal=1"
              className="flex items-center gap-2.5 text-[#231B38] no-underline min-w-0"
            >
              <img
                src="/psycbridge-logo.png"
                alt="psycBridge"
                width={34}
                height={34}
                className="size-8.5 shrink-0 rounded-xl object-cover shadow-2xs ring-1 ring-[#DDD4F0]"
              />
              <span className="min-w-0">
                <strong className="block text-[15px] font-semibold tracking-tight leading-tight text-[#231B38]">
                  psycBridge
                </strong>
                <span className="block truncate text-[10.5px] text-[#6B6285]">
                  Legal, Terms &amp; Policy Center
                </span>
              </span>
            </Link>
          </div>

          {/* Quick Legal Navigation */}
          <nav
            aria-label="Legal navigation"
            className="hidden lg:flex items-center gap-5 text-xs font-medium text-[#52496B] print:hidden"
          >
            <Link
              href="/policies"
              className={`hover:text-[#584787] no-underline ${
                mode === 'hub' ? 'font-semibold text-[#584787]' : ''
              }`}
            >
              Policy Center
            </Link>
            <Link
              href="/terms-of-service"
              className={`hover:text-[#584787] no-underline ${
                titleOverride === 'Terms of Service' ? 'font-semibold text-[#584787]' : ''
              }`}
            >
              Terms of Service
            </Link>
            <Link
              href="/terms"
              className={`hover:text-[#584787] no-underline ${
                mode === 'document' &&
                activeDoc.slug === 'terms-and-conditions' &&
                titleOverride !== 'Terms of Service'
                  ? 'font-semibold text-[#584787]'
                  : ''
              }`}
            >
              Terms &amp; Conditions
            </Link>
            <Link
              href="/privacy"
              className={`hover:text-[#584787] no-underline ${
                mode === 'document' && activeDoc.slug === 'privacy-policy'
                  ? 'font-semibold text-[#584787]'
                  : ''
              }`}
            >
              Privacy Policy
            </Link>
            <Link
              href="/refund-policy"
              className={`hover:text-[#584787] no-underline ${
                mode === 'document' && activeDoc.slug === 'cancellation-and-refund-policy'
                  ? 'font-semibold text-[#584787]'
                  : ''
              }`}
            >
              Refund Policy
            </Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#DDD4F0] bg-white px-3 text-xs font-medium text-[#4D3C7A] transition-colors hover:bg-[#F3EFFB]"
            >
              <Printer className="size-3.5" />
              <span>Print / PDF</span>
            </button>
            <Link
              href="/?portal=1"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#584787] px-3.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#473772] no-underline"
            >
              <ArrowLeft className="size-3.5" />
              <span>Home</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        {/* Hero Banner */}
        <section className="rounded-2xl sm:rounded-3xl border border-[#E2DAF1] bg-gradient-to-br from-white via-[#FAF8FE] to-[#F3ECF9] p-5 sm:p-8 shadow-[0_8px_28px_rgba(88,71,135,0.06)]">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#DFD4F5] bg-white/90 px-3 py-1 font-pro-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#584787]">
                <ShieldCheck className="size-3.5 text-[#059669]" />
                <span>{COMPANY_LEGAL_INFO.companyName} · Official Legal &amp; Policy Repository</span>
              </div>

              <h1 className="font-editorial mt-3 text-2xl sm:text-4xl font-semibold tracking-tight text-[#231B38]">
                {mode === 'document'
                  ? titleOverride || activeDoc.title
                  : 'Terms of Service, Policies & Clinical Agreements'}
              </h1>

              <p className="mt-2 text-xs sm:text-[14.5px] leading-relaxed text-[#52496B]">
                {mode === 'document'
                  ? subtitleOverride || activeDoc.summary
                  : 'Transparent clinical ethics, DPDP Act 2023 data localization, zero-recording guarantees, upfront consultation protections, and verified practitioner agreements for psycbridge.com.'}
              </p>

              {/* Key Trust Badges */}
              <div className="mt-4 flex flex-wrap items-center gap-2 text-[11.5px] font-medium text-[#473A6B]">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5DFF2] bg-white/90 px-2.5 py-1">
                  <CheckCircle2 className="size-3.5 text-[#059669]" /> DPDP Act 2023 &amp; IT Act 2000
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5DFF2] bg-white/90 px-2.5 py-1">
                  <LockKeyhole className="size-3.5 text-[#584787]" /> Zero Server-Side Recording
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5DFF2] bg-white/90 px-2.5 py-1">
                  <Building2 className="size-3.5 text-[#584787]" /> Delhi Jurisdiction · India-Hosted Servers
                </span>
              </div>
            </div>

            {/* Search Input + All-Policies Link */}
            <div className="w-full lg:w-80 space-y-2.5 print:hidden">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[#7D729D]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search clauses across all 6 policies…"
                  aria-label="Search across all policies and terms"
                  className="h-10.5 w-full rounded-xl border border-[#D4CBE6] bg-white pl-10 pr-9 text-xs sm:text-[13px] text-[#231B38] shadow-2xs outline-none transition-all placeholder:text-[#968CB0] focus:border-[#584787] focus:ring-3 focus:ring-[#584787]/12"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 grid size-6 place-items-center rounded-md text-[#6B6285] hover:bg-[#F3EFFB]"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              {mode === 'hub' ? (
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setReadAllMode((v) => !v)
                      setSearchQuery('')
                    }}
                    className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                      readAllMode
                        ? 'border-[#584787] bg-[#584787] text-white'
                        : 'border-[#D8CEE9] bg-white text-[#4D3C7A] hover:bg-[#F3EFFB]'
                    }`}
                  >
                    <Layers className="size-3.5" />
                    <span>{readAllMode ? 'Showing All 6 Documents' : 'Read All 6 on One Page'}</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/policies"
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#D8CEE9] bg-white px-3 text-xs font-semibold text-[#4D3C7A] hover:bg-[#F3EFFB] no-underline"
                  >
                    <BookOpen className="size-3.5" />
                    <span>Browse All 6 Policies &amp; Agreements</span>
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Document Switcher Strip */}
          <div className="mt-6 border-t border-[#E6E0F3] pt-4 print:hidden">
            {mode === 'hub' && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-xl border border-[#DFD6F1] bg-[#F4EFFC]/80 p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setAudienceFilter('all')}
                    className={`rounded-lg px-3 py-1.5 font-semibold transition-colors ${
                      audienceFilter === 'all'
                        ? 'bg-white text-[#231B38] shadow-2xs'
                        : 'text-[#6B6285] hover:text-[#231B38]'
                    }`}
                  >
                    All Documents (6)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAudienceFilter('clients-and-platform')
                      if (
                        POLICY_DOCUMENTS.find((d) => d.slug === activeSlug)?.audience !==
                        'clients-and-platform'
                      ) {
                        setActiveSlug('terms-and-conditions')
                      }
                    }}
                    className={`rounded-lg px-3 py-1.5 font-semibold transition-colors ${
                      audienceFilter === 'clients-and-platform'
                        ? 'bg-white text-[#231B38] shadow-2xs'
                        : 'text-[#6B6285] hover:text-[#231B38]'
                    }`}
                  >
                    Client &amp; Platform Policies (4)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAudienceFilter('practitioners')
                      if (
                        POLICY_DOCUMENTS.find((d) => d.slug === activeSlug)?.audience !==
                        'practitioners'
                      ) {
                        setActiveSlug('practitioner-onboarding-agreement')
                      }
                    }}
                    className={`rounded-lg px-3 py-1.5 font-semibold transition-colors ${
                      audienceFilter === 'practitioners'
                        ? 'bg-white text-[#231B38] shadow-2xs'
                        : 'text-[#6B6285] hover:text-[#231B38]'
                    }`}
                  >
                    Practitioner Agreements (2)
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#6B6285]">
                  <span>Direct routes:</span>
                  <Link href="/terms-of-service" className="font-semibold text-[#584787] hover:underline no-underline">
                    /terms-of-service
                  </Link>
                  <span>·</span>
                  <Link href="/terms" className="font-semibold text-[#584787] hover:underline no-underline">
                    /terms
                  </Link>
                  <span>·</span>
                  <Link href="/privacy" className="font-semibold text-[#584787] hover:underline no-underline">
                    /privacy
                  </Link>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {(mode === 'hub' ? visibleDocs : POLICY_DOCUMENTS).map((doc) => {
                const Icon = getDocIcon(doc.slug)
                const isSelected = !readAllMode && !trimmedQuery && activeDoc.slug === doc.slug

                if (mode === 'document') {
                  return (
                    <Link
                      key={doc.slug}
                      href={
                        doc.slug === 'terms-and-conditions' && titleOverride !== 'Terms of Service'
                          ? '/terms-of-service'
                          : doc.canonicalHref
                      }
                      className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-all no-underline ${
                        activeDoc.slug === doc.slug
                          ? 'border-[#584787] bg-[#F3EFFB] text-[#231B38] font-semibold shadow-2xs'
                          : 'border-[#E5DFF2] bg-white/90 text-[#52496B] hover:border-[#C7BBE2] hover:text-[#231B38]'
                      }`}
                    >
                      <Icon className="size-4 shrink-0 text-[#584787]" />
                      <span className="truncate">
                        {doc.slug === 'terms-and-conditions'
                          ? activeDoc.slug === 'terms-and-conditions' &&
                            titleOverride !== 'Terms of Service'
                            ? 'Terms & Conditions (Switch to ToS ↗)'
                            : 'Terms & Conditions / Terms of Service'
                          : doc.shortTitle}
                      </span>
                    </Link>
                  )
                }

                return (
                  <button
                    key={doc.slug}
                    type="button"
                    onClick={() => handleSelectDoc(doc.slug)}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-all ${
                      isSelected
                        ? 'border-[#584787] bg-[#584787] text-white shadow-xs'
                        : 'border-[#E5DFF2] bg-white/90 text-[#3F3659] hover:border-[#C5B6E6] hover:bg-[#F7F4FC]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon
                        className={`size-4 shrink-0 ${
                          isSelected ? 'text-[#FCEBF0]' : 'text-[#584787]'
                        }`}
                      />
                      <span className="truncate font-semibold">{doc.shortTitle}</span>
                    </span>
                    <span
                      className={`shrink-0 rounded-md px-1.5 py-0.5 font-pro-mono text-[10px] ${
                        isSelected
                          ? 'bg-white/15 text-white'
                          : 'bg-[#F3EFFB] text-[#584787]'
                      }`}
                    >
                      {doc.sections.length} sec
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        {/* Search Results View */}
        {searchMatches ? (
          <section className="mt-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#DFD6F1] bg-white/90 px-4 py-3 text-xs sm:text-sm">
              <span>
                Found matches for <strong className="text-[#584787]">&ldquo;{searchQuery}&rdquo;</strong>{' '}
                across <strong>{searchMatches.length}</strong> legal{' '}
                {searchMatches.length === 1 ? 'document' : 'documents'}.
              </span>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="font-semibold text-[#584787] hover:underline"
              >
                Clear search
              </button>
            </div>

            {searchMatches.length === 0 ? (
              <div className="rounded-2xl border border-[#E5DFF2] bg-white p-8 text-center">
                <p className="font-editorial text-lg font-semibold text-[#231B38]">
                  No policy clauses matched &ldquo;{searchQuery}&rdquo;
                </p>
                <p className="mt-1 text-xs text-[#6B6285]">
                  Try searching for keywords like &ldquo;refund&rdquo;, &ldquo;DPDP&rdquo;,
                  &ldquo;KYC&rdquo;, &ldquo;T+2&rdquo;, &ldquo;Founding 50&rdquo;, or &ldquo;Tele
                  MANAS&rdquo;.
                </p>
              </div>
            ) : (
              searchMatches.map(({ doc, sections }) => (
                <DocumentArticle
                  key={doc.slug}
                  doc={doc}
                  filteredSections={sections}
                  showStandaloneLink
                />
              ))
            )}
          </section>
        ) : readAllMode ? (
          /* Continuous All-6-Documents View */
          <section className="mt-7 grid gap-7 lg:grid-cols-[260px_1fr] lg:items-start">
            <aside className="rounded-2xl border border-[#E3DCF2] bg-white/95 p-4 shadow-2xs lg:sticky lg:top-22 print:hidden">
              <p className="font-pro-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#584787]">
                All 6 Documents
              </p>
              <nav aria-label="All documents jump list" className="mt-3 space-y-1.5">
                {visibleDocs.map((doc, idx) => (
                  <a
                    key={doc.slug}
                    href={`#doc-${doc.slug}`}
                    className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-[#483E63] hover:bg-[#F3EFFB] hover:text-[#231B38] no-underline"
                  >
                    <span className="font-pro-mono text-[11px] font-semibold text-[#584787]">
                      0{idx + 1}
                    </span>
                    <span className="truncate">{doc.title}</span>
                  </a>
                ))}
              </nav>
            </aside>

            <div className="space-y-8">
              {visibleDocs.map((doc) => (
                <DocumentArticle key={doc.slug} doc={doc} showStandaloneLink />
              ))}
            </div>
          </section>
        ) : (
          /* Focused Single-Document Reader + Sticky Table of Contents */
          <section className="mt-7 grid gap-7 lg:grid-cols-[260px_1fr] lg:items-start">
            <aside className="space-y-4 lg:sticky lg:top-22 print:hidden">
              <div className="rounded-2xl border border-[#E3DCF2] bg-white/95 p-4 shadow-2xs">
                <p className="font-pro-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#584787]">
                  On This Page
                </p>
                <p className="mt-1 text-xs font-semibold text-[#231B38]">
                  {titleOverride || activeDoc.shortTitle}
                </p>
                <nav aria-label="Document sections" className="mt-3 space-y-1">
                  {activeDoc.sections.map((sec) => (
                    <a
                      key={sec.id}
                      href={`#${activeDoc.slug}-${sec.id}`}
                      className="flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-xs text-[#52496B] transition-colors hover:bg-[#F3EFFB] hover:text-[#231B38] no-underline"
                    >
                      {sec.number && (
                        <span className="font-pro-mono text-[11px] font-semibold text-[#584787]">
                          {sec.number}.
                        </span>
                      )}
                      <span className="leading-snug">{sec.title}</span>
                    </a>
                  ))}
                </nav>
              </div>

              {/* Statutory Grievance Officer Quick Card */}
              <div className="rounded-2xl border border-[#E3DCF2] bg-[#FAF8FE] p-4 text-xs text-[#483E63]">
                <p className="font-pro-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#584787]">
                  Grievance Redressal
                </p>
                <p className="mt-1.5 font-semibold text-[#231B38]">
                  {COMPANY_LEGAL_INFO.grievanceOfficer}
                </p>
                <p className="text-[11.5px] text-[#6B6285]">
                  Designated Grievance Officer ({COMPANY_LEGAL_INFO.companyName})
                </p>
                <div className="mt-3 space-y-1.5 text-[11.5px]">
                  <a
                    href={`mailto:${COMPANY_LEGAL_INFO.email}`}
                    className="flex items-center gap-1.5 font-medium text-[#584787] hover:underline no-underline"
                  >
                    <Mail className="size-3.5 shrink-0" />
                    <span>{COMPANY_LEGAL_INFO.email}</span>
                  </a>
                  <a
                    href={`tel:${COMPANY_LEGAL_INFO.phoneHref}`}
                    className="flex items-center gap-1.5 font-medium text-[#584787] hover:underline no-underline"
                  >
                    <PhoneCall className="size-3.5 shrink-0" />
                    <span>{COMPANY_LEGAL_INFO.phone}</span>
                  </a>
                  <p className="m-0 flex items-start gap-1.5 pt-1 text-[11px] leading-relaxed text-[#6B6285]">
                    <MapPin className="mt-0.5 size-3.5 shrink-0 text-[#7A6BA3]" />
                    <span>{COMPANY_LEGAL_INFO.registeredOffice}</span>
                  </p>
                </div>
              </div>
            </aside>

            <DocumentArticle
              doc={activeDoc}
              titleOverride={mode === 'document' ? titleOverride : undefined}
              subtitleOverride={mode === 'document' ? subtitleOverride : undefined}
              showStandaloneLink={mode === 'hub'}
            />
          </section>
        )}

        {/* Sitemap & Complete Legal Directory Anchor (referenced from Webpage Landing page Bottom.docx) */}
        <section
          id="sitemap"
          className="mt-10 scroll-mt-24 rounded-2xl sm:rounded-3xl border border-[#E3DCF2] bg-white/95 p-5 sm:p-7 shadow-2xs print:hidden"
        >
          <div className="flex items-center gap-2">
            <Compass className="size-4.5 text-[#584787]" />
            <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#231B38]">
              Platform &amp; Legal Sitemap
            </h2>
          </div>
          <p className="mt-1 text-xs sm:text-[13px] text-[#6B6285]">
            Direct access to every public care experience, policy document, and statutory agreement
            on {COMPANY_LEGAL_INFO.website}.
          </p>

          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 text-xs">
            <div className="space-y-2 rounded-2xl border border-[#ECE6F7] bg-[#FAF8FE] p-4">
              <p className="font-pro-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#584787]">
                Client Care &amp; Access
              </p>
              <ul className="space-y-2 pl-0 list-none">
                <li>
                  <Link href="/?portal=1" className="font-semibold text-[#231B38] hover:text-[#584787] no-underline">
                    Home &amp; Overview →
                  </Link>
                </li>
                <li>
                  <Link href="/seeker" className="font-semibold text-[#231B38] hover:text-[#584787] no-underline">
                    Talk Now (Free Anonymous Support) →
                  </Link>
                </li>
                <li>
                  <Link href="/seeker?tab=book" className="font-semibold text-[#231B38] hover:text-[#584787] no-underline">
                    Book Verified Psychologist →
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="font-semibold text-[#231B38] hover:text-[#584787] no-underline">
                    Client Sign In (Email / Phone / Google) →
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2 rounded-2xl border border-[#ECE6F7] bg-[#FAF8FE] p-4">
              <p className="font-pro-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#584787]">
                Client Policies &amp; Terms of Service
              </p>
              <ul className="space-y-2 pl-0 list-none">
                <li>
                  <Link href="/terms-of-service" className="font-semibold text-[#231B38] hover:text-[#584787] no-underline">
                    Terms of Service →
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="font-semibold text-[#231B38] hover:text-[#584787] no-underline">
                    Terms and Conditions (User Agreement) →
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="font-semibold text-[#231B38] hover:text-[#584787] no-underline">
                    Privacy Policy (DPDP Act 2023) →
                  </Link>
                </li>
                <li>
                  <Link href="/refund-policy" className="font-semibold text-[#231B38] hover:text-[#584787] no-underline">
                    Cancellation &amp; Refund Policy →
                  </Link>
                </li>
                <li>
                  <Link href="/tele-therapy-consent" className="font-semibold text-[#231B38] hover:text-[#584787] no-underline">
                    Informed Tele-Therapy &amp; Consultation Consent →
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2 rounded-2xl border border-[#ECE6F7] bg-[#FAF8FE] p-4">
              <p className="font-pro-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#584787]">
                Practitioner Agreements &amp; Hub
              </p>
              <ul className="space-y-2 pl-0 list-none">
                <li>
                  <Link href="/policies" className="font-semibold text-[#231B38] hover:text-[#584787] no-underline">
                    Unified Policy &amp; Legal Center →
                  </Link>
                </li>
                <li>
                  <Link
                    href="/policies/practitioner-onboarding-agreement"
                    className="font-semibold text-[#231B38] hover:text-[#584787] no-underline"
                  >
                    Practitioner Onboarding &amp; Service Agreement →
                  </Link>
                </li>
                <li>
                  <Link
                    href="/policies/independent-contractor-agreement"
                    className="font-semibold text-[#231B38] hover:text-[#584787] no-underline"
                  >
                    Psychologist Independent Contractor Agreement →
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      <SiteLegalFooter />
    </div>
  )
}
