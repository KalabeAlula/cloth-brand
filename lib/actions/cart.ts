'use server'

import { revalidatePath } from 'next/cache'
import { createSupabaseServerClient } from '@/lib/supabase/server'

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

export async function clearCartAction(): Promise<{ success: boolean }> {
  const supabase = await createSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { success: false }
  }

  await supabase.from('cart_items').delete().eq('user_id', user.id)
  revalidatePath('/cart')
  return { success: true }
}
