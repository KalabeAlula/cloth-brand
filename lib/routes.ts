/**
 * The URL surface, in one place, because three different mechanisms have to agree on it:
 * middleware's redirect, `?next=` round-tripping through Supabase's OAuth redirect, and the nav.
 *
 * Note these are the *URL* paths, not the folder paths — `(shop)` and `(account)` are route groups
 * and contribute nothing to the address bar.
 */
export const ROUTES = {
  home: '/',
  products: '/products',
  cart: '/cart',
  checkout: '/checkout',
  checkoutSuccess: '/checkout/success',
  about: '/about',
  contacts: '/contacts',
  reviews: '/reviews',
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  authCallback: '/auth/callback',
  profile: '/account/profile',
  paymentHistory: '/account/payment-history',
  order: (id: string) => `/account/orders/${id}`,
  admin: '/admin',
} as const

/**
 * Prefixes that require a session. `/account` covers profile, payment history and every order
 * detail page because they're all under it — that's the reason for the folder layout rather than
 * four separate top-level routes.
 */
export const PROTECTED_PREFIXES = ['/account', '/checkout', '/admin'] as const

/** Signed-in users have no business on the auth screens. */
export const AUTH_ONLY_PREFIXES = ['/login', '/register', '/forgot-password'] as const

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

export function isAuthOnlyPath(pathname: string): boolean {
  return AUTH_ONLY_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

/**
 * Validate a `?next=` value before redirecting to it.
 *
 * Without this, `?next=https://evil.example` or `?next=//evil.example` turns login into an open
 * redirect — the classic way to phish a token off a returning user. Absolute URLs, scheme-relative
 * URLs and anything containing a backslash (which browsers normalise into a host separator) are all
 * rejected in favour of the homepage.
 */
export function safeNextPath(raw: string | null | undefined): string {
  if (!raw) return ROUTES.home
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return ROUTES.home
  if (raw.includes('\\') || raw.includes('\n') || raw.includes('\r')) return ROUTES.home
  try {
    const parsed = new URL(raw, 'http://local.invalid')
    if (parsed.hostname !== 'local.invalid') return ROUTES.home
  } catch {
    return ROUTES.home
  }
  return raw
}
