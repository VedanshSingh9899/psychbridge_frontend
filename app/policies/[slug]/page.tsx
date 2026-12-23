import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import PolicyCenter from '@/components/policy-center'
import { getPolicyBySlug, POLICY_DOCUMENTS } from '@/lib/policy-content'

interface PolicySlugPageProps {
  params: Promise<{ slug: string }>
}

export function generateStaticParams() {
  return POLICY_DOCUMENTS.map((doc) => ({ slug: doc.slug }))
}

export async function generateMetadata({ params }: PolicySlugPageProps): Promise<Metadata> {
  const { slug } = await params
  const doc = getPolicyBySlug(slug)
  if (!doc) {
    return { title: 'Policy Not Found — psycBridge' }
  }
  const isTosAlias = slug.toLowerCase() === 'terms-of-service'
  return {
    title: `${isTosAlias ? 'Terms of Service' : doc.title} — psycBridge`,
    description: doc.summary,
  }
}

export default async function PolicySlugPage({ params }: PolicySlugPageProps) {
  const { slug } = await params
  const doc = getPolicyBySlug(slug)
  if (!doc) {
    notFound()
  }

  const isTosAlias = slug.toLowerCase() === 'terms-of-service'

  return (
    <PolicyCenter
      mode="document"
      initialSlug={doc.slug}
      titleOverride={isTosAlias ? 'Terms of Service' : undefined}
      subtitleOverride={
        isTosAlias
          ? 'Terms and Conditions & User Agreement governing access to and use of the PsycBridge Platform'
          : undefined
      }
    />
  )
}
