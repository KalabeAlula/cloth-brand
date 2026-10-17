import Link from 'next/link'
import { Icon } from '@/components/ui'

/**
 * The auth frame, reproduced from `LoginWeb.dart:47-75` (and the same shape in Signup,
 * ForgotPassword and ResetPassword).
 *
 * Two things here are easy to get wrong by assuming:
 *
 * - **There is no AppBar.** The screen is a `Scaffold` whose body is a `Stack`: a
 *   `Positioned(top: 16, left: 16)` `IconButton` floating over the content. A header bar —
 *   sticky, elevated, whatever — would add a surface the app never paints, so the arrow is
 *   absolutely positioned instead.
 * - **The column is vertically centred**, not top-aligned: `Center` + `SingleChildScrollView`
 *   with `EdgeInsets.symmetric(horizontal: 24)` inside `ConstrainedBox(maxWidth: 400)`, and the
 *   form `Column` itself has `mainAxisAlignment: center`. `items-center` plus the padding
 *   reproduces that and still scrolls when the field list exceeds the viewport.
 *
 * No `NavigationShell` and no bottom bar — the Flutter auth routes have neither, and a fixed bar
 * would sit on top of the submit button on a phone.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="relative min-h-dvh bg-surface text-on-surface">
      <Link
        href="/"
        aria-label="Back to Home"
        className="absolute left-4 top-4 z-10 flex h-12 w-12 items-center justify-center rounded-full text-on-surface transition-colors hover:bg-grey-100"
      >
        <Icon name="arrow_back" />
      </Link>

      <div className="flex min-h-dvh items-center">
        <div className="mx-auto w-full max-w-[400px] px-6 py-16">{children}</div>
      </div>
    </main>
  )
}
