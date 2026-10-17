'use client'

import { useOptimistic, useTransition, useRef, useCallback, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { type CartItemWithProduct } from '@/lib/data/cart'
import { updateCartItem, removeCartItem } from '@/lib/actions/cart'
import { Stepper } from '@/components/ui/Stepper'
import { Price } from '@/components/ui/Price'
import { Icon } from '@/components/ui/icons'
import { CartSummary } from './CartSummary'
import clsx from 'clsx'

type CartAction =
  | { type: 'update'; cartItemId: number; quantity: number }
  | { type: 'remove'; cartItemId: number }

function reducer(state: CartItemWithProduct[], action: CartAction): CartItemWithProduct[] {
  switch (action.type) {
    case 'update':
      return state.map((item) =>
        item.id === action.cartItemId ? { ...item, quantity: action.quantity } : item,
      )
    case 'remove':
      return state.filter((item) => item.id !== action.cartItemId)
    default:
      return state
  }
}

export function CartForm({ initialItems }: { initialItems: CartItemWithProduct[] }) {
  const router = useRouter()
  const [optimisticItems, updateOptimisticItems] = useOptimistic(initialItems, reducer)
  const [isPending, startTransition] = useTransition()
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Cleanup: cancel debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
    }
  }, [])

  const handleQuantityChange = useCallback(
    (cartItemId: number, quantity: number) => {
      // Optimistic update
      updateOptimisticItems({ type: 'update', cartItemId, quantity })

      // Debounce server action
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
      debounceTimer.current = setTimeout(() => {
        startTransition(async () => {
          const result = await updateCartItem(cartItemId, quantity)
          if (!result.success) {
            console.error('Failed to update cart:', result.error)
          }
          router.refresh()
        })
      }, 300)
    },
    [router, updateOptimisticItems],
  )

  const handleRemove = useCallback(
    (cartItemId: number) => {
      // Optimistic update
      updateOptimisticItems({ type: 'remove', cartItemId })

      startTransition(async () => {
        const result = await removeCartItem(cartItemId)
        if (!result.success) {
          console.error('Failed to remove item:', result.error)
        }
        router.refresh()
      })
    },
    [router, updateOptimisticItems],
  )

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <div className="flex flex-col gap-4">
          {optimisticItems.map((item) => {
            const stockQuantity = item.variant?.stockQuantity ?? 100
            const lineTotal = item.quantity * item.product.price

            return (
              <div
                key={item.id}
                className={clsx(
                  'flex gap-4 rounded-[var(--radius-card)] border border-grey-200 bg-surface p-4',
                  'shadow-[var(--shadow-e1)] transition-opacity',
                  isPending && 'opacity-50',
                )}
              >
                {/* Product Image */}
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-md bg-grey-100">
                  {item.product.imageUrl ? (
                    <Image
                      src={item.product.imageUrl}
                      alt={item.product.name}
                      fill
                      className="object-cover"
                      sizes="96px"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Icon name="shopping_bag_outlined" className="text-grey-400" />
                    </div>
                  )}
                </div>

                {/* Product Details */}
                <div className="flex flex-1 flex-col gap-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-body text-base font-semibold text-on-surface">
                        {item.product.name}
                      </h3>
                      <div className="mt-1 flex items-center gap-2 text-sm text-grey-600">
                        {item.variant && (
                          <>
                            {/* Color Swatch */}
                            <div className="flex items-center gap-1">
                              <div
                                className="h-4 w-4 rounded-full border border-grey-300"
                                style={{ backgroundColor: item.variant.color }}
                                aria-label={`Color: ${item.variant.color}`}
                              />
                              <span className="capitalize">{item.variant.color}</span>
                            </div>
                            {/* Size Badge */}
                            <span className="rounded bg-grey-100 px-2 py-0.5 text-xs font-medium">
                              {item.variant.size}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Remove Button */}
                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      className="text-grey-500 transition-colors hover:text-error"
                      aria-label="Remove item"
                    >
                      <Icon name="close" />
                    </button>
                  </div>

                  {/* Quantity and Price */}
                  <div className="flex items-center justify-between">
                    <Stepper
                      value={item.quantity}
                      onChange={(quantity) => handleQuantityChange(item.id, quantity)}
                      min={1}
                      max={stockQuantity}
                      label={`Quantity for ${item.product.name}`}
                    />

                    <div className="text-right">
                      <Price amount={lineTotal} className="text-lg" />
                      {item.quantity > 1 && (
                        <p className="text-xs text-grey-600">
                          <Price amount={item.product.price} className="text-xs" /> each
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Stock Warning */}
                  {item.quantity >= stockQuantity && (
                    <p className="text-xs text-accent-plain">
                      Maximum available: {stockQuantity} units
                    </p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Cart Summary */}
      <div className="lg:col-span-1">
        <CartSummary items={optimisticItems} />
      </div>
    </div>
  )
}
