/**
 * Server-side data access for orders.
 *
 * All reads are wrapped in React.cache(). Order creation delegates to the RPC wrapper
 * which handles the atomic order + items + payment intent transaction.
 */
import 'server-only'
import { cache } from 'react'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { createOrderWithItems, type OrderLineInput, type CreateOrderResult } from '@/lib/db/rpc'
import { normalizeVariantColor } from '@/lib/db/normalizers'
import type { Order, OrderItem, PaymentMethod } from '@/lib/db/types'

export type OrderWithItems = Order & {
  items: Array<
    OrderItem & {
      parsedColor: string
      parsedSize: string
    }
  >
}

/**
 * Create a new order by calling the RPC wrapper.
 * This is the only write path for orders — never insert directly.
 */
export async function createOrder(input: {
  txRef: string
  email: string
  fullName: string
  shippingAddress: string
  paymentMethod: PaymentMethod
  lines: OrderLineInput[]
  telebirrTxRef?: string | null
  logoId?: string | null
}): Promise<CreateOrderResult> {
  const supabase = await createSupabaseServerClient()
  return createOrderWithItems(supabase, input)
}

/**
 * Fetch a single order by ID with all its items.
 * Parses color and size from order_items into normalized form.
 */
export const getOrderById = cache(async (orderId: string): Promise<OrderWithItems | null> => {
  const supabase = await createSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return null
  }

  const { data: order, error } = await supabase
    .from('orders')
    .select(
      `
      *,
      items:order_items(*)
    `,
    )
    .eq('id', orderId)
    .eq('user_id', user.id)
    .single()

  if (error || !order) {
    console.error('[getOrderById] Database error:', error)
    return null
  }

  const items = Array.isArray(order.items) ? order.items : []

  return {
    ...order,
    items: items.map((item) => ({
      ...item,
      parsedColor: normalizeVariantColor(item.color),
      parsedSize: item.size ?? 'N/A',
    })),
  }
})

/**
 * Fetch all orders for the current user, most recent first.
 * Does not include order_items — use getOrderById for full details.
 */
export const getUserOrders = cache(async (userId: string): Promise<Order[]> => {
  const supabase = await createSupabaseServerClient()

  const { data: orders, error } = await supabase
    .from('orders')
    .select('*')
    .eq('user_id', userId)
    .order('order_date', { ascending: false })

  if (error) {
    console.error('[getUserOrders] Database error:', error)
    return []
  }

  return orders ?? []
})

/**
 * Fetch orders with their items for display on order history page.
 */
export const getUserOrdersWithItems = cache(
  async (userId: string): Promise<OrderWithItems[]> => {
    const supabase = await createSupabaseServerClient()

    const { data: orders, error } = await supabase
      .from('orders')
      .select(
        `
      *,
      items:order_items(*)
    `,
      )
      .eq('user_id', userId)
      .order('order_date', { ascending: false })

    if (error) {
      console.error('[getUserOrdersWithItems] Database error:', error)
      return []
    }

    if (!orders) return []

    return orders.map((order) => {
      const items = Array.isArray(order.items) ? order.items : []

      return {
        ...order,
        items: items.map((item) => ({
          ...item,
          parsedColor: normalizeVariantColor(item.color),
          parsedSize: item.size ?? 'N/A',
        })),
      }
    })
  },
)

/**
 * Fetch all orders across all users for admin management.
 */
export const getAllOrders = cache(async (): Promise<OrderWithItems[]> => {
  const supabase = await createSupabaseServerClient()

  const { data: orders, error } = await supabase
    .from('orders')
    .select(
      `
      *,
      items:order_items(*)
    `,
    )
    .order('order_date', { ascending: false })

  if (error || !orders) {
    if (error) console.error('[getAllOrders] Database error:', error)
    return []
  }

  return orders.map((order) => {
    const items = Array.isArray(order.items) ? order.items : []

    return {
      ...order,
      items: items.map((item) => ({
        ...item,
        parsedColor: normalizeVariantColor(item.color),
        parsedSize: item.size ?? 'N/A',
      })),
    }
  })
})

