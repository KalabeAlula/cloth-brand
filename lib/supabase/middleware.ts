/**
 * Middleware session refresh.
 *
 * THE GOTCHA THAT CAUSES RANDOM LOGOUTS: `getUser()` inside `createServerClient` refreshes an
 * expired access token and calls `setAll()` with the *new* cookies. If those cookies are only
 * written to the outgoing `NextResponse` and not also copied onto the request, the rest of this
 * render — and any server component below it — authenticates with the stale token, and the very
 * next request arrives with cookies the browser never received. Symptom: users get logged out
 * after ~1 hour with no error anywhere.
 *
 * So the sequence below is load-bearing and in this order:
 *   1. mutate `request.cookies`   → downstream handlers see the fresh session
 *   2. rebuild the response       → so the new response doesn't drop step 1's work
 *   3. write onto that response   → so the browser stores the fresh session
 */
import 'server-only'
import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import type { Database } from '@/lib/db/types'
import { publicEnv } from '@/lib/env'
import { isAuthOnlyPath, isProtectedPath, ROUTES } from '@/lib/routes'

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value)
          response = NextResponse.next({ request })
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options)
          }
        },
      },
    },
  )

  // getUser(), not getSession(): middleware runs on the edge and must not trust a client-forged
  // cookie. This is one GoTrue hop per request — which is why the matcher in middleware.ts is
  // deliberately narrow and excludes every static path.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname, search } = request.nextUrl

  if (isProtectedPath(pathname) && !user) {
    const url = request.nextUrl.clone()
    url.pathname = ROUTES.login
    url.search = `?next=${encodeURIComponent(pathname + search)}`
    return redirectPreservingCookies(response, url)
  }

  if (isAuthOnlyPath(pathname) && user) {
    const url = request.nextUrl.clone()
    url.pathname = ROUTES.profile
    url.search = ''
    return redirectPreservingCookies(response, url)
  }

  return response
}

/**
 * A redirect response must carry the rotated cookies too. Returning `NextResponse.redirect()`
 * built from scratch is the second way to silently break token refresh — the Set-Cookie headers get
 * dropped and the browser keeps the expired pair.
 */
function redirectPreservingCookies(source: NextResponse, url: URL) {
  const redirect = NextResponse.redirect(url)
  for (const cookie of source.cookies.getAll()) {
    redirect.cookies.set(cookie)
  }
  return redirect
}
