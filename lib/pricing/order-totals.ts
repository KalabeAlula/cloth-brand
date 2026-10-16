/**
 * The money rules, in exactly one place.
 *
 * In the Flutter app this was computed twice from different inputs — `checkout_page.dart:167-169`
 * decided what to charge from the in-memory cart, and `orderView.createOrder:66-83` recomputed
 * `is_large_order` and `remaining_balance` from `order.items` on the way in. Two derivations of one
 * rule is how a 60-unit order ends up charged 50% but recorded fully paid.
 *
 * `create_order_with_items` reimplements this in SQL because the RPC must not trust a number the
 * client computed. Both are kept deliberately small and side-effect-free. No test runner is wired up
 * yet — the eight-case table at the bottom of `supabase/migrations/0001_create_order_with_items.sql`
 * is the current check, and it must pass in the SQL Editor before this file is trusted in the UI.
 */

/** Orders above this line-item count settle as a deposit, not in full. */
export const LARGE_ORDER_THRESHOLD = 50

/** Fraction charged up-front on a large order. */
export const DEPOSIT_RATE = 0.5

export type MoneyLine = {
  unitPrice: number
  quantity: number
}

export type OrderTotals = {
  subtotal: number
  totalItems: number
  isLargeOrder: boolean
  /** What the payment provider is asked for right now. */
  chargedAmount: number
  /** What is still owed at delivery. Zero unless this is a large order. */
  remainingBalance: number
  paymentStatus: PaymentStatusFor
}

export type PaymentStatusFor = 'pending' | 'partial' | 'pending_manual'

/** Round to pesa (2dp) once, at the boundary — never mid-calculation. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function computeOrderTotals(
  lines: readonly MoneyLine[],
  method: 'chapa' | 'telebirr',
): OrderTotals {
  // Rounded per line then summed, matching the RPC exactly — `round(sum)` and `sum(round)` diverge
  // by a pesa on any product whose `price` holds more than two decimals.
  const subtotal = roundMoney(
    lines.reduce((sum, line) => sum + roundMoney(line.unitPrice * line.quantity), 0),
  )
  const totalItems = lines.reduce((sum, line) => sum + line.quantity, 0)
  const isLargeOrder = totalItems > LARGE_ORDER_THRESHOLD

  // Telebirr settles by manual transfer, so nothing is verified here regardless of order size.
  const paymentStatus: PaymentStatusFor =
    method === 'telebirr' ? 'pending_manual' : isLargeOrder ? 'partial' : 'pending'

  const chargedAmount = isLargeOrder ? roundMoney(subtotal * DEPOSIT_RATE) : subtotal
  const remainingBalance = isLargeOrder ? roundMoney(subtotal - chargedAmount) : 0

  return { subtotal, totalItems, isLargeOrder, chargedAmount, remainingBalance, paymentStatus }
}

/**
 * What the terminal writers (webhook, verify polling) must set.
 *
 * Bug being fixed: `chapa-webhook/index.ts:52-54` and `payment_verification_service.dart:314` both
 * wrote `'completed'` unconditionally, so a large order that paid half flipped to fully paid and
 * `remaining_balance` became a lie. A partial payment stays `'partial'` forever until the balance is
 * actually collected.
 */
export function paymentStatusAfterVerification(
  wasLargeOrder: boolean,
  amountVerified: number,
  subtotal: number,
): 'partial' | 'completed' {
  if (!wasLargeOrder) return 'completed'
  return amountVerified >= subtotal ? 'completed' : 'partial'
}

/**
 * Stock guard shared by the UI and the RPC. Returns the lines that can't be filled, so the existing
 * "insufficient stock — Contact Us" dialog has something concrete to show.
 *
 * Note the RPC *validates* stock but does not decrement it — that belongs to the deferred admin pass
 * (plan §12). Nothing here should silently start decrementing.
 */
export function findStockShortfalls(
  lines: readonly { variantId: number | null; quantity: number }[],
  stockByVariant: ReadonlyMap<number, number>,
): { variantId: number | null; requested: number; available: number }[] {
  const requestedByVariant = new Map<number, number>()
  for (const line of lines) {
    if (line.variantId === null) continue
    requestedByVariant.set(
      line.variantId,
      (requestedByVariant.get(line.variantId) ?? 0) + line.quantity,
    )
  }

  const shortfalls: { variantId: number | null; requested: number; available: number }[] = []
  for (const [variantId, requested] of requestedByVariant) {
    const available = stockByVariant.get(variantId) ?? 0
    if (requested > available) shortfalls.push({ variantId, requested, available })
  }
  return shortfalls
}
