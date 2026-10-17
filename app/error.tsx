'use client'

import { Button } from '@/components/ui'
import { CONTACT } from '@/lib/contact'

/**
 * Deliberately *not* wrapped in `NavigationShell`. This boundary renders in place
 * of a failed subtree, and if the failure came from the shell itself — the cart
 * count, a Supabase read in the layout — re-rendering the shell here would throw
 * again and leave the visitor with a blank page instead of this one.
 *
 * No loom metaphors and no reassurance the code cannot back up: the digest reference is the
 * only diagnostic shown, because reflecting `error.message` into the page would put a
 * third-party string inside our own domain's chrome.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-16">
      <p className="font-body text-sm text-grey-600">Something went wrong</p>
      <h1 className="mt-2 font-display text-4xl font-medium">This page could not load</h1>
      <p className="mt-4 font-body text-base text-grey-600">
        Trying again usually clears it. If it keeps happening, you can reach the shop on{' '}
        {CONTACT.phoneLabel}.
      </p>
      {error.digest && <p className="mt-3 spec text-xs text-grey-500">Ref: {error.digest}</p>}
      <div className="mt-8">
        <Button onClick={reset} size="lg">
          Try again
        </Button>
      </div>
    </div>
  )
}
