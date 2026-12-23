import type { Metadata } from 'next'
import PolicyCenter from '@/components/policy-center'

export const metadata: Metadata = {
  title: 'Terms of Service — psycBridge',
  description:
    'Terms of Service and User Agreement governing client consultations, practitioner conduct, safety protocols, and payments on psycbridge.com.',
}

export default function TermsOfServicePage() {
  return (
    <PolicyCenter
      mode="document"
      initialSlug="terms-and-conditions"
      titleOverride="Terms of Service"
      subtitleOverride="Terms and Conditions (User Agreement) governing access to and use of psycbridge.com and associated applications"
    />
  )
}
