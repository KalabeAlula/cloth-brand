/**
 * Server-side data access for payments.
 */
import 'server-only'
import { cache } from 'react'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import type { Payment } from '@/lib/db/types'

/**
 * Fetch all payments for a user, most recent first.
 * Filters for completed and partial payments.
 */
export const getPayments = cache(async (userId: string): Promise<Payment[]> => {
  const supabase = await createSupabaseServerClient()

  const { data: payments, error } = await supabase
    .from('payments')
    .select('*')
    .eq('user_id', userId)
    .in('status', ['completed', 'partial'])
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[getPayments] Database error:', error)
    return []
  }

  return payments ?? []
})

/**
 * Fetch all payments across all users for admin transactions tab.
 */
export const getAllPayments = cache(async (): Promise<Payment[]> => {
  const supabase = await createSupabaseServerClient()

  const { data: payments, error } = await supabase
    .from('payments')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[getAllPayments] Database error:', error)
    return []
  }

  return payments ?? []
})

