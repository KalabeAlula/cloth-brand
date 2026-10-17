import Image from 'next/image'
import { googleSignInAction } from '@/lib/auth/actions'

/**
 * `widgets/auth/google_auth_button.dart:28-40` — full-width ElevatedButton, white fill,
 * black87 label, radius 8, grey[300] 1px outline, vertical 16 padding, elevation 0. The content
 * is the 24×24 google-logo.png, a 12 px gap, then the label in Roboto 16 w500.
 *
 * Its own `<form>`, because it posts a different action than the credentials form and a form
 * nested inside a form is invalid HTML. No `useActionState`: success leaves the page immediately,
 * and failure comes back as `?auth_error=` on `/login`.
 */
export function GoogleButton({ label, next }: { label: string; next?: string }) {
  return (
    <form action={googleSignInAction} className="mt-6">
      {next && <input type="hidden" name="next" value={next} />}
      <button
        type="submit"
        className="flex h-14 w-full items-center justify-center gap-3 rounded-[var(--radius-control)] border border-grey-300 bg-surface font-body text-base font-medium text-black-87 transition-colors hover:bg-grey-100"
      >
        <Image src="/google-logo.png" alt="" width={24} height={24} />
        {label}
      </button>
    </form>
  )
}

/** `Row[Expanded(Divider), Text('OR', grey[600] 14), Expanded(Divider)]` from LoginWeb.dart:220. */
export function OrRule() {
  return (
    <div className="mt-6 flex items-center" aria-hidden="true">
      <span className="h-px flex-1 bg-grey-300" />
      <span className="px-4 font-body text-sm text-grey-600">OR</span>
      <span className="h-px flex-1 bg-grey-300" />
    </div>
  )
}
