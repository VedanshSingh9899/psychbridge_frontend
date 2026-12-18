import type { Metadata } from 'next'
import ListenerLogin from '@/components/listener-login'

export const metadata: Metadata = {
  title: 'psycBridge — Listener Sign In',
  description: 'Supervised listener shift sign-in.',
}

export default function ListenerLoginPage() {
  return <ListenerLogin />
}
