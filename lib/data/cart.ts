/**
 * Server-side data access and actions for the shopping cart.
 *
 * Cart reads are wrapped in React.cache(); cart mutations are server actions.
 * Stock validation occurs on every add/update to prevent over-booking.
 */
import 'server-only'
import { cache } from 'react'
import { revalidatePath } from 'next/cache'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import type { CartItem } from '@/lib/db/types'

export type CartItemWithProduct = CartItem & {
  product: {
    id: number
    name: string
    imageUrl: string
    price: number
    isActive: boolean
  }
  variant: {
    id: number
    color: string
    size: string
    stockQuantity: number
  } | null
}

/**
 * Fetch the current user's cart with joined product and variant data.
 */
export const getCart = cache(async (userId: string): Promise<CartItemWithProduct[]> => {
  const supabase = await createSupabaseServerClient()

  const { data: cartItems, error } = await supabase
    .from('cart_items')
    .select(
      `
      *,
      product:products!cart_items_product_id_fkey(id, name, image_url, price, is_active),
      variant:product_variants!cart_items_product_variant_id_fkey(id, color, size, stock_quantity)
    `,
    )
    .eq('user_id', userId)
    .order('id', { ascending: false })

  if (error) {
    console.error('[getCart] Database error:', error)
    return []
  }

  if (!cartItems) return []

  // Type-safe transformation
  return cartItems.map((item) => {
    const product = Array.isArray(item.product) ? item.product[0] : item.product
    const variant = Array.isArray(item.variant) ? item.variant[0] : item.variant

    return {
      id: item.id,
      price: item.price,
      product_id: item.product_id,
      product_variant_id: item.product_variant_id,
      quantity: item.quantity,
      user_id: item.user_id,
      product: product
        ? {
            id: product.id,
            name: product.name,
            imageUrl: product.image_url,
            price: product.price,
            isActive: product.is_active,
          }
        : {
            id: item.product_id,
            name: 'Unknown Product',
            imageUrl: '',
            price: item.price,
            isActive: false,
          },
      variant: variant
        ? {
            id: variant.id,
            color: variant.color,
            size: variant.size,
            stockQuantity: variant.stock_quantity,
          }
        : null,
    }
  })
})

/**
 * Add a product variant to the cart. If it already exists, increment the quantity.
 * Validates stock before adding.
 */
export async function addToCart(
  productId: number,
  variantId: number,
  quantity: number,
): Promise<{ success: boolean; error?: string }> {
  if (quantity < 1 || quantity > 100) {
    return { success: false, error: 'Quantity must be between 1 and 100' }
  }

  const supabase = await createSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { success: false, error: 'You must be signed in to add items to your cart' }
  }

  // Validate variant belongs to product
  const { data: variant, error: variantError } = await supabase
    .from('product_variants')
    .select('id, product_id, stock_quantity')
    .eq('id', variantId)
    .single()

  if (variantError || !variant) {
    return { success: false, error: 'Product variant not found' }
  }

  if (variant.product_id !== productId) {
    return { success: false, error: 'Variant does not belong to this product' }
  }

  // Check existing cart item
  const { data: existingItem } = await supabase
    .from('cart_items')
    .select('id, quantity')
    .eq('user_id', user.id)
    .eq('product_id', productId)
    .eq('product_variant_id', variantId)
    .maybeSingle()

  const newQuantity = (existingItem?.quantity ?? 0) + quantity

  if (newQuantity > variant.stock_quantity) {
    return {
      success: false,
      error: `Only ${variant.stock_quantity} units available in stock`,
    }
  }

  // Get product price
  const { data: product } = await supabase
    .from('products')
    .select('price, is_active')
    .eq('id', productId)
    .single()

  if (!product || !product.is_active) {
    return { success: false, error: 'Product is not available' }
  }

  if (existingItem) {
    // Update existing
    const { error: updateError } = await supabase
      .from('cart_items')
      .update({ quantity: newQuantity })
      .eq('id', existingItem.id)

    if (updateError) {
      console.error('[addToCart] Update error:', updateError)
      return { success: false, error: 'Failed to update cart' }
    }
  } else {
    // Insert new
    const { error: insertError } = await supabase.from('cart_items').insert({
      user_id: user.id,
      product_id: productId,
      product_variant_id: variantId,
      quantity,
      price: product.price,
    })

    if (insertError) {
      console.error('[addToCart] Insert error:', insertError)
      return { success: false, error: 'Failed to add to cart' }
    }
  }

  revalidatePath('/cart')
  return { success: true }
}

/**
 * Update the quantity of a cart item. Validates stock before updating.
 */
export async function updateCartItem(
  cartItemId: number,
  quantity: number,
): Promise<{ success: boolean; error?: string }> {
  if (quantity < 1 || quantity > 100) {
    return { success: false, error: 'Quantity must be between 1 and 100' }
  }

  const supabase = await createSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { success: false, error: 'You must be signed in' }
  }

  // Get cart item with variant stock
  const { data: cartItem } = await supabase
    .from('cart_items')
    .select('id, user_id, product_variant_id')
    .eq('id', cartItemId)
    .single()

  if (!cartItem || cartItem.user_id !== user.id) {
    return { success: false, error: 'Cart item not found' }
  }

  // Check stock
  if (cartItem.product_variant_id) {
    const { data: variant } = await supabase
      .from('product_variants')
      .select('stock_quantity')
      .eq('id', cartItem.product_variant_id)
      .single()

    if (variant && quantity > variant.stock_quantity) {
      return {
        success: false,
        error: `Only ${variant.stock_quantity} units available`,
      }
    }
  }

  const { error } = await supabase
    .from('cart_items')
    .update({ quantity })
    .eq('id', cartItemId)
    .eq('user_id', user.id)

  if (error) {
    console.error('[updateCartItem] Database error:', error)
    return { success: false, error: 'Failed to update cart item' }
  }

  revalidatePath('/cart')
  return { success: true }
}

/**
 * Remove a cart item.
 */
export async function removeCartItem(
  cartItemId: number,
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { success: false, error: 'You must be signed in' }
  }

  const { error } = await supabase
    .from('cart_items')
    .delete()
    .eq('id', cartItemId)
    .eq('user_id', user.id)

  if (error) {
    console.error('[removeCartItem] Database error:', error)
    return { success: false, error: 'Failed to remove cart item' }
  }

  revalidatePath('/cart')
  return { success: true }
}
