'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import clsx from 'clsx'
import { Icon, type MaterialIconName } from '@/components/ui/icons'
import { ROUTES, isRouteActive, isSubPagePath } from '@/lib/routes'

/**
 * The mobile chrome, reproduced from `widgets/navigation/mobile_bottom_nav_bar.dart` plus
 * `model/navigation_item.dart:19-56`.
 *
 * Rendered by `NavigationShell` only below 600px — under that width the Flutter app has no top bar
 * at all, so neither does this one. And like the Dart, it disappears on sub-pages
 * (`route_paths.dart:49-53`: payment history, order detail, checkout success), because those are
 * reached from inside another screen.
 *
 * Six items, not the five the old design used, and the sixth is Profile. `BottomNavigationBarType.fixed`
 * with both label sets shown: selected red[200] / w600, unselected grey[600] / w400, labels 12px.
 */
const ITEMS = [
  { label: 'Home', route: ROUTES.home, icon: 'home', activeIcon: 'home' },
  { label: 'Products', route: ROUTES.products, icon: 'shopping_bag', activeIcon: 'shopping_bag' },
  {
    label: 'Cart',
    /* `navigationItems` says '/cart', but `_onItemTapped` (`navigation_shell.dart:82-85`) rewrites
       it to RoutePaths.checkout, because the cart is a drawer and there is no /cart route. So the
       tab lands on checkout and `_getSelectedIndex` highlights it for the checkout prefix. */
    route: ROUTES.checkout,
    icon: 'shopping_cart',
    activeIcon: 'shopping_cart',
  },
  { label: 'Contact', route: ROUTES.contacts, icon: 'mail', activeIcon: 'mail' },
  { label: 'About', route: ROUTES.about, icon: 'info', activeIcon: 'info' },
  { label: 'Profile', route: ROUTES.profile, icon: 'person', activeIcon: 'person' },
] as const satisfies readonly {
  label: string
  route: string
  icon: MaterialIconName
  activeIcon: MaterialIconName
}[]

export function MobileBottomNavBar({ cartCount = 0 }: { cartCount?: number }) {
  const pathname = usePathname()
  if (isSubPagePath(pathname)) return null

  return (
    <>
      <nav
        aria-label="Primary"
        /* `Colors.black.withValues(alpha: 0.1)`, blur 8, offset (0, -2) — a shadow cast upward,
           because the bar sits at the bottom of the screen. Not Material's own `elevation`, which
           the widget sets to 0 in favour of this. */
        className="fixed inset-x-0 bottom-0 z-40 bg-surface pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_8px_0_rgba(0,0,0,0.1)] desk:hidden"
      >
        <ul className="mx-auto flex max-w-2xl items-stretch">
          {ITEMS.map((item) => (
            <BottomNavItem
              key={item.label}
              {...item}
              active={isRouteActive(pathname, item.route)}
              cartCount={item.label === 'Cart' ? cartCount : 0}
            />
          ))}
        </ul>
      </nav>

      {/* A mobile `Scaffold` reserves room for `bottomNavigationBar` in its own layout. CSS has to
          do that by hand, or the bar sits on top of the last row of the page. It is inside the
          same guard as the bar so sub-pages, which drop the bar, drop the gap too. */}
      <div className="h-14 pb-[env(safe-area-inset-bottom)] desk:hidden" aria-hidden />
    </>
  )
}

function BottomNavItem({
  label,
  route,
  icon,
  activeIcon,
  active,
  cartCount,
}: {
  label: string
  route: string
  icon: MaterialIconName
  activeIcon: MaterialIconName
  active: boolean
  cartCount: number
}) {
  return (
    <li className="flex-1">
      <Link
        href={route}
        aria-current={active ? 'page' : undefined}
        className={clsx(
          /* kBottomNavigationBarHeight is 56. Icon 24 at 8 from the top, label in a 22px box
             along the bottom — the two do not touch, which is what makes the bar read as Material. */
          'relative flex h-14 flex-col items-center pt-2',
          'font-body text-xs',
          active ? 'font-semibold text-primary' : 'font-normal text-grey-600',
        )}
      >
        <Icon name={active ? activeIcon : icon} className="h-6 w-6" />
        {/* `Badge` in the Dart: `backgroundColor: Colors.red[400]`, white 10px bold. red[400] and
            not the red[200] the top bar's badge uses — two cart badges, two different reds. */}
        {cartCount > 0 && (
          <span className="spec absolute left-1/2 top-0.5 ml-2 rounded-full bg-primary-400 px-1 text-[10px] font-bold leading-[14px] text-white">
            {cartCount > 99 ? '99+' : cartCount}
          </span>
        )}
        <span className="mt-auto mb-1.5 leading-[14px]">{label}</span>
      </Link>
    </li>
  )
}
