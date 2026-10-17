/**
 * Product configurator shell — client component.
 *
 * Accepts product data as prop (fetched server-side). Initializes Zustand store on mount.
 * Renders ProductConfigureCard + VariantQuantityGrid + LogoCanvas.
 */
'use client'

import { useEffect } from 'react'
import { useConfiguratorStore } from '@/store/configurator'
import type { ProductWithVariants } from '@/lib/data/products'
import { ProductConfigureCard } from './ProductConfigureCard'
import { VariantQuantityGrid } from './VariantQuantityGrid'
import { LogoUploadSection } from './LogoUploadSection'

type Props = {
  product: ProductWithVariants
}

export function Configurator({ product }: Props) {
  const setProduct = useConfiguratorStore((state) => state.setProduct)
  const reset = useConfiguratorStore((state) => state.reset)
  
  useEffect(() => {
    setProduct(product)
    
    // Reset on unmount
    return () => {
      reset()
    }
  }, [product, setProduct, reset])
  
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Product card */}
        <div>
          <ProductConfigureCard />
        </div>
        
        {/* Right: Configuration */}
        <div className="space-y-6">
          <VariantQuantityGrid />
          <LogoUploadSection />
        </div>
      </div>
    </div>
  )
}
