import type { Metadata } from 'next'
import AdminLogin from '@/components/admin-login'

export const metadata: Metadata = {
  title: 'psycBridge — Admin Sign In',
  description: 'Restricted admin console authentication.',
}

export default function AdminLoginPage() {
  return <AdminLogin />
}
