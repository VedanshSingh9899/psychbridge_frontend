'use client'

import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { getDeviceUuid } from '@/lib/api'
import { seekerApi } from '@/lib/seeker-api'

interface GoogleSignInButtonProps {
  label?: string
  nextPath?: string
  compact?: boolean
  className?: string
  disabled?: boolean
}

export default function GoogleSignInButton({
  label = 'Continue with Google',
  nextPath = '/seeker',
  compact = false,
  className = '',
  disabled = false,
}: GoogleSignInButtonProps) {
  const [redirecting, setRedirecting] = useState(false)

  function handleClick() {
    if (disabled || redirecting) return
    setRedirecting(true)
    const deviceUuid = getDeviceUuid()
    const url = seekerApi.getGoogleStartUrl({
      next: nextPath,
      deviceUuid: deviceUuid && deviceUuid !== 'ssr' ? deviceUuid : undefined,
    })
    window.location.assign(url)
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled || redirecting}
      className={`inline-flex items-center justify-center gap-2.5 rounded-xl border border-[#D4CBE6] bg-white font-medium text-[#231B38] shadow-[0_1px_2px_rgba(35,27,56,0.05)] transition-colors hover:bg-[#F5F1FC] hover:border-[#B6A6D4] disabled:opacity-60 ${
        compact ? 'h-9 px-3 text-xs' : 'h-11 w-full px-4 text-sm'
      } ${className}`}
    >
      {redirecting ? (
        <Loader2 className="size-4 animate-spin text-[#584787]" />
      ) : (
        <svg className={compact ? 'size-3.5 shrink-0' : 'size-4.5 shrink-0'} viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.29a7.21 7.21 0 0 1 0-4.58v-3.1H1.28a12 12 0 0 0 0 10.78l4-3.1Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.76 0 3.34.61 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1C6.23 6.86 8.88 4.75 12 4.75Z"
          />
        </svg>
      )}
      <span>{redirecting ? 'Redirecting to Google…' : label}</span>
    </button>
  )
}
