'use client'

import { useEffect, useState, useCallback } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import clsx from 'clsx'
import { Icon } from '@/components/ui/icons'
import { getBrowserClient } from '@/lib/supabase/client'
import { ROUTES, isRouteActive } from '@/lib/routes'

/**
 * The desktop chrome, reproduced from `widgets/landing/landing_nav_bar.dart`.
 *
 * Rendered by `NavigationShell` only at >=600px, which is the width `navigation_shell.dart:36`
 * flips on — below it there is no top bar at all and the bottom bar owns the navigation.
 */

/** `landing_nav_bar.dart:104-112`, in order. */
const TABS = [
  { href: ROUTES.home, label: 'Home' },
  { href: ROUTES.products, label: 'Products' },
  { href: ROUTES.reviews, label: 'Reviews' },
  { href: ROUTES.contacts, label: 'Contacts' },
  { href: ROUTES.about, label: 'About' },
] as const

export function LandingNavBar({
  cartCount: initialCartCount = 0,
  fullName: initialFullName,
  isAdmin: initialIsAdmin = false,
  initialSignedIn,
}: {
  cartCount?: number
  fullName?: string
  isAdmin?: boolean
  initialSignedIn?: boolean
}) {
  const pathname = usePathname()
  const [signedIn, setSignedIn] = useState(initialSignedIn ?? Boolean(initialFullName))
  const [fullName, setFullName] = useState(initialFullName)
  const [isAdmin, setIsAdmin] = useState(initialIsAdmin)
  const [cartCount, setCartCount] = useState(initialCartCount)

  const fetchSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' })
      if (res.ok) {
        const data = await res.json()
        setSignedIn(Boolean(data.signedIn))
        setFullName(data.fullName ?? undefined)
        setIsAdmin(Boolean(data.isAdmin))
        setCartCount(data.cartCount ?? 0)
      }
    } catch {
      // Ignore network errors on polling
    }
  }, [])

  useEffect(() => {
    if (initialFullName !== undefined) setFullName(initialFullName)
    if (initialIsAdmin !== undefined) setIsAdmin(initialIsAdmin)
    if (initialSignedIn !== undefined) setSignedIn(initialSignedIn)
    if (initialCartCount !== undefined) setCartCount(initialCartCount)
  }, [initialFullName, initialIsAdmin, initialSignedIn, initialCartCount])

  useEffect(() => {
    fetchSession()
  }, [fetchSession, pathname])

  useEffect(() => {
    try {
      const supabase = getBrowserClient()
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(() => {
        fetchSession()
      })
      return () => {
        subscription.unsubscribe()
      }
    } catch {
      // In case client is unavailable
    }
  }, [fetchSession])

  return (
    <header className="hidden border-t border-grey-200 bg-surface px-4 py-2 desk:block">
      <div className="flex items-center justify-between md:justify-start">
        <Link href={ROUTES.home} className="flex shrink-0 items-center gap-2 text-on-surface">
          <Image src="/logo-transparent.png" alt="" width={40} height={40} className="h-10 w-10" />
          <span className="font-body text-xl font-bold text-primary">CWC</span>
        </Link>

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
            <SignedInGroup
              cartCount={cartCount}
              fullName={fullName}
              isAdmin={isAdmin}
              pathname={pathname}
            />
          ) : (
            <SignedOutGroup />
          )}
        </div>
      </div>
    </header>
  )
}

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

function NavIconButton({
  href,
  icon,
  label,
  active,
  children,
}: {
  href: string
  icon: 'receipt_long' | 'shopping_cart' | 'person'
  label: string
  active?: boolean
  children?: React.ReactNode
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className={clsx(
        'relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-primary transition-colors',
        active ? 'bg-grey-200' : 'hover:bg-grey-100',
      )}
    >
      <Icon name={icon} className="h-6 w-6" />
      {children}
    </Link>
  )
}

function SignedInGroup({
  cartCount,
  fullName,
  isAdmin,
  pathname,
}: {
  cartCount: number
  fullName?: string
  isAdmin: boolean
  pathname: string
}) {
  return (
    <div className="flex items-center gap-1 px-3">
      <span className="hidden pr-3 font-body text-base text-primary lg:inline truncate max-w-[180px]">
        Hi, {fullName ?? 'User'}
      </span>

      {isAdmin && (
        <Link
          href={ROUTES.admin}
          className={clsx(
            'hidden rounded px-2.5 py-1.5 font-body text-base transition-colors hover:bg-grey-100 lg:inline-block',
            pathname.startsWith(ROUTES.admin)
              ? 'font-semibold text-primary-400'
              : 'font-normal text-on-surface',
          )}
        >
          Admin
          {pathname.startsWith(ROUTES.admin) && (
            <span className="mx-auto mt-0.5 block h-0.5 w-5 rounded-[1px] bg-primary-400" aria-hidden />
          )}
        </Link>
      )}

      <NavIconButton
        href={ROUTES.paymentHistory}
        icon="receipt_long"
        label="Payment History"
        active={isRouteActive(pathname, ROUTES.paymentHistory)}
      />
      <span className="w-1" aria-hidden />
      <NavIconButton
        href={ROUTES.cart}
        icon="shopping_cart"
        label="Cart"
        active={isRouteActive(pathname, ROUTES.cart)}
      >
        {cartCount > 0 && <CartBadge count={cartCount} />}
      </NavIconButton>
      <span className="w-1" aria-hidden />
      <NavIconButton
        href={ROUTES.profile}
        icon="person"
        label="Profile"
        active={isRouteActive(pathname, ROUTES.profile)}
      />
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
