/**
 * Browser Supabase client. Anon key only — RLS is the enforcement point, this is a convenience
 * instance for reading session state client-side (nav badge, profile form).
 *
 * Not used for cart/order reads: those arrive as RSC props so first paint costs zero round-trips
 * on a high-latency link. Import this only from a `"use client"` module that genuinely needs a live
 * session (the auth forms), otherwise you're paying for `supabase-js` in the bundle for nothing.
 */
'use client'

import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@/lib/db/types'
import { publicEnv } from '@/lib/env'

let cached: ReturnType<typeof createBrowserClient<Database>> | null = null

export function getBrowserClient() {
  cached ??= createBrowserClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  )
  return cached
}
