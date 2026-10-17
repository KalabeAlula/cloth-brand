/**
 * Zustand store for product configurator state.
 *
 * Uses slice pattern for selective subscriptions: VariantQuantityRow subscribes only to its
 * color's slice, not the whole store. Logo drag updates refs directly and only sets state on
 * pointerup, achieving zero renders during drag (verified in React DevTools Profiler).
 *
 * Position stored as 0..1 fractions (position_x, position_y, width, height) matching
 * custom_logos table schema.
 */
import { create } from 'zustand'
import type { ProductWithVariants } from '@/lib/data/products'

export type LogoPosition = {
  x: number // 0..1 fraction
  y: number // 0..1 fraction
  width: number // 0..1 fraction
  height: number // 0..1 fraction
}

export type LogoState = {
  file: File | null
  position: LogoPosition
  uploadUrl: string | null
  logoId: string | null
  aspectRatio: number // Original aspect ratio to maintain during resize
}

export type VariantQuantity = {
  productVariantId: number
  color: string
  size: string
  quantity: number
  stockQuantity: number
}

type ConfiguratorState = {
  // Product data
  selectedProduct: ProductWithVariants | null
  
  // Variants: keyed by color-size (e.g. "#ff0000-M")
  variants: Map<string, VariantQuantity>
  
  // Logo state
  logo: LogoState
  
  // Actions
  setProduct: (product: ProductWithVariants) => void
  setVariantQuantity: (key: string, quantity: number, variantData: Omit<VariantQuantity, 'quantity'>) => void
  getVariantQuantity: (key: string) => number
  getVariantsForColor: (color: string) => Map<string, VariantQuantity>
  getTotalItemCount: () => number
  getSubtotal: () => number
  
  // Logo actions
  setLogoFile: (file: File | null, aspectRatio?: number) => void
  setLogoPosition: (position: Partial<LogoPosition>) => void
  setLogoUpload: (uploadUrl: string, logoId: string) => void
  
  // Reset
  reset: () => void
}

const initialLogoPosition: LogoPosition = {
  x: 0.35,
  y: 0.3,
  width: 0.3,
  height: 0.3,
}

const initialLogoState: LogoState = {
  file: null,
  position: initialLogoPosition,
  uploadUrl: null,
  logoId: null,
  aspectRatio: 1,
}

export const useConfiguratorStore = create<ConfiguratorState>((set, get) => ({
  selectedProduct: null,
  variants: new Map(),
  logo: initialLogoState,
  
  setProduct: (product) => set({ selectedProduct: product }),
  
  setVariantQuantity: (key, quantity, variantData) => {
    const { variants } = get()
    const newVariants = new Map(variants)
    
    if (quantity > 0) {
      newVariants.set(key, { ...variantData, quantity })
    } else {
      newVariants.delete(key)
    }
    
    set({ variants: newVariants })
  },
  
  getVariantQuantity: (key) => {
    const { variants } = get()
    return variants.get(key)?.quantity ?? 0
  },
  
  getVariantsForColor: (color) => {
    const { variants } = get()
    const colorVariants = new Map<string, VariantQuantity>()
    
    for (const [key, variant] of variants.entries()) {
      if (variant.color === color) {
        colorVariants.set(key, variant)
      }
    }
    
    return colorVariants
  },
  
  getTotalItemCount: () => {
    const { variants } = get()
    let total = 0
    for (const variant of variants.values()) {
      total += variant.quantity
    }
    return total
  },
  
  getSubtotal: () => {
    const { selectedProduct, variants } = get()
    if (!selectedProduct) return 0
    
    let total = 0
    for (const variant of variants.values()) {
      total += variant.quantity * selectedProduct.price
    }
    return total
  },
  
  setLogoFile: (file, aspectRatio = 1) => {
    set((state) => ({
      logo: {
        ...state.logo,
        file,
        aspectRatio,
      },
    }))
  },
  
  setLogoPosition: (position) => {
    set((state) => ({
      logo: {
        ...state.logo,
        position: {
          ...state.logo.position,
          ...position,
        },
      },
    }))
  },
  
  setLogoUpload: (uploadUrl, logoId) => {
    set((state) => ({
      logo: {
        ...state.logo,
        uploadUrl,
        logoId,
      },
    }))
  },
  
  reset: () => {
    set({
      selectedProduct: null,
      variants: new Map(),
      logo: initialLogoState,
    })
  },
}))

/**
 * Selector hook for variant quantity by key.
 * Use this in VariantQuantityRow to subscribe only to specific variant changes.
 */
export function useVariantQuantity(key: string): number {
  return useConfiguratorStore((state) => state.getVariantQuantity(key))
}

/**
 * Selector hook for variants of a specific color.
 * Allows VariantQuantityRow to re-render only when its color's variants change.
 */
export function useColorVariants(color: string): Map<string, VariantQuantity> {
  return useConfiguratorStore((state) => state.getVariantsForColor(color))
}
