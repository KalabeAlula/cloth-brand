import { redirect } from 'next/navigation'
import { getVerifiedUser } from '@/lib/supabase/server'
import { getCart } from '@/lib/data/cart'
import { computeOrderTotals } from '@/lib/pricing/order-totals'
import { CheckoutForm } from '@/components/checkout/CheckoutForm'

export default async function CheckoutPage() {
  const user = await getVerifiedUser()

  if (!user) {
    redirect('/login?next=/checkout')
  }

  const cartItems = await getCart(user.id)

  if (cartItems.length === 0) {
    redirect('/cart')
  }

  // Compute order totals
  const lines = cartItems.map((item) => ({
    unitPrice: item.product.price,
    quantity: item.quantity,
  }))

  const totals = computeOrderTotals(lines, 'chapa')

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-8 font-heading text-3xl font-bold text-on-surface">Checkout</h1>
        <CheckoutForm cart={cartItems} user={user} totals={totals} />
      </div>
    </div>
  )
}
