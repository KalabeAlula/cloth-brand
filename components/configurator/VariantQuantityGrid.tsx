/**
 * Variant selection grid — color × size with quantity steppers.
 *
 * Maps over product.colors × product.sizes. Renders VariantQuantityRow per color (React.memo).
 * Each row shows color swatch and size steppers.
 */
'use client'

import { useConfiguratorStore } from '@/store/configurator'
import { VariantQuantityRow } from './VariantQuantityRow'

export function VariantQuantityGrid() {
  const product = useConfiguratorStore((state) => state.selectedProduct)
  
  if (!product) {
    return null
  }
  
  return (
    <div className="bg-surface rounded-lg shadow-[var(--shadow-e2)] p-6">
      <h2 className="font-display text-2xl font-bold text-on-surface mb-4">
        Select Variants
      </h2>
      
      {/* Size headers */}
      <div className="grid gap-2 mb-4" style={{ gridTemplateColumns: '100px 1fr' }}>
        <div className="text-sm font-semibold text-grey-600">Color</div>
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${product.sizes.length}, 1fr)` }}>
          {product.sizes.map((size) => (
            <div key={size} className="text-center text-sm font-semibold text-grey-600">
              {size}
            </div>
          ))}
        </div>
      </div>
      
      {/* Variant rows by color */}
      <div className="space-y-3">
        {product.colors.map((color) => (
          <VariantQuantityRow
            key={color}
            color={color}
            sizes={product.sizes}
            variants={product.variants}
            productPrice={product.price}
          />
        ))}
      </div>
    </div>
  )
}
