/**
 * Is there a session, without importing the Supabase client?
 *
 * `@supabase/ssr` + `supabase-js` is ~167 kB of JS. Pulling it into a component that renders on
 * every shop page took the landing's First Load JS from 123 kB to 290 kB — on the exact
 * high-latency links this rebuild exists to serve. Presence or absence of the auth cookie is all
 * a nav label needs, and `getUser()` in middleware plus RLS in Postgres stay the things that
 * actually decide access.
 *
 * Consequence: a signed-in visitor sees the signed-out controls for one frame, until the effect
 * that calls this runs. Signing in from there is harmless, so the trade is accepted. Both
 * sign-in and sign-out end in a redirect, so there is no in-app state to keep in sync.
 */

/**
 * `sb-<project-ref>-access-token`, plus the `.0`/`.1` chunks `@supabase/ssr` splits a long token
 * into when it exceeds the ~4 kB per-cookie budget.
 */
export function hasSessionCookie(): boolean {
  return document.cookie
    .split(';')
    .some((pair) => /^\s*sb-[^=]+-access-token(\.\d+)?=.+/.test(pair))
}
