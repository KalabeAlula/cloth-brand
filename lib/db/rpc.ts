/**
 * Typed call sites for the Postgres RPCs.
 *
 * The point of `create_order_with_items` is that the client cannot state what it is paying for, so
 * this wrapper deliberately has no way to pass a price, a name, a colour or a size — only ids and a
 * quantity. If you find yourself adding a `price` field here, the fix is in the SQL, not here.
 */
import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Json, PaymentMethod } from '@/lib/db/types'

export type OrderLineInput = {
  productId: number
  productVariantId: number
  quantity: number
}

export type OrderLineResult = {
  name: string
  price: number
  quantity: number
  color: string | null
  size: string | null
  product_id: number
  product_variant_id: number
}

export type CreateOrderResult = {
  order_id: string
  replayed: boolean
  subtotal: number
  charged_amount: number
  remaining_balance: number
  total_items: number
  is_large_order: boolean
  payment_status: string
  payment_method: PaymentMethod
  tx_ref: string
  lines: OrderLineResult[]
}

/** A replayed tx_ref returns a different shape (no money recompute), so keep it separate. */
export type ReplayedOrderResult = {
  order_id: string
  replayed: true
  lines: OrderLineResult[]
  order: Record<string, unknown>
}

/** What the RPC actually returns, before this file normalises it into one shape. */
type RawOrderResponse = (CreateOrderResult & { replayed: false }) | ReplayedOrderResult

export type OrderRpcErrorCode =
  | 'no_session'
  | 'validation'
  | 'stock'
  | 'conflict'
  | 'unavailable'
  | 'unknown'

export type StockShortfall = { variant_id: number; requested: number; available: number }

export class OrderRpcError extends Error {
  readonly code: OrderRpcErrorCode
  readonly sqlstate: string
  readonly shortfalls: StockShortfall[]

  constructor(opts: {
    message: string
    code: OrderRpcErrorCode
    sqlstate: string
    shortfalls?: StockShortfall[]
  }) {
    super(opts.message)
    this.name = 'OrderRpcError'
    this.code = opts.code
    this.sqlstate = opts.sqlstate
    this.shortfalls = opts.shortfalls ?? []
  }
}

/**
 * Postgres SQLSTATE → what the UI does.
 *
 * The RPC raises with `USING ERRCODE = ...` precisely so this mapping is on a code rather than a
 * substring of a message, which is the kind of thing that silently breaks when someone reword an
 * error. PostgREST surfaces the code in `error.code`.
 */
function classify(sqlstate: string): OrderRpcErrorCode {
  if (sqlstate === '28000') return 'no_session'
  if (sqlstate === '22023') return 'stock'
  if (sqlstate === '23505' || sqlstate === '40001') return 'conflict'
  if (sqlstate.startsWith('P00')) return 'validation'
  if (sqlstate === '57P01' || sqlstate === '53300' || sqlstate === '53200') return 'unavailable'
  return 'unknown'
}

function parseShortfalls(detail: string | null | undefined): StockShortfall[] {
  if (!detail) return []
  try {
    const parsed = JSON.parse(detail)
    return Array.isArray(parsed) ? (parsed as StockShortfall[]) : []
  } catch {
    return []
  }
}

export async function createOrderWithItems(
  supabase: SupabaseClient<Database>,
  input: {
    txRef: string
    email: string
    fullName: string
    shippingAddress: string
    paymentMethod: PaymentMethod
    lines: OrderLineInput[]
    telebirrTxRef?: string | null
    logoId?: string | null
  },
): Promise<CreateOrderResult> {
  const { data, error } = await supabase.rpc('create_order_with_items', {
    p_tx_ref: input.txRef,
    p_email: input.email,
    p_full_name: input.fullName,
    p_shipping_address: input.shippingAddress,
    p_payment_method: input.paymentMethod,
    p_tele_birr_tx_ref: input.telebirrTxRef ?? null,
    p_logo_id: input.logoId ?? null,
    p_items: input.lines.map((line) => ({
      product_id: line.productId,
      product_variant_id: line.productVariantId,
      quantity: line.quantity,
    })) as unknown as Json,
  })

  if (error) {
    const sqlstate = error.code ?? '00000'
    throw new OrderRpcError({
      message:
        sqlstate === '22023'
          ? 'One or more variants do not have enough stock for that quantity.'
          : error.message,
      code: classify(sqlstate),
      sqlstate,
      shortfalls: parseShortfalls(error.details),
    })
  }

  const result = data as unknown as RawOrderResponse

  // A replay is success, not an error: the order exists and belongs to this tx_ref. The caller shows
  // the same confirmation, and Chapa's retry loop stops being a duplicate charge.
  if (result.replayed) {
    const existing = result.order as {
      total_price?: number
      remaining_balance?: number
      total_items?: number
      is_large_order?: boolean
      payment_status?: string
      payment_method?: string
      chapa_tx_ref?: string
    }

    const subtotal = Number(existing.total_price ?? 0)
    const isLarge = existing.is_large_order === true

    return {
      order_id: result.order_id,
      replayed: true,
      subtotal,
      charged_amount: isLarge ? Math.round(subtotal * 50) / 100 : subtotal,
      remaining_balance: Number(existing.remaining_balance ?? 0),
      total_items: Number(existing.total_items ?? 0),
      is_large_order: isLarge,
      payment_status: existing.payment_status ?? 'pending',
      payment_method: (existing.payment_method === 'telebirr' ? 'telebirr' : 'chapa') as PaymentMethod,
      tx_ref: existing.chapa_tx_ref ?? input.txRef,
      lines: result.lines,
    }
  }

  return result
}
