'use client'

import { useEffect, useState } from 'react'
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  CreditCard,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react'
import {
  bookingApi,
  type PaymentOrder,
  type PaymentVerifyResult,
} from '@/lib/booking-api'

interface LineItem {
  label: string
  amountInr: number
  highlight?: boolean
}

interface PaymentCheckoutModalProps {
  open: boolean
  title: string
  subtitle: string
  order: PaymentOrder | null
  lineItems: LineItem[]
  deviceUuid?: string
  onClose: () => void
  onVerified: (result: PaymentVerifyResult) => void
}

const METHODS = [
  { id: 'upi', label: 'UPI / QR', detail: 'GPay, PhonePe, Paytm, BHIM', icon: Smartphone },
  { id: 'card', label: 'Card', detail: 'Visa, Mastercard, RuPay', icon: CreditCard },
  { id: 'netbanking', label: 'NetBanking', detail: 'All major Indian banks', icon: Building2 },
] as const

export default function PaymentCheckoutModal({
  open,
  title,
  subtitle,
  order,
  lineItems,
  deviceUuid,
  onClose,
  onVerified,
}: PaymentCheckoutModalProps) {
  const [method, setMethod] = useState<'upi' | 'card' | 'netbanking'>('upi')
  const [upiInput, setUpiInput] = useState('client@upi')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!open || !order) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [open, order, busy, onClose])

  if (!open || !order) return null

  const isPlaceholder = order.providerMode === 'placeholder'

  async function handlePay() {
    if (!order || busy) return
    setBusy(true)
    setErr('')
    try {
      if (isPlaceholder) {
        const result = await bookingApi.completePlaceholderPayment(order.id, {
          paymentMethod: method,
          deviceUuid,
        })
        onVerified(result)
      } else {
        setErr(
          `Live ${order.provider.toUpperCase()} checkout requires the provider SDK script for key ${order.keyId}.`,
        )
      }
    } catch (e) {
      setErr((e as Error).message || 'Payment verification failed. Please retry.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#231B38]/55 p-0 sm:p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Payment Gateway Checkout"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div className="flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-[#E5DFF2] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#3D2E63] bg-[#291E44] px-4 sm:px-5 py-4 text-white">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="font-pro-mono text-[10px] font-semibold uppercase tracking-wider text-[#D4C2F8]">
                psycBridge Secure Checkout
              </span>
              <span className="rounded-md bg-white/15 px-1.5 py-0.5 font-pro-mono text-[10px] font-medium text-white">
                {isPlaceholder ? 'GATEWAY SANDBOX' : order.provider.toUpperCase()}
              </span>
            </div>
            <h2 className="font-editorial mt-1 text-lg font-semibold leading-snug">{title}</h2>
            <p className="mt-0.5 text-xs text-[#D5CCE8]">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close checkout"
            className="grid size-10 shrink-0 place-items-center rounded-xl text-[#D5CCE8] hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <X className="size-4.5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-4 sm:p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-5 space-y-4">
          {/* Itemized Breakdown */}
          <div className="rounded-xl border border-[#E6E0F3] bg-[#F8F6FC] p-3.5 space-y-2 text-xs">
            {lineItems.map((item) => (
              <div key={item.label} className="flex items-center justify-between gap-2">
                <span className={item.highlight ? 'font-medium text-[#B45309]' : 'text-[#52496B]'}>
                  {item.label}
                </span>
                <span
                  className={`font-pro-mono font-semibold ${
                    item.highlight ? 'text-[#B45309]' : 'text-[#231B38]'
                  }`}
                >
                  ₹{item.amountInr.toLocaleString('en-IN')}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between border-t border-[#E6E0F3] pt-2 text-sm">
              <strong className="text-[#231B38]">Total Payable</strong>
              <strong className="font-pro-mono text-base text-[#4D3C7A]">
                ₹{order.amountInr.toLocaleString('en-IN')}
              </strong>
            </div>
          </div>

          {/* Method selector */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#2E2448]">Select Payment Method</p>
            <div className="grid grid-cols-3 gap-2">
              {METHODS.map((m) => {
                const Icon = m.icon
                const active = method === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    className={`flex flex-col items-center gap-1 rounded-xl border py-3 px-2 text-center transition-all ${
                      active
                        ? 'border-2 border-[#584787] bg-[#F3EFFB] text-[#3F3068]'
                        : 'border-[#D4CBE6] bg-white text-[#52496B] hover:border-[#B6A6D4]'
                    }`}
                  >
                    <Icon className="size-4" />
                    <span className="text-xs font-semibold">{m.label}</span>
                  </button>
                )
              })}
            </div>
            {method === 'upi' && (
              <div className="pt-1">
                <label className="mb-1 block text-[11px] font-medium text-[#52496B]" htmlFor="pb-pay-upi">
                  UPI ID (Sandbox test handle)
                </label>
                <input
                  id="pb-pay-upi"
                  type="text"
                  value={upiInput}
                  onChange={(e) => setUpiInput(e.target.value)}
                  placeholder="yourname@upi"
                  className="h-10.5 w-full rounded-xl border border-[#D4CBE6] bg-white px-3 text-sm text-[#231B38] outline-none focus:border-[#584787]"
                />
              </div>
            )}
          </div>

          {isPlaceholder && (
            <div className="rounded-xl border border-[#D4C6EE] bg-[#F3EFFB] px-3 py-2 text-[11px] text-[#3B2D5C]">
              <strong className="font-semibold">Gateway Integration Ready:</strong> Running in sandbox placeholder
              mode with real server-side HMAC-SHA256 signature verification. Order{' '}
              <code className="font-pro-mono">{order.providerOrderId}</code>.
            </div>
          )}

          {err && (
            <div className="flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              <AlertCircle className="size-4 shrink-0" />
              <span>{err}</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col-reverse min-[380px]:flex-row items-stretch min-[380px]:items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="min-h-11 rounded-xl border border-[#D4CBE6] bg-white px-4 text-xs font-medium text-[#3B2D5C] hover:bg-[#F5F1FC] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handlePay()}
              disabled={busy}
              className="inline-flex min-h-11.5 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#584787] px-4 text-sm font-semibold text-white hover:bg-[#473772] disabled:opacity-60"
            >
              {busy ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Verifying payment…
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4 shrink-0" /> Pay ₹{order.amountInr.toLocaleString('en-IN')} securely
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B6285] pt-1 border-t border-[#EFEAF9]">
            <span className="inline-flex items-center gap-1">
              <LockKeyhole className="size-3 text-[#059669]" /> 256-bit encrypted checkout
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="size-3 text-[#584787]" /> HMAC verified
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
