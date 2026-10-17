'use server'

import { createSupabaseServerClient } from '@/lib/supabase/server'
import { createOrder } from '@/lib/data/orders'
import { getCart } from '@/lib/data/cart'
import { initializePayment } from '@/lib/payments/chapa'
import { OrderRpcError } from '@/lib/db/rpc'
import { siteUrl } from '@/lib/env'
import { z } from 'zod'

const checkoutSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(10),
  shippingAddress: z.string().min(10),
  paymentMethod: z.enum(['chapa', 'telebirr']),
  telebirrTxRef: z.string().optional(),
  txRef: z.string(),
})

export async function createOrderAction(formData: FormData): Promise<{
  success: boolean
  checkoutUrl?: string
  orderId?: string
  manual?: boolean
  error?: string
  shortfalls?: Array<{ variant_id: number; requested: number; available: number }>
}> {
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { success: false, error: 'Not authenticated' }
  }

  const parsed = checkoutSchema.safeParse({
    fullName: formData.get('fullName'),
    email: formData.get('email'),
    phone: formData.get('phone'),
    shippingAddress: formData.get('shippingAddress'),
    paymentMethod: formData.get('paymentMethod'),
    telebirrTxRef: formData.get('telebirrTxRef'),
    txRef: formData.get('txRef'),
  })

  if (!parsed.success) {
    return { success: false, error: 'Invalid form data' }
  }

  const { fullName, email, shippingAddress, paymentMethod, telebirrTxRef, txRef } = parsed.data

  // Fetch cart
  const cart = await getCart(user.id)
  if (cart.length === 0) {
    return { success: false, error: 'Cart is empty' }
  }

  // Build order lines - filter out items without variants
  const lines = cart
    .filter((item) => item.product_variant_id !== null)
    .map((item) => ({
      productId: item.product_id,
      productVariantId: item.product_variant_id as number,
      quantity: item.quantity,
    }))

  if (lines.length === 0) {
    return { success: false, error: 'Cart contains invalid items' }
  }

  // Get logoId from formData if present (for future enhancement)
  const logoId = formData.get('logoId') as string | null

  try {
    // Create order via RPC
    const result = await createOrder({
      txRef,
      email,
      fullName,
      shippingAddress,
      paymentMethod,
      lines,
      telebirrTxRef: paymentMethod === 'telebirr' ? telebirrTxRef : null,
      logoId,
    })

    // If Chapa, initialize payment
    if (paymentMethod === 'chapa') {
      const [firstName, ...lastNameParts] = fullName.split(' ')
      const lastName = lastNameParts.join(' ') || firstName

      const chapaResult = await initializePayment({
        amount: result.charged_amount,
        currency: 'ETB',
        email,
        first_name: firstName,
        last_name: lastName,
        tx_ref: txRef,
        callback_url: `${siteUrl()}/checkout/success?orderId=${result.order_id}`,
      })

      if (!chapaResult.success) {
        return {
          success: false,
          error: chapaResult.error || 'Payment initialization failed',
        }
      }

      return {
        success: true,
        checkoutUrl: chapaResult.data?.checkout_url,
      }
    }

    // If Telebirr manual, return order ID
    return {
      success: true,
      orderId: result.order_id,
      manual: true,
    }
  } catch (err) {
    if (err instanceof OrderRpcError && err.code === 'stock') {
      return {
        success: false,
        error: err.message,
        shortfalls: err.shortfalls,
      }
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Order creation failed',
    }
  }
}
