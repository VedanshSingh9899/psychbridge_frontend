import type { Metadata } from 'next'
import PolicyCenter from '@/components/policy-center'

export const metadata: Metadata = {
  title: 'Terms and Conditions — psycBridge',
  description:
    'Terms and Conditions (User Agreement) governing access to and use of psycbridge.com operated by PsycBridge Pvt. Ltd.',
}

export default function TermsAndConditionsPage() {
  return (
    <PolicyCenter
      mode="document"
      initialSlug="terms-and-conditions"
      titleOverride="Terms and Conditions"
      subtitleOverride="User Agreement & Terms of Service governing your access to and use of psycbridge.com"
    />
  )
}
