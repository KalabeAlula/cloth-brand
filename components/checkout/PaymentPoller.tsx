'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { clearCartAction } from '@/lib/actions/cart'
import { Icon } from '@/components/ui/icons'
import { Button } from '@/components/ui/Button'
import Link from 'next/link'

type Props = {
  orderId: string
  txRef: string
}

type VerificationStatus = 'polling' | 'success' | 'timeout' | 'error'

export function PaymentPoller({ orderId, txRef }: Props) {
  const router = useRouter()
  const [status, setStatus] = useState<VerificationStatus>('polling')
  const [attempts, setAttempts] = useState(0)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const maxAttempts = 40 // 40 attempts * 3s = 2 minutes
  const pollInterval = 3000 // 3 seconds

  const verifyPayment = useCallback(async () => {
    if (!txRef) {
      setStatus('error')
      setErrorMessage('Transaction reference is missing')
      return
    }

    try {
      const response = await fetch(`/api/payments/chapa/verify/${txRef}`)
      const data = await response.json()

      if (!response.ok) {
        setErrorMessage(data.message || 'Verification request failed')
        return
      }

      if (data.status === 'success') {
        setStatus('success')
        setErrorMessage(null) // Clear any stale error messages
        
        // Fetch the order to verify it exists and payment is confirmed
        const orderResponse = await fetch(`/api/orders/${orderId}`)
        if (!orderResponse.ok) {
          setStatus('error')
          setErrorMessage('Failed to verify order')
          return
        }
        
        const order = await orderResponse.json()
        if (order.payment_status === 'completed' || order.payment_status === 'partial') {
          // Clear cart only after confirming order exists and payment is valid
          await clearCartAction()
          router.refresh()
        } else {
          setStatus('error')
          setErrorMessage('Payment not confirmed in order')
        }
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'An error occurred')
    }
  }, [txRef, orderId, router])

  useEffect(() => {
    if (status !== 'polling') return

    const timer = setInterval(async () => {
      setAttempts((prev) => {
        const nextAttempt = prev + 1
        if (nextAttempt >= maxAttempts) {
          setStatus('timeout')
          return prev
        }
        return nextAttempt
      })

      await verifyPayment()
    }, pollInterval)

    // Initial verification
    verifyPayment()

    return () => clearInterval(timer)
  }, [status, verifyPayment, maxAttempts, pollInterval])

  if (status === 'polling') {
    return (
      <div className="text-center">
        <div className="mb-6 inline-flex h-16 w-16 animate-spin items-center justify-center rounded-full border-4 border-grey-200 border-t-primary">
          <Icon name="receipt_long" className="h-8 w-8 text-primary" />
        </div>
        <h1 className="mb-4 font-heading text-3xl font-bold text-on-surface">
          Verifying Payment
        </h1>
        <p className="mb-2 text-grey-600">
          Please wait while we verify your payment with Chapa...
        </p>
        <p className="spec text-sm text-grey-500">
          Attempt {attempts} of {maxAttempts}
        </p>
        {errorMessage && (
          <p className="mt-4 text-sm text-error">{errorMessage}</p>
        )}
      </div>
    )
  }

  if (status === 'success') {
    return (
      <div className="text-center">
        <Icon name="receipt_long" className="mx-auto mb-6 h-16 w-16 text-accent" />
        <h1 className="mb-4 font-heading text-3xl font-bold text-on-surface">
          Payment Verified!
        </h1>
        <p className="mb-8 text-grey-600">
          Your order has been confirmed. Thank you for your purchase!
        </p>
        <div className="mb-8 rounded-md border border-grey-200 bg-grey-050 p-6">
          <p className="mb-2 text-sm font-semibold text-on-surface">Order ID:</p>
          <p className="spec text-lg font-bold text-primary">{orderId}</p>
        </div>
        <div className="flex justify-center gap-4">
          <Link href={`/account/orders/${orderId}`}>
            <Button variant="elevated">View Order</Button>
          </Link>
          <Link href="/products">
            <Button variant="outlined">Continue Shopping</Button>
          </Link>
        </div>
      </div>
    )
  }

  if (status === 'timeout') {
    return (
      <div className="text-center">
        <Icon name="info_outlined" className="mx-auto mb-6 h-16 w-16 text-accent-plain" />
        <h1 className="mb-4 font-heading text-3xl font-bold text-on-surface">
          Verification Taking Longer Than Expected
        </h1>
        <p className="mb-8 text-grey-600">
          Your payment verification is taking longer than usual. Please check your email for
          confirmation or contact us if you have any questions.
        </p>
        <div className="mb-8 rounded-md border border-grey-200 bg-grey-050 p-6">
          <p className="mb-2 text-sm font-semibold text-on-surface">Order ID:</p>
          <p className="spec text-lg font-bold text-primary">{orderId}</p>
        </div>
        <div className="flex justify-center gap-4">
          <Link href={`/account/orders/${orderId}`}>
            <Button variant="elevated">View Order</Button>
          </Link>
          <Link href="/contacts">
            <Button variant="outlined">Contact Us</Button>
          </Link>
        </div>
      </div>
    )
  }

  // Error state
  return (
    <div className="text-center">
      <Icon name="info_outlined" className="mx-auto mb-6 h-16 w-16 text-error" />
      <h1 className="mb-4 font-heading text-3xl font-bold text-on-surface">
        Verification Error
      </h1>
      <p className="mb-8 text-grey-600">
        {errorMessage || 'An error occurred while verifying your payment.'}
      </p>
      <div className="mb-8 rounded-md border border-grey-200 bg-grey-050 p-6">
        <p className="mb-2 text-sm font-semibold text-on-surface">Order ID:</p>
        <p className="spec text-lg font-bold text-primary">{orderId}</p>
      </div>
      <div className="flex justify-center gap-4">
        <Link href={`/account/orders/${orderId}`}>
          <Button variant="elevated">View Order</Button>
        </Link>
        <Link href="/contacts">
          <Button variant="outlined">Contact Us</Button>
        </Link>
      </div>
    </div>
  )
}
