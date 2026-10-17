import { NavigationShell } from '@/components/layout/NavigationShell'
import { getVerifiedUser } from '@/lib/supabase/server'

/**
 * The only layout that hands the nav a display name, because it is the only subtree where the
 * user is already known: middleware verifies the token for every `/account` path before this
 * renders, so `getVerifiedUser()` costs one hop here that the page below was going to pay anyway
 * (`cache()` makes it literally the same promise).
 *
 * `(shop)/layout.tsx` deliberately does not do this. Doing it there would turn the landing page
 * from a static render into a per-request GoTrue round-trip.
 *
 * The name comes from `user_metadata`, which `signUpAction` writes and the profile form updates —
 * display only. It is never read for access control: `raw_user_meta_data` is user-editable and
 * appears in the JWT, so anything that grants permission from it can be forged.
 */
export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await getVerifiedUser()
  const fullName = user?.user_metadata?.full_name

  return (
    <NavigationShell fullName={typeof fullName === 'string' ? fullName : undefined}>
      {children}
    </NavigationShell>
  )
}
