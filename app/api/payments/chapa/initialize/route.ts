/**
 * POST /api/payments/chapa/initialize
 *
 * Initialize a Chapa payment transaction.
 * Requires Authorization: Bearer header with CHAPA_SECRET_KEY.
 * Used by checkout to create payment session.
 */
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { initializePayment } from '@/lib/payments/chapa'
import { requireSecret } from '@/lib/env.server'
import { timingSafeEqual } from 'crypto'

const schema = z.object({
  amount: z.number().positive(),
  currency: z.string().min(1),
  email: z.string().email(),
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  tx_ref: z.string().min(1),
  callback_url: z.string().url(),
})

export async function POST(request: NextRequest) {
  try {
    // Read Authorization header
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: false, message: 'Missing or invalid authorization header' }, { status: 401 })
    }

    const providedSecret = authHeader.slice(7) // Remove "Bearer "
    const expectedSecret = requireSecret('CHAPA_SECRET_KEY')

    // Timing-safe comparison with length guard
    if (providedSecret.length !== expectedSecret.length) {
      return NextResponse.json({ success: false, message: 'Invalid authorization' }, { status: 401 })
    }

    const providedBuffer = Buffer.from(providedSecret, 'utf-8')
    const expectedBuffer = Buffer.from(expectedSecret, 'utf-8')

    if (!timingSafeEqual(providedBuffer, expectedBuffer)) {
      return NextResponse.json({ success: false, message: 'Invalid authorization' }, { status: 401 })
    }

    // Parse and validate request body
    const body = await request.json()
    const parsed = schema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: 'Invalid request body', errors: parsed.error.issues },
        { status: 400 },
      )
    }

    // Call Chapa API
    const result = await initializePayment(parsed.data)

    if (result.success) {
      return NextResponse.json(result, { status: 200 })
    } else {
      return NextResponse.json(result, { status: 500 })
    }
  } catch (err) {
    console.error('[POST /api/payments/chapa/initialize] Error:', err)
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 },
    )
  }
}
