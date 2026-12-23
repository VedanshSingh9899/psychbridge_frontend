import type { Metadata } from 'next'
import PolicyCenter from '@/components/policy-center'

export const metadata: Metadata = {
  title: 'Informed Tele-Therapy & Consultation Consent — psycBridge',
  description:
    'Informed consent for Online Video, Online Audio, and At-Home mental health consultations on psycbridge.com.',
}

export default function TeleTherapyConsentPage() {
  return <PolicyCenter mode="document" initialSlug="informed-tele-therapy-consent" />
}
