/**
 * Server Supabase client, PKCE cookie flow.
 *
 * `getUser()` over `getSession()` everywhere server-side: `getSession()` reads a cookie the browser
 * controls and returns it without verifying the signature, so a forged cookie would impersonate a
 * user to any code that trusts it. `getUser()` hits GoTrue and validates the JWT.
 * Costs one extra round-trip per render — React `cache()` in `lib/data` collapses the duplicates.
 */
import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import type { Database } from '@/lib/db/types'
import { publicEnv } from '@/lib/env'

export async function createSupabaseServerClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          // `cookies()` is read-only inside a server component; in an action or route handler the
          // write succeeds. Swallowing the error silently would break refresh-token rotation, so
          // middleware copies mutated cookies explicitly — see lib/supabase/middleware.ts.
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options)
            }
          } catch {
            /* RSC: middleware already handled the refresh for this request. */
          }
        },
      },
    },
  )
}

/**
 * Current user, verified against GoTrue. `null` when signed out or the token is dead.
 *
 * Wrapped in React's `cache()` because a single request routinely wants it twice — the
 * `(account)` layout needs the display name for the nav, and the page underneath it needs the
 * row. `cache()` dedupes by argument within one request, so the second caller gets the first
 * caller's promise instead of a second GoTrue hop.
 */
export const getVerifiedUser = cache(async () => {
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
})

/**
 * `public.users` is the profile row, and it can legitimately be missing (signup interrupted, or a
 * Google user created before the trigger existed). Returning `null` instead of throwing keeps the
 * RSC tree alive; the caller decides whether the profile is required.
 */
export async function getProfile(userId: string) {
  const supabase = await createSupabaseServerClient()
  const { data } = await supabase.from('users').select('*').eq('id', userId).maybeSingle()
  return data
}

export async function requireProfile() {
  const user = await getVerifiedUser()
  if (!user) return null
  return { user, profile: await getProfile(user.id) }
}
