import 'server-only'
import { cache } from 'react'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export type Category = {
  id: number
  name: string
}

export const getCategories = cache(async (): Promise<Category[]> => {
  try {
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('id')

    if (error || !data || data.length === 0) {
      return [
        { id: 1, name: 'Tops' },
        { id: 2, name: 'Hats' },
        { id: 3, name: 'Foot wear' },
      ]
    }

    return data
  } catch (err) {
    console.error('[getCategories] Error:', err)
    return [
      { id: 1, name: 'Tops' },
      { id: 2, name: 'Hats' },
      { id: 3, name: 'Foot wear' },
    ]
  }
})
