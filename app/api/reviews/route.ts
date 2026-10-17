import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { z } from 'zod'

const schema = z.object({
  product_id: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  review: z.string().min(10).max(1000),
})

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json(
      { success: false, message: 'Not authenticated' },
      { status: 401 },
    )
  }

  const body = await request.json()
  const parsed = schema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: 'Invalid data', errors: parsed.error.issues },
      { status: 400 },
    )
  }

  const { product_id, rating, review } = parsed.data

  // Check if user has already reviewed this product
  const { data: existingReview } = await supabase
    .from('reviews')
    .select('id')
    .eq('user_id', user.id)
    .eq('product_id', product_id)
    .maybeSingle()

  if (existingReview) {
    return NextResponse.json(
      { success: false, message: 'You have already reviewed this product' },
      { status: 400 },
    )
  }

  const { data: reviewData, error } = await supabase
    .from('reviews')
    .insert({ product_id, user_id: user.id, rating, review })
    .select('id')
    .single()

  if (error) {
    console.error('[POST /api/reviews] Error:', error)
    // Handle unique constraint violation (23505)
    if (error.code === '23505' || error.message.includes('duplicate')) {
      return NextResponse.json(
        { success: false, message: 'You have already reviewed this product' },
        { status: 400 },
      )
    }
    return NextResponse.json(
      { success: false, message: 'Failed to submit review' },
      { status: 500 },
    )
  }

  return NextResponse.json({ success: true, reviewId: reviewData.id }, { status: 200 })
}
