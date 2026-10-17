'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import clsx from 'clsx'
import { Icon } from '@/components/ui/icons'
import { hasSessionCookie } from '@/lib/auth/session-cookie'
import { ROUTES, isRouteActive } from '@/lib/routes'

/**
 * The desktop chrome, reproduced from `widgets/landing/landing_nav_bar.dart`.
 *
 * Rendered by `NavigationShell` only at >=600px, which is the width `navigation_shell.dart:36`
 * flips on — below it there is no top bar at all and the bottom bar owns the navigation.
 *
 * Three separate widths are in play inside this one widget and all three are the Dart's, so the
 * layout is not the simple two-breakpoint thing it looks like:
 *
 *   600  shell decides top bar vs bottom bar          -> `desk:`
 *   768  nav tabs appear; below it the bar is a Column of one Row with no tabs
 *                                                     -> `md:`
 *   1024 'Login' text and the 'Sign Up' label appear; the tab gap goes 16 -> 32
 *                                                     -> `lg:`
 *
 * So a 700px window gets a top bar with a logo and two buttons and no way to reach Products.
 * That is what the Flutter app draws at 700px.
 */

/** `landing_nav_bar.dart:104-112`, in order. No Cart and no Profile — those live in the bottom bar. */
const TABS = [
  { href: ROUTES.home, label: 'Home' },
  { href: ROUTES.products, label: 'Products' },
  { href: ROUTES.reviews, label: 'Reviews' },
  { href: ROUTES.contacts, label: 'Contacts' },
  { href: ROUTES.about, label: 'About' },
] as const

export function LandingNavBar({
  cartCount = 0,
  fullName,
}: {
  cartCount?: number
  fullName?: string
}) {
  const pathname = usePathname()
  const [signedIn, setSignedIn] = useState(false)

  useEffect(() => setSignedIn(hasSessionCookie()), [])

  return (
    /* `border-t` not `border-b`: the Dart writes `Border(top: ...)` and the widget is used as a
       header. The hairline therefore sits on the top edge of the bar, above the logo. Reproduced
       because it is what the app paints, not what a header would normally do. */
    <header className="hidden border-t border-grey-200 bg-surface px-4 py-2 desk:block">
      {/* <768 renders Column > Row(spaceBetween). >=768 renders the single Row with the Spacer
          flex:1 / flex:3 pair that pushes the tab group left of centre. Same result in CSS:
          the tabs are simply absent below md, and `justify-between` does the rest. */}
      <div className="flex items-center justify-between md:justify-start">
        <Link href={ROUTES.home} className="flex shrink-0 items-center gap-2 text-on-surface">
          <Image src="/logo-transparent.png" alt="" width={40} height={40} className="h-10 w-10" />
          <span className="font-body text-xl font-bold text-primary">CWC</span>
        </Link>

        {/* `Spacer(flex: 1)` / `Spacer(flex: 3)` — the pair only exists in the >=768 branch, and
            the 1:3 ratio is why the tab group sits left of centre rather than centred. */}
        <div className="hidden flex-1 md:block" />

        <nav
          aria-label="Main"
          className="no-scrollbar hidden max-w-full shrink gap-4 overflow-x-auto md:flex lg:gap-8"
        >
          {TABS.map((tab) => (
            <NavTab
              key={tab.href}
              href={tab.href}
              label={tab.label}
              active={isRouteActive(pathname, tab.href)}
            />
          ))}
        </nav>

        <div className="hidden flex-[3] md:block" />

        <div className="flex shrink-0 items-center">
          {signedIn ? (
            <SignedInGroup cartCount={cartCount} fullName={fullName} />
          ) : (
            <SignedOutGroup />
          )}
        </div>
      </div>
    </header>
  )
}

/**
 * `TabsWeb` from `widgets/shared/custom_widget.dart:52-110`.
 *
 * A TextButton with `minimumSize: Size.zero`, `tapTargetSize: shrinkWrap` and
 * `visualDensity: compact`, so it is far tighter than Material's usual 48px touch target; the
 * active state is 16px red[400] at weight w600 plus a 24x2px red[400] underline four pixels
 * below the text. Not red[200] — the tab group is the one place the app uses the 400 swatch for
 * text.
 */
function NavTab({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={clsx(
        'max-w-[120px] shrink-0 rounded px-1.5 py-2 text-center transition-colors',
        'font-body text-base hover:bg-grey-100',
        active ? 'font-semibold text-primary-400' : 'font-normal text-on-surface',
      )}
    >
      {label}
      {active && (
        <span className="mx-auto mt-1 block h-0.5 w-6 rounded-[1px] bg-primary-400" aria-hidden />
      )}
    </Link>
  )
}

/** 40x40 `IconButton` with `padding: EdgeInsets.zero` and the theme's red[200]. */
function NavIconButton({
  href,
  icon,
  label,
  children,
}: {
  href: string
  icon: 'receipt_long' | 'shopping_cart' | 'person'
  label: string
  children?: React.ReactNode
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-primary transition-colors hover:bg-grey-100"
    >
      <Icon name={icon} className="h-6 w-6" />
      {children}
    </Link>
  )
}

function SignedInGroup({ cartCount, fullName }: { cartCount: number; fullName?: string }) {
  return (
    <div className="flex items-center gap-1 px-3">
      {/* `landing_nav_bar.dart:166-176` — the greeting is desktop-only (>=1024), and the fallback
          string is literally 'User' when the profile row has no name. */}
      <span className="hidden pr-4 font-body text-base text-primary lg:inline">
        Hi, {fullName ?? 'User'}
      </span>

      {/* Payment history is a package-11 screen; the icon is here now because removing it would
          change the bar's shape. It is inert until the route exists. */}
      <NavIconButton href={ROUTES.paymentHistory} icon="receipt_long" label="Payment History" />
      <span className="w-1" aria-hidden />
      <NavIconButton href={ROUTES.cart} icon="shopping_cart" label="Cart">
        {cartCount > 0 && <CartBadge count={cartCount} />}
      </NavIconButton>
      <span className="w-1" aria-hidden />
      <NavIconButton href={ROUTES.profile} icon="person" label="Profile" />
    </div>
  )
}

/** `landing_nav_bar.dart:217-241` — red[200] disc, white 10px bold, 4px padding, 16px minimum. */
function CartBadge({ count }: { count: number }) {
  return (
    <span className="spec absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-[10px] bg-primary px-1 text-[10px] font-bold text-white">
      {count}
    </span>
  )
}

function SignedOutGroup() {
  return (
    <div className="flex items-center gap-2">
      {/* Note the missing `Padding(horizontal: 12)` that the signed-in branch has — the Dart
          branches before adding it, so the two groups sit at different right insets. */}
      <Link
        href={ROUTES.login}
        className="hidden h-10 items-center rounded px-4 font-body text-base text-on-surface transition-colors hover:bg-grey-100 lg:inline-flex"
      >
        Login
      </Link>

      {/* `ElevatedButton.icon`: black fill, red[200] label and icon, radius 8. Below 1024 the
          label is the empty string, so the button is a 32px box around a 16px login arrow.
          Note it goes to /register, not /login — the Dart puts `context.go('/register')` on this
          button and leaves the word 'Login' on the TextButton next to it. */}
      <Link
        href={ROUTES.register}
        className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-control)] bg-on-surface p-2 font-body text-base font-medium text-primary transition-colors hover:bg-grey-800 lg:px-4 lg:py-2"
      >
        <Icon name="login" className="h-4 w-4" />
        <span className="hidden lg:inline">Sign Up</span>
      </Link>
    </div>
  )
}
