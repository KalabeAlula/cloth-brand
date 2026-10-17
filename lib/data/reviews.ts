import 'server-only'
import { cache } from 'react'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export type Review = {
  id: string
  product_id: number
  user_id: string
  rating: number
  review: string
  helpful_votes: number | null
  created_at: string
  users?: {
    fullname: string | null
    email: string | null
  } | null
  products?: {
    name: string
  } | null
}

export const getReviews = cache(async (productId?: number): Promise<Review[]> => {
  const supabase = await createSupabaseServerClient()

  let query = supabase
    .from('reviews')
    .select('*, users(fullname, email), products(name)')
    .order('created_at', { ascending: false })
    .limit(50)

  if (productId !== undefined) {
    query = query.eq('product_id', productId)
  }

  const { data, error } = await query

  if (error) {
    console.error('[getReviews] Error:', error)
    return []
  }

  return data ?? []
})

/**
 * Get products that the user can review (hasn't reviewed yet).
 */
export const getReviewableProducts = cache(
  async (userId: string): Promise<Array<{ id: number; name: string }>> => {
    const supabase = await createSupabaseServerClient()

    // Get all active products
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('id, name')
      .eq('is_active', true)
      .order('name')

    if (productsError || !products) {
      console.error('[getReviewableProducts] Products error:', productsError)
      return []
    }

    // Get product IDs the user has already reviewed
    const { data: reviews, error: reviewsError } = await supabase
      .from('reviews')
      .select('product_id')
      .eq('user_id', userId)

    if (reviewsError) {
      console.error('[getReviewableProducts] Reviews error:', reviewsError)
      return products
    }

    const reviewedIds = new Set(reviews?.map((r) => r.product_id) ?? [])
    return products.filter((p) => !reviewedIds.has(p.id))
  },
)

