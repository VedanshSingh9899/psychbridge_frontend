import type { Metadata } from 'next'
import PolicyCenter from '@/components/policy-center'

export const metadata: Metadata = {
  title: 'Privacy Policy — psycBridge',
  description:
    'Privacy Policy of PsycBridge Pvt. Ltd. detailing DPDP Act 2023 compliance, India data localization, zero session recording, and clinical confidentiality.',
}

export default function PrivacyPolicyPage() {
  return <PolicyCenter mode="document" initialSlug="privacy-policy" />
}
