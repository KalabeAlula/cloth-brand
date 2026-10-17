/**
 * Add to Cart button for configurator.
 *
 * Reads store.variants, validates >0 items selected, calls addConfiguredToCart server action
 * with all selected variants and logo_id if present.
 */
'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useConfiguratorStore } from '@/store/configurator'
import { Button } from '@/components/ui/Button'
import { addConfiguredToCart } from './actions'

export function AddToCartButton() {
  const router = useRouter()
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  
  const selectedProduct = useConfiguratorStore((state) => state.selectedProduct)
  const variants = useConfiguratorStore((state) => state.variants)
  const logoId = useConfiguratorStore((state) => state.logo.logoId)
  const totalItems = useConfiguratorStore((state) => state.getTotalItemCount())
  
  const handleAddToCart = useCallback(async () => {
    if (totalItems === 0) {
      setError('Please select at least one variant')
      return
    }
    
    if (!selectedProduct) {
      setError('Product not loaded')
      return
    }
    
    setAdding(true)
    setError(null)
    setSuccess(false)
    
    try {
      // Convert variants Map to array
      const variantsArray = Array.from(variants.values()).map((v) => ({
        productId: selectedProduct.id,
        variantId: v.productVariantId,
        quantity: v.quantity,
      }))
      
      const result = await addConfiguredToCart(variantsArray, logoId)
      
      if (result.success) {
        setSuccess(true)
        // Redirect to cart after short delay
        setTimeout(() => {
          router.push('/cart')
        }, 1000)
      } else {
        setError(result.error ?? 'Failed to add to cart')
      }
    } catch (err) {
      console.error('[AddToCartButton] Error:', err)
      setError('Unexpected error occurred')
    } finally {
      setAdding(false)
    }
  }, [totalItems, selectedProduct, variants, logoId, router])
  
  const disabled = totalItems === 0 || adding || success
  
  return (
    <div className="bg-surface rounded-lg shadow-[var(--shadow-e2)] p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm text-grey-600 mb-1">
            {totalItems === 0
              ? 'Select variants to continue'
              : `${totalItems} item${totalItems === 1 ? '' : 's'} selected`}
          </p>
          {logoId && (
            <p className="text-xs text-success">Custom logo will be applied</p>
          )}
        </div>
        
        <Button
          variant="accent"
          size="lg"
          onClick={handleAddToCart}
          disabled={disabled}
        >
          {adding ? 'Adding...' : success ? 'Added ✓' : 'Add to Cart'}
        </Button>
      </div>
      
      {error && (
        <p className="text-sm text-danger mt-2">{error}</p>
      )}
      
      {success && (
        <p className="text-sm text-success mt-2">
          Added to cart! Redirecting...
        </p>
      )}
    </div>
  )
}
