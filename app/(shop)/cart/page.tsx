import { getVerifiedUser } from '@/lib/supabase/server'
import { getCart } from '@/lib/data/cart'
import { CartForm } from '@/components/cart/CartForm'
import { Icon } from '@/components/ui/icons'
import { Button } from '@/components/ui/Button'
import Link from 'next/link'

export default async function CartPage() {
  const user = await getVerifiedUser()

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <Icon name="shopping_cart_outlined" className="mx-auto mb-6 h-16 w-16 text-grey-400" />
          <h1 className="mb-4 font-heading text-3xl font-bold text-on-surface">
            Sign in to save your cart
          </h1>
          <p className="mb-8 text-grey-600">
            Create an account or sign in to save items and checkout
          </p>
          <div className="flex justify-center gap-4">
            <Link href="/login?next=/cart">
              <Button variant="elevated">Sign In</Button>
            </Link>
            <Link href="/signup?next=/cart">
              <Button variant="outlined">Sign Up</Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const cartItems = await getCart(user.id)

  if (cartItems.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <Icon name="shopping_cart_outlined" className="mx-auto mb-6 h-16 w-16 text-grey-400" />
          <h1 className="mb-4 font-heading text-3xl font-bold text-on-surface">
            Your cart is empty
          </h1>
          <p className="mb-8 text-grey-600">
            Add some items from our products to get started
          </p>
          <Link href="/products">
            <Button variant="elevated">Continue Shopping</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="mb-8 font-heading text-3xl font-bold text-on-surface">Shopping Cart</h1>
      <CartForm initialItems={cartItems} />
    </div>
  )
}
