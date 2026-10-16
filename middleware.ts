import type { NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export default async function middleware(request: NextRequest) {
  return updateSession(request)
}

/**
 * Narrow on purpose. `updateSession` calls `auth.getUser()`, which is a network hop to GoTrue —
 * running it on every image, font and `_next/static` chunk would add latency to the assets that
 * need none, and on a 3G link that's a real cost. Only routes with an opinion about whether you're
 * signed in appear here.
 */
export const config = {
  matcher: [
    '/account',
    '/account/:path*',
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
