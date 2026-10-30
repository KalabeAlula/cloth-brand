import { NavigationShell } from '@/components/layout/NavigationShell'
import { getVerifiedUser, getProfile } from '@/lib/supabase/server'
import { getCart } from '@/lib/data/cart'

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await getVerifiedUser()
  let fullName: string | undefined
  let isAdmin = false
  let cartCount = 0

  if (user) {
    const profile = await getProfile(user.id)
    fullName =
      profile?.fullname ??
      user.user_metadata?.full_name ??
      user.email?.split('@')[0] ??
      'User'

    const role = (
      profile?.role ??
      user.user_metadata?.role ??
      (user.app_metadata as Record<string, unknown>)?.role
    ) as string | undefined

    isAdmin = typeof role === 'string' && role.toLowerCase() === 'admin'

    try {
      const cart = await getCart(user.id)
      cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)
    } catch {
      cartCount = 0
    }
  }

  return (
    <NavigationShell
      fullName={fullName}
      isAdmin={isAdmin}
      cartCount={cartCount}
      signedIn={Boolean(user)}
    >
      {children}
    </NavigationShell>
  )
}
