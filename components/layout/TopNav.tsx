'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import clsx from 'clsx'
import { TibebBand, TibebMark } from '@/components/tibeb'

export const NAV_ITEMS = [
  { href: '/', label: 'Home' },
  { href: '/products', label: 'Products' },
  { href: '/reviews', label: 'Reviews' },
  { href: '/contacts', label: 'Contact' },
  { href: '/about', label: 'About' },
] as const

/**
 * The active link carries a woven band rather than a colour change. It is
 * `weaveIn={false}` because a nav underline that animates on every route
 * change reads as a loading state, not as an arrival.
 */
export function TopNav({ cartCount }: { cartCount: number }) {
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-40 border-b border-teff-3 bg-teff/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4">
        <Link href="/" className="flex items-center gap-2 text-ink">
          <TibebMark className="h-3.5" />
          <span className="font-display text-lg font-black uppercase tracking-tight">CWC</span>
        </Link>

        <nav aria-label="Main" className="hidden flex-1 items-center gap-6 md:flex">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  'relative py-2 font-display text-sm font-bold uppercase tracking-tight transition-colors',
                  active ? 'text-ink' : 'text-ink-40 hover:text-ink',
                )}
              >
                {item.label}
                {active && (
                  <TibebBand
                    variant="nav"
                    weaveIn={false}
                    className="absolute inset-x-0 -bottom-0.5"
                  />
                )}
              </Link>
            )
          })}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <Link
            href="/cart"
            className="relative flex h-9 items-center gap-2 rounded-[var(--radius-card)] border border-ink px-3 font-display text-sm font-bold uppercase"
          >
            Cart
            {cartCount > 0 && (
              <span className="spec absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-ochre px-1 text-[0.68rem] font-bold text-ink">
                {cartCount > 99 ? '99+' : cartCount}
              </span>
            )}
          </Link>
          <Link
            href="/login"
            className="hidden font-display text-sm font-bold uppercase text-ink-70 hover:text-ink sm:block"
          >
            Sign in
          </Link>
        </div>
      </div>
      <TibebBand variant="rule" weaveIn={false} />
    </header>
  )
}

/** Mobile bottom bar — the Flutter app used a 600px breakpoint; CSS does it here
    so there is no matchMedia listener and no hydration flash. */
export function BottomBar() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-teff-3 bg-teff md:hidden"
    >
      <TibebBand variant="rule" weaveIn={false} />
      <ul className="mx-auto flex max-w-md items-stretch">
        {NAV_ITEMS.map((item) => {
          const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={clsx(
                  'flex h-14 flex-col items-center justify-center gap-1 font-display text-[0.68rem] font-bold uppercase tracking-tight',
                  active ? 'text-ink' : 'text-ink-40',
                )}
              >
                {item.label}
                {active && <TibebBand variant="nav" weaveIn={false} className="w-8" />}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
