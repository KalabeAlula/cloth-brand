import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

/**
 * Links shared from the live Flutter app use its go_router paths, and one of them
 * is capitalised: `/Products`. Next's own `redirects()` matching is
 * case-**insensitive** (see `experimental.caseSensitiveRoutes`, off by default), so a
 * `source: '/Products'` rule also matches `/products` and redirects it to itself —
 * an infinite loop that takes the whole products page down. The middleware matcher,
 * conversely, *is* case-sensitive, so listing the capitalised spelling catches exactly
 * the links that need moving and leaves the lowercase route untouched — no GoTrue hop on
 * `/products` to pay for it.
 */
const CASE_FIXES = new Map([
  ['/Products', '/products'],
  ['/About', '/about'],
  ['/Contact', '/contacts'],
  ['/profile', '/account/profile'],
  ['/payment-history', '/account/payment-history'],
])

export default async function middleware(request: NextRequest) {
  const destination = CASE_FIXES.get(request.nextUrl.pathname)

  if (destination) {
    const url = request.nextUrl.clone()
    url.pathname = destination
    return NextResponse.redirect(url, 307)
  }

  return updateSession(request)
}

/**
 * Narrow on purpose. `updateSession` calls `auth.getUser()`, which is a network hop to GoTrue —
 * running it on every image, font and `_next/static` chunk would add latency to the assets that
 * need none, and on a 3G link that's a real cost. Only routes with an opinion about whether you're
 * signed in appear here.
 *
 * `/Products` is listed for the case-fix above; the matcher is case-sensitive, so the
 * real `/products` route stays out of middleware entirely.
 */
export const config = {
  matcher: [
    '/account',
    '/account/:path*',
    '/Products',
    '/About',
    '/Contact',
    '/profile',
    '/payment-history',
    '/checkout',
    '/checkout/:path*',
    '/admin',
    '/admin/:path*',
    '/login',
    '/login/:path*',
    '/register',
    '/register/:path*',
    '/forgot-password',
    '/forgot-password/:path*',
    '/auth/callback/:path*',
    '/auth/confirm/:path*',
  ],
}
