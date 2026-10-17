/**
 * POST /api/webhooks/chapa
 *
 * Chapa webhook handler.
 * Verifies HMAC-SHA512 signature on raw body before parsing JSON.
 * Updates orders.payment_status and payments table based on verified payment.
 */
import { NextRequest, NextResponse } from 'next/server'
import { createHmac, timingSafeEqual } from 'crypto'
import { createClient } from '@supabase/supabase-js'
import { requireSecret } from '@/lib/env.server'
import { publicEnv } from '@/lib/env'
import { paymentStatusAfterVerification } from '@/lib/pricing/order-totals'
import type { Database } from '@/lib/db/types'

export async function POST(request: NextRequest) {
  try {
    // Read signature header
    const signature = request.headers.get('x-chapa-signature')
    if (!signature) {
      console.error('[Chapa Webhook] Missing x-chapa-signature header')
      return NextResponse.json({ success: false, message: 'Missing signature' }, { status: 401 })
    }

    // Read raw body for HMAC verification
    const rawBody = await request.text()

    // Compute HMAC-SHA512 signature
    const secret = requireSecret('CHAPA_SECRET_KEY')
    const hmac = createHmac('sha512', secret)
    hmac.update(rawBody)
    const computedSignature = hmac.digest('hex')

    // Timing-safe comparison with length guard
    if (signature.length !== computedSignature.length) {
      console.error('[Chapa Webhook] Signature length mismatch')
      return NextResponse.json({ success: false, message: 'Invalid signature' }, { status: 401 })
    }

    const signatureBuffer = Buffer.from(signature, 'utf-8')
    const computedBuffer = Buffer.from(computedSignature, 'utf-8')

    if (!timingSafeEqual(signatureBuffer, computedBuffer)) {
      console.error('[Chapa Webhook] Signature verification failed')
      return NextResponse.json({ success: false, message: 'Invalid signature' }, { status: 401 })
    }

    // Parse JSON body after signature verification
    const body = JSON.parse(rawBody)

    const { tx_ref, status, amount } = body
    console.log('[Chapa Webhook] Received:', { tx_ref, status, amount })

    if (!tx_ref) {
      console.error('[Chapa Webhook] Missing tx_ref in body')
      return NextResponse.json({ success: false, message: 'Missing tx_ref' }, { status: 400 })
    }

    // Create Supabase admin client for webhook writes
    const supabaseServiceKey = requireSecret('SUPABASE_SERVICE_ROLE_KEY')
    const supabase = createClient<Database>(
      publicEnv.NEXT_PUBLIC_SUPABASE_URL,
      supabaseServiceKey,
    )

    // Find order by chapa_tx_ref
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id, user_id, is_large_order, total_price, payment_method, tele_birr_tx_ref')
      .eq('chapa_tx_ref', tx_ref)
      .maybeSingle()

    if (orderError) {
      console.error('[Chapa Webhook] Database error finding order:', orderError)
      return NextResponse.json({ success: false, message: 'Database error' }, { status: 500 })
    }

    if (!order) {
      console.error('[Chapa Webhook] Order not found for tx_ref:', tx_ref)
      return NextResponse.json({ success: false, message: 'Order not found' }, { status: 404 })
    }

    // Compute payment status based on verification logic
    const verifiedAmount = Number(amount) || 0
    const newPaymentStatus = paymentStatusAfterVerification(
      order.is_large_order ?? false,
      verifiedAmount,
      order.total_price,
    )

    console.log('[Chapa Webhook] Updating order:', {
      orderId: order.id,
      isLargeOrder: order.is_large_order,
      totalPrice: order.total_price,
      verifiedAmount,
      newPaymentStatus,
    })

    // Update order payment status
    const { error: updateError } = await supabase
      .from('orders')
      .update({
        payment_status: newPaymentStatus,
        payment_method: body.payment_method || order.payment_method || 'chapa',
        tele_birr_tx_ref: body.tele_birr_tx_ref || order.tele_birr_tx_ref,
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id)

    if (updateError) {
      console.error('[Chapa Webhook] Error updating order:', updateError)
      return NextResponse.json({ success: false, message: 'Update failed' }, { status: 500 })
    }

    // Update or insert payment record
    const { error: paymentError } = await supabase.from('payments').upsert(
      {
        order_id: order.id,
        user_id: order.user_id,
        chapa_tx_ref: tx_ref,
        amount: verifiedAmount,
        payment_method: body.payment_method || 'chapa',
        status: newPaymentStatus,
        is_verified: status === 'success',
        metadata: body as unknown as Database['public']['Tables']['payments']['Insert']['metadata'],
        tele_birr_tx_ref: body.tele_birr_tx_ref,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'chapa_tx_ref' },
    )

    if (paymentError) {
      console.error('[Chapa Webhook] Error updating payment:', paymentError)
      // Don't fail the webhook if payment record fails - order is already updated
    }

    console.log('[Chapa Webhook] Successfully processed webhook for tx_ref:', tx_ref)
    return NextResponse.json({ success: true }, { status: 200 })
  } catch (err) {
    console.error('[Chapa Webhook] Unhandled error:', err)
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 },
    )
  }
}
