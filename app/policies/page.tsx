import type { Metadata } from 'next'
import PolicyCenter from '@/components/policy-center'

export const metadata: Metadata = {
  title: 'Policies, Terms of Service & Legal Center — psycBridge',
  description:
    'Official Terms of Service, Terms and Conditions, Privacy Policy, Cancellation & Refund Policy, Informed Tele-Therapy Consent, and Practitioner Agreements for PsycBridge Pvt. Ltd.',
}

export default function PoliciesPage() {
  return <PolicyCenter mode="hub" initialSlug="terms-and-conditions" />
}
