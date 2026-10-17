import Link from 'next/link'
import { NavigationShell } from '@/components/layout/NavigationShell'
import { buttonClass } from '@/components/ui'
import { ROUTES } from '@/lib/routes'

/**
 * The Flutter app has no 404 screen — an unmatched route in `go_router` throws into Flutter's
 * own exception widget, which is not something worth reproducing on the web. So this page is a
 * web necessity rather than a port, and the only parity decision it carries is to dress it in
 * the app's actual materials: white surface, black Oswald heading, red[200] `ElevatedButton`.
 *
 * Copy stays literal. Nothing here claims a turnaround time or a guarantee — the two things the
 * site is not allowed to invent.
 */
export default function NotFound() {
  return (
    <NavigationShell>
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-16">
        <p className="font-body text-sm text-grey-600">404</p>
        <h1 className="mt-2 font-display text-4xl font-medium">Page not found</h1>
        <p className="mt-4 font-body text-base text-grey-600">
          We could not find that page. It may be a link from the old app, or a URL typed from memory.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={ROUTES.home} className={buttonClass('elevated', 'lg')}>
            Go to home
          </Link>
          <Link href={ROUTES.products} className={buttonClass('outlined', 'lg')}>
            Products
          </Link>
        </div>
      </div>
    </NavigationShell>
  )
}
