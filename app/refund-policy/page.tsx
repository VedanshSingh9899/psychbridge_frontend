import type { Metadata } from 'next'
import PolicyCenter from '@/components/policy-center'

export const metadata: Metadata = {
  title: 'Cancellation & Refund Policy — psycBridge',
  description:
    'Cancellation windows, rescheduling terms, 15-minute no-show policy, At-Home KYC deadlines, and refund processing timelines for PsycBridge Pvt. Ltd.',
}

export default function RefundPolicyPage() {
  return <PolicyCenter mode="document" initialSlug="cancellation-and-refund-policy" />
}
