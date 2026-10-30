import { NextResponse } from 'next/server'
import { getVerifiedUser, getProfile } from '@/lib/supabase/server'
import { getCart } from '@/lib/data/cart'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const user = await getVerifiedUser()
    if (!user) {
      return NextResponse.json({
        signedIn: false,
        fullName: null,
        isAdmin: false,
        cartCount: 0,
      })
    }

    const profile = await getProfile(user.id)
    const fullName =
      profile?.fullname ??
      user.user_metadata?.full_name ??
      user.email?.split('@')[0] ??
      'User'

    const role = (
      profile?.role ??
      user.user_metadata?.role ??
      (user.app_metadata as Record<string, unknown>)?.role
    ) as string | undefined

    const isAdmin = typeof role === 'string' && role.toLowerCase() === 'admin'

    let cartCount = 0
    try {
      const cart = await getCart(user.id)
      cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)
    } catch {
      cartCount = 0
    }

    return NextResponse.json({
      signedIn: true,
      fullName,
      isAdmin,
      cartCount,
    })
  } catch (error) {
    console.error('[/api/auth/me] error:', error)
    return NextResponse.json({
      signedIn: false,
      fullName: null,
      isAdmin: false,
      cartCount: 0,
    })
  }
}
