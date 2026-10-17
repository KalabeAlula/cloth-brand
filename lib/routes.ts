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
  if (process.env.NODE_ENV === 'development' && pathname.startsWith('/admin')) {
    return false
  }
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
 * Collapse a Next `searchParams` value to a single string. `?next=/a&next=/b` arrives as an
 * array, and passing that straight to `safeNextPath` would typecheck as `string | undefined`
 * only because the union was never narrowed.
 */
export function searchValue(raw: string | string[] | undefined): string | undefined {
  return Array.isArray(raw) ? raw[0] : raw
}

/**
 * Validate a `?next=` value before redirecting to it. *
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

/**
 * Which nav entry is "current", copied from `TabsWeb._isActiveRoute`
 * (`widgets/shared/custom_widget.dart:21-46`) and `NavigationShell._getSelectedIndex`
 * (`widgets/navigation/navigation_shell.dart:42-67`) — they are the same rule.
 *
 * Strip the query, then exact match, then prefix match for everything except the home route.
 * The home special-case matters: `''.startsWith('/')` is true for every path, so without it
 * 'Home' would stay lit on `/about`.
 */
export function isRouteActive(pathname: string, route: string): boolean {
  const path = pathname.split('?')[0]
  if (path === route) return true
  return route !== '/' && path.startsWith(route)
}

/**
 * Routes that render without the mobile bottom bar. `router/route_paths.dart:49-53` lists
 * payment history, order detail and checkout success as sub-pages — they are reached from
 * inside another screen, so the bar would read as a way back to a place the user never left.
 */
export const SUB_PAGE_PREFIXES = [
  ROUTES.paymentHistory,
  '/account/orders',
  ROUTES.checkoutSuccess,
] as const

export function isSubPagePath(pathname: string): boolean {
  return SUB_PAGE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}
