/**
 * Product display card with selection summary.
 *
 * Shows product image, name, description, price. Displays selected variant count and subtotal.
 * React.memo to prevent re-renders during logo drag.
 */
'use client'

import { memo } from 'react'
import Image from 'next/image'
import { useConfiguratorStore } from '@/store/configurator'

function formatPrice(price: number): string {
  return `${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`
}

function ProductConfigureCardComponent() {
  const product = useConfiguratorStore((state) => state.selectedProduct)
  const totalItems = useConfiguratorStore((state) => state.getTotalItemCount())
  const subtotal = useConfiguratorStore((state) => state.getSubtotal())
  
  if (!product) {
    return (
      <div className="bg-surface rounded-lg shadow-[var(--shadow-e2)] p-8 text-center">
        <p className="text-grey-600">Loading product...</p>
      </div>
    )
  }
  
  return (
    <div className="bg-surface rounded-lg shadow-[var(--shadow-e2)] overflow-hidden">
      <div className="aspect-square relative bg-grey-100">
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover"
          priority
        />
      </div>
      
      <div className="p-6">
        <h1 className="font-display text-3xl font-bold text-on-surface mb-2">
          {product.name}
        </h1>
        
        <p className="text-grey-600 mb-4">
          {product.description}
        </p>
        
        <div className="flex items-baseline gap-2 mb-6">
          <span className="spec text-2xl font-bold text-primary">
            {formatPrice(product.price)}
          </span>
          <span className="text-sm text-grey-500">per item</span>
        </div>
        
        {/* Selection summary */}
        <div className="border-t border-grey-200 pt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-grey-600">Total items:</span>
            <span className="spec font-semibold text-on-surface">
              {totalItems}
            </span>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-grey-600">Subtotal:</span>
            <span className="spec text-lg font-bold text-primary">
              {formatPrice(subtotal)}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

export const ProductConfigureCard = memo(ProductConfigureCardComponent)
