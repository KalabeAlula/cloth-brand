import 'server-only'
import { NextResponse, type NextRequest } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { ROUTES, safeNextPath } from '@/lib/routes'

/**
 * Two email templates produce two different callback shapes, and which one fires depends on
 * a dashboard setting nobody will remember at 11 pm: PKCE links carry `?code=`, while
 * `{{ .ConfirmationURL }}` on a newer project carries `?token_hash=…&type=…`. Both land here
 * so the app does not care which template is live.
 *
 * Failures travel to `/login` as a *code*, never as Supabase's message text. Free-text
 * `?auth_error=` would let anyone render chosen words inside a red banner on our own domain
 * (`/login?auth_error=Pay+at+this+number+first`), and the code table below is all the login
 * screen needs to say something useful.
 */
export async function completeAuthSession(request: NextRequest): Promise<Response> {
  const params = request.nextUrl.searchParams
  const next = safeNextPath(params.get('next'))

  if (params.get('error_description') ?? params.get('error_code') ?? params.get('error')) {
    return toLoginWith(request, 'provider')
  }

  const supabase = await createSupabaseServerClient()
  const code = params.get('code')
  const tokenHash = params.get('token_hash')

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (error) return toLoginWith(request, 'link')
    return NextResponse.redirect(new URL(next, request.url))
  }

  if (tokenHash) {
    const type = params.get('type') === 'recovery' ? 'recovery' : 'email'
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
    if (error) return toLoginWith(request, 'link')
    // GoTrue appends the `redirect_to` we set to the link in the email, so `next` is
    // already the right destination for both a confirmation and a recovery.
    return NextResponse.redirect(new URL(next, request.url))
  }

  return toLoginWith(request, 'token')
}

/** Send the visitor back to the login screen carrying one fixed error code. */
function toLoginWith(request: NextRequest, code: AuthErrorCode): Response {
  const url = new URL(ROUTES.login, request.url)
  url.searchParams.set('auth_error', code)
  return NextResponse.redirect(url)
}

/** Keys into the message table the login screen reads. */
export type AuthErrorCode = 'provider' | 'link' | 'token'
