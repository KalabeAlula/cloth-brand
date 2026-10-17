/**
 * GET /api/payments/chapa/verify/[txRef]
 *
 * Verify a Chapa payment transaction.
 * No auth required — txRef is the capability.
 * Used by PaymentPoller and admin verification.
 */
import { NextRequest, NextResponse } from 'next/server'
import { verifyPayment } from '@/lib/payments/chapa'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ txRef: string }> },
) {
  try {
    const { txRef } = await params

    if (!txRef) {
      return NextResponse.json({ success: false, message: 'Missing txRef parameter' }, { status: 400 })
    }

    const result = await verifyPayment(txRef)

    if (result.success) {
      return NextResponse.json(result, { status: 200 })
    } else {
      return NextResponse.json(result, { status: 500 })
    }
  } catch (err) {
    console.error('[GET /api/payments/chapa/verify] Error:', err)
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 },
    )
  }
}
