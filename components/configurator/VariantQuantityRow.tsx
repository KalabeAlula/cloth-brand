/**
 * Single color row in variant grid — React.memo with color prop.
 *
 * Subscribes only to store.variants for this color via variantKey selector.
 * Renders Stepper per size with onPointerDown long-press repeat and optimistic updates.
 */
'use client'

import { memo, useCallback } from 'react'
import { useConfiguratorStore } from '@/store/configurator'
import { variantKey } from '@/lib/db/normalizers'
import { Stepper } from './Stepper'

type Props = {
  color: string
  sizes: string[]
  variants: Array<{ id: number; color: string; size: string; stockQuantity: number }>
  productPrice: number
}

function VariantQuantityRowComponent({ color, sizes, variants }: Props) {
  const setVariantQuantity = useConfiguratorStore((state) => state.setVariantQuantity)
  const getVariantQuantity = useConfiguratorStore((state) => state.getVariantQuantity)
  
  const handleQuantityChange = useCallback(
    (size: string, newQuantity: number) => {
      const key = variantKey(color, size)
      const variant = variants.find((v) => v.color === color && v.size === size)
      
      if (!variant) {
        console.warn(`[VariantQuantityRow] No variant found for ${color} ${size}`)
        return
      }
      
      // Clamp to stock
      const clamped = Math.max(0, Math.min(newQuantity, variant.stockQuantity))
      
      setVariantQuantity(key, clamped, {
        productVariantId: variant.id,
        color: variant.color,
        size: variant.size,
        stockQuantity: variant.stockQuantity,
      })
    },
    [color, variants, setVariantQuantity],
  )
  
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: '100px 1fr' }}>
      {/* Color swatch */}
      <div className="flex items-center gap-2">
        <div
          className="w-8 h-8 rounded-full border-2 border-grey-300 flex-shrink-0"
          style={{ backgroundColor: color }}
          title={color}
        />
      </div>
      
      {/* Size steppers */}
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${sizes.length}, 1fr)` }}>
        {sizes.map((size) => {
          const key = variantKey(color, size)
          const quantity = getVariantQuantity(key)
          const variant = variants.find((v) => v.color === color && v.size === size)
          const stock = variant?.stockQuantity ?? 0
          const disabled = stock === 0
          
          return (
            <Stepper
              key={key}
              value={quantity}
              min={0}
              max={stock}
              disabled={disabled}
              onChange={(newValue) => handleQuantityChange(size, newValue)}
            />
          )
        })}
      </div>
    </div>
  )
}

export const VariantQuantityRow = memo(VariantQuantityRowComponent)
