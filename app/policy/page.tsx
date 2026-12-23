import type { Metadata } from 'next'
import PolicyCenter from '@/components/policy-center'

export const metadata: Metadata = {
  title: 'Policy & Legal Center — psycBridge',
  description:
    'Official Privacy Policy, Terms of Service, Terms & Conditions, Cancellation & Refund Policy, Informed Tele-Therapy Consent, and Practitioner Agreements for PsycBridge Pvt. Ltd.',
}

export default function PolicyAliasPage() {
  return <PolicyCenter mode="hub" initialSlug="privacy-policy" />
}
