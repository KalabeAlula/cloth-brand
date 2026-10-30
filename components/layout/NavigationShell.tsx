import { LandingNavBar } from './LandingNavBar'
import { MobileBottomNavBar } from './MobileBottomNavBar'

/**
 * The app's outer frame, reproduced from `widgets/navigation/navigation_shell.dart`.
 *
 * The Flutter original picks its chrome by asking `MediaQuery` for a width and building a
 * different widget tree on a phone than on a desktop. Here both bars are always in the DOM and the
 * `desk:` breakpoint (600px, the Dart's own `_mobileBreakpoint`) decides which one is visible —
 * no `matchMedia` listener, no hydration flash, and the site is navigable with JavaScript off.
 *
 * There is deliberately no footer. The Flutter widget tree has none on any screen, and the
 * previous version of this file invented one; the contact details that used to live in it are on
 * the contacts page, where the old app actually puts them.
 *
 * `cartCount` is a prop rather than a fetch because the cart is server state that only the
 * checkout subtree needs, and fetching it here would make every shop page dynamic. The Dart reads
 * it from a Riverpod provider that is already in memory; there is no equivalent of that on the
 * first paint of a server-rendered page.
 *
 * `fullName` is only ever passed by `app/(account)/layout.tsx`, which is dynamic anyway because
 * middleware protects it. Passing it from `(shop)/layout.tsx` would mean a `getUser()` round-trip
 * on the landing page, which is the one page that must stay static.
 */
export function NavigationShell({
  children,
  cartCount = 0,
  fullName,
  isAdmin = false,
  signedIn,
}: {
  children: React.ReactNode
  cartCount?: number
  fullName?: string
  isAdmin?: boolean
  signedIn?: boolean
}) {
  return (
    <>
      <LandingNavBar
        cartCount={cartCount}
        fullName={fullName}
        isAdmin={isAdmin}
        initialSignedIn={signedIn}
      />
      <main id="main">{children}</main>
      <MobileBottomNavBar cartCount={cartCount} />
    </>
  )
}
