/**
 * Service-role client: bypasses RLS entirely.
 *
 * Three permitted uses, all server-only:
 *  1. Writing `payments`/`orders` from the Chapa webhook, which arrives with no user session.
 *  2. Reading public rows in an RSC where the anon key would need a second query.
 *  3. Deleting/moving objects in Storage on finalization.
 *
 * Never import this from anything reachable by a client component, and never use it for the
 * checkout path — order creation goes through `create_order_with_items` with the *user's* client so
 * RLS and `auth.uid()` still apply. That's the whole reason the RPC is `security invoker`.
 */
import 'server-only'
import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/db/types'
import { publicEnv } from '@/lib/env'
import { requireSecret } from '@/lib/env.server'

export function createSupabaseAdminClient() {
  return createClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    requireSecret('SUPABASE_SERVICE_ROLE_KEY'),
    {
      auth: { persistSession: false, autoRefreshToken: false },
    },
  )
}
