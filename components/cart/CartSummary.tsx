'use client'

import Link from 'next/link'
import { type CartItemWithProduct } from '@/lib/data/cart'
import { Price } from '@/components/ui/Price'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/icons'

export function CartSummary({ items }: { items: CartItemWithProduct[] }) {
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.product.price, 0)
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <div className="rounded-[var(--radius-card)] border border-grey-200 bg-surface p-6 shadow-[var(--shadow-e1)]">
      <h2 className="mb-4 font-heading text-xl font-bold text-on-surface">Order Summary</h2>

      <div className="space-y-3 border-b border-grey-200 pb-4">
        <div className="flex justify-between text-sm">
          <span className="text-grey-600">Items ({totalItems})</span>
          <Price amount={subtotal} className="text-sm text-on-surface" />
        </div>
      </div>

      <div className="mt-4 flex justify-between border-b border-grey-200 pb-4">
        <span className="font-body text-lg font-semibold text-on-surface">Subtotal</span>
        <Price amount={subtotal} className="text-lg" />
      </div>

      {totalItems > 50 && (
        <div className="mt-4 rounded-md bg-accent/10 p-3 text-sm text-grey-700">
          <p className="font-semibold">Large Order Deposit</p>
          <p className="mt-1 text-xs">
            Orders over 50 items require a 50% deposit. Remaining balance due at delivery.
          </p>
        </div>
      )}

      <Link href="/checkout" className="mt-6 block">
        <Button variant="elevated" className="w-full" disabled={items.length === 0}>
          <Icon name="arrow_forward" className="h-5 w-5" />
          Proceed to Checkout
        </Button>
      </Link>

      <Link href="/products" className="mt-4 block">
        <Button variant="text" className="w-full">
          Continue Shopping
        </Button>
      </Link>
    </div>
  )
}
