'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { User } from '@supabase/supabase-js'
import { type CartItemWithProduct } from '@/lib/data/cart'
import type { OrderTotals } from '@/lib/pricing/order-totals'
import { createOrderAction } from '@/lib/actions/checkout'
import { Field } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'
import { Price } from '@/components/ui/Price'
import { PaymentMethodPicker } from './PaymentMethodPicker'
import { CheckoutProgressRail } from './CheckoutProgressRail'

const checkoutSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(10, 'Phone number must be at least 10 digits'),
  shippingAddress: z.string().min(10, 'Address must be at least 10 characters'),
  paymentMethod: z.enum(['chapa', 'telebirr']),
  telebirrTxRef: z.string().optional(),
})

type CheckoutFormData = z.infer<typeof checkoutSchema>

type Props = {
  cart: CartItemWithProduct[]
  user: User
  totals: OrderTotals
}

export function CheckoutForm({ user, totals }: Props) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [shortfalls, setShortfalls] = useState<
    Array<{ variant_id: number; requested: number; available: number }> | null
  >(null)
  // Generate tx_ref once on mount to ensure stability across submit attempts
  const [txRef] = useState(
    () => `CWC-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  )

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isValid },
    setValue,
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    mode: 'onChange',
    defaultValues: {
      email: user.email ?? '',
      fullName: user.user_metadata?.full_name ?? '',
      phone: user.user_metadata?.phone ?? '',
      shippingAddress: user.user_metadata?.address ?? '',
      paymentMethod: 'chapa',
      telebirrTxRef: '',
    },
  })

  const paymentMethod = watch('paymentMethod')
  const telebirrTxRef = watch('telebirrTxRef')

  // Calculate progress: 0 initially, 0.33 when details valid, 0.66 when payment method selected, 1.0 on submit
  const detailsValid = isValid && !errors.fullName && !errors.email && !errors.phone && !errors.shippingAddress
  const paymentValid = paymentMethod === 'chapa' || (paymentMethod === 'telebirr' && telebirrTxRef && telebirrTxRef.length >= 5)
  
  let progress = 0
  if (detailsValid) progress = 0.33
  if (detailsValid && paymentMethod) progress = 0.66
  if (isSubmitting) progress = 1.0

  const onSubmit = async (data: CheckoutFormData) => {
    setIsSubmitting(true)
    setError(null)
    setShortfalls(null)

    // Build form data (use stable txRef from state)
    const formData = new FormData()
    formData.append('fullName', data.fullName)
    formData.append('email', data.email)
    formData.append('phone', data.phone)
    formData.append('shippingAddress', data.shippingAddress)
    formData.append('paymentMethod', data.paymentMethod)
    formData.append('txRef', txRef)
    if (data.paymentMethod === 'telebirr' && data.telebirrTxRef) {
      formData.append('telebirrTxRef', data.telebirrTxRef)
    }

    try {
      const result = await createOrderAction(formData)

      if (!result.success) {
        setError(result.error || 'Order creation failed')
        if (result.shortfalls) {
          setShortfalls(result.shortfalls)
        }
        setIsSubmitting(false)
        return
      }

      // Success: redirect based on payment method
      if (result.checkoutUrl) {
        // Chapa payment: redirect to checkout URL
        window.location.href = result.checkoutUrl
      } else if (result.orderId && result.manual) {
        // Telebirr manual: redirect to success page
        router.push(`/checkout/success?orderId=${result.orderId}&manual=1`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred')
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      {/* Progress Rail */}
      <CheckoutProgressRail progress={progress} />

      {/* Order Summary */}
      <div className="rounded-[var(--radius-card)] border border-grey-200 bg-surface p-6 shadow-[var(--shadow-e1)]">
        <h2 className="mb-4 font-heading text-xl font-bold text-on-surface">Order Summary</h2>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-grey-600">Items ({totals.totalItems})</span>
            <Price amount={totals.subtotal} className="text-sm text-on-surface" />
          </div>
          {totals.isLargeOrder && (
            <>
              <div className="flex justify-between text-sm">
                <span className="text-grey-600">Deposit (50%)</span>
                <Price amount={totals.chargedAmount} className="text-sm text-on-surface" />
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-grey-600">Due at Delivery</span>
                <Price amount={totals.remainingBalance} className="text-sm text-on-surface" />
              </div>
              <div className="rounded-md bg-accent/10 p-3 text-xs text-grey-700">
                Large orders require a 50% deposit. Remaining balance due upon delivery.
              </div>
            </>
          )}
          <div className="border-t border-grey-200 pt-2">
            <div className="flex justify-between">
              <span className="font-body text-lg font-semibold text-on-surface">
                {totals.isLargeOrder ? 'Deposit Amount' : 'Total'}
              </span>
              <Price amount={totals.chargedAmount} className="text-lg" />
            </div>
          </div>
        </div>
      </div>

      {/* Customer Details */}
      <div className="space-y-4">
        <h2 className="font-heading text-xl font-bold text-on-surface">Customer Details</h2>
        
        <Field
          {...register('fullName')}
          label="Full Name"
          error={errors.fullName?.message}
          disabled={isSubmitting}
        />

        <Field
          {...register('email')}
          label="Email"
          type="email"
          error={errors.email?.message}
          disabled={isSubmitting}
        />

        <Field
          {...register('phone')}
          label="Phone Number"
          type="tel"
          error={errors.phone?.message}
          monospace
          disabled={isSubmitting}
        />

        <Field
          {...register('shippingAddress')}
          label="Shipping Address"
          error={errors.shippingAddress?.message}
          disabled={isSubmitting}
        />
      </div>

      {/* Payment Method */}
      <div className="space-y-4">
        <h2 className="font-heading text-xl font-bold text-on-surface">Payment Method</h2>
        <PaymentMethodPicker
          value={paymentMethod}
          onChange={(method) => setValue('paymentMethod', method, { shouldValidate: true })}
          telebirrTxRef={telebirrTxRef}
          onTelebirrTxRefChange={(ref) => setValue('telebirrTxRef', ref, { shouldValidate: true })}
          disabled={isSubmitting}
        />
      </div>

      {/* Error Display */}
      {error && (
        <div className="rounded-md border border-error bg-error/10 p-4">
          <p className="font-semibold text-error">Error</p>
          <p className="mt-1 text-sm text-grey-700">{error}</p>
          {shortfalls && shortfalls.length > 0 && (
            <div className="mt-2">
              <p className="text-sm font-semibold text-grey-700">Stock Shortfalls:</p>
              <ul className="mt-1 space-y-1 text-sm text-grey-600">
                {shortfalls.map((s, i: number) => (
                  <li key={i}>
                    Variant ID {s.variant_id}: requested {s.requested}, available {s.available}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Submit Button */}
      <Button
        type="submit"
        variant="elevated"
        size="lg"
        className="w-full"
        disabled={isSubmitting || !detailsValid || !paymentValid}
      >
        {isSubmitting ? 'Processing...' : 'Place Order'}
      </Button>
    </form>
  )
}
