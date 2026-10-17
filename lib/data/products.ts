/**
 * Server-side data access for products.
 *
 * All functions are wrapped in React.cache() so the same query within a render
 * deduplicates to one database round-trip.
 */
import 'server-only'
import { cache } from 'react'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import {
  parseSizes,
  sortSizes,
  parseAvailableColors,
  sortColors,
  type NormalizedProduct,
} from '@/lib/db/normalizers'
import type { Product } from '@/lib/db/types'

export type ProductWithVariants = NormalizedProduct & {
  variants: Array<{
    id: number
    color: string
    size: string
    stockQuantity: number
  }>
}

/**
 * Fetch all products, optionally filtered by category and active status.
 * Returns normalized products with parsed sizes and colors.
 */
export const getProducts = cache(
  async (
    categoryId?: number,
    isActive: boolean = true,
  ): Promise<NormalizedProduct[]> => {
    const supabase = await createSupabaseServerClient()

    let query = supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false })

    if (categoryId !== undefined) {
      query = query.eq('category_id', categoryId)
    }

    query = query.eq('is_active', isActive)

    const { data: products, error } = await query

    if (error) {
      console.error('[getProducts] Database error:', error)
      return []
    }

    if (!products || products.length === 0) {
      return []
    }

    // Fetch color mappings for name resolution
    const { data: colorMappings } = await supabase
      .from('color_mappings')
      .select('color_name, color_value')

    const colorMap = colorMappings?.reduce(
      (acc, cm) => {
        const hex = `#${(cm.color_value & 0x00ffffff).toString(16).padStart(6, '0')}`
        acc[cm.color_name.toLowerCase()] = hex
        return acc
      },
      {} as Record<string, string>,
    ) ?? {}

    return products.map((p) => normalizeProduct(p, colorMap))
  },
)

/**
 * Fetch all products with their variants, optionally filtered by category.
 */
export const getProductsWithVariants = cache(
  async (
    categoryId?: number,
    isActive: boolean = true,
  ): Promise<ProductWithVariants[]> => {
    const supabase = await createSupabaseServerClient()

    let query = supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false })

    if (categoryId !== undefined) {
      query = query.eq('category_id', categoryId)
    }

    query = query.eq('is_active', isActive)

    const { data: products, error } = await query

    if (error || !products || products.length === 0) {
      return []
    }

    // Fetch color mappings
    const { data: colorMappings } = await supabase
      .from('color_mappings')
      .select('color_name, color_value')

    const colorMap =
      colorMappings?.reduce(
        (acc, cm) => {
          const hex = `#${(cm.color_value & 0x00ffffff).toString(16).padStart(6, '0')}`
          acc[cm.color_name.toLowerCase()] = hex
          return acc
        },
        {} as Record<string, string>,
      ) ?? {}

    // Fetch all variants for these products
    const productIds = products.map((p) => p.id)
    const { data: allVariants } = await supabase
      .from('product_variants')
      .select('*')
      .in('product_id', productIds)

    const variantsByProductId = (allVariants ?? []).reduce(
      (acc, v) => {
        if (!v.product_id) return acc
        if (!acc[v.product_id]) acc[v.product_id] = []
        acc[v.product_id].push({
          id: v.id,
          color: v.color,
          size: v.size,
          stockQuantity: v.stock_quantity,
        })
        return acc
      },
      {} as Record<
        number,
        Array<{ id: number; color: string; size: string; stockQuantity: number }>
      >,
    )

    return products.map((p) => ({
      ...normalizeProduct(p, colorMap),
      variants: variantsByProductId[p.id] ?? [],
    }))
  },
)

/**
 * Fetch a single product by ID with all its variants.
 */
export const getProductById = cache(async (id: number): Promise<ProductWithVariants | null> => {
  const supabase = await createSupabaseServerClient()

  const { data: product, error } = await supabase
    .from('products')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !product) {
    console.error('[getProductById] Database error:', error)
    return null
  }

  // Fetch color mappings
  const { data: colorMappings } = await supabase
    .from('color_mappings')
    .select('color_name, color_value')

  const colorMap = colorMappings?.reduce(
    (acc, cm) => {
      const hex = `#${(cm.color_value & 0x00ffffff).toString(16).padStart(6, '0')}`
      acc[cm.color_name.toLowerCase()] = hex
      return acc
    },
    {} as Record<string, string>,
  ) ?? {}

  // Fetch variants
  const { data: variants } = await supabase
    .from('product_variants')
    .select('*')
    .eq('product_id', id)
    .order('color')
    .order('size')

  const normalized = normalizeProduct(product, colorMap)

  return {
    ...normalized,
    variants: (variants ?? []).map((v) => ({
      id: v.id,
      color: v.color,
      size: v.size,
      stockQuantity: v.stock_quantity,
    })),
  }
})

/**
 * Normalize a raw product row into the shape the UI expects.
 */
function normalizeProduct(
  product: Product,
  knownNames: Record<string, string>,
): NormalizedProduct {
  const sizes = sortSizes(parseSizes(product.sizes))
  const colors = sortColors(parseAvailableColors(product.available_colors, knownNames))

  return {
    id: product.id,
    name: product.name,
    description: product.description,
    price: product.price,
    imageUrl: product.image_url,
    categoryId: product.category_id,
    isActive: product.is_active,
    sizes,
    colors,
    stockQuantity: product.stock_quantity,
    createdAt: product.created_at,
  }
}
