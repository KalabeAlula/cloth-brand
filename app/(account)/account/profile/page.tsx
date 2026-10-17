import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Button, Card, CardTitle, Icon } from '@/components/ui'
import { requireProfile } from '@/lib/supabase/server'
import { signOutAction } from '@/lib/auth/actions'
import { ROUTES } from '@/lib/routes'

export const metadata: Metadata = {
  title: 'Profile',
  description: 'Your Custom Ware Clothes account details.',
  robots: { index: false, follow: false },
}

/**
 * Ported from `Web/Screens/profile/profile_page.dart` — read-only.
 *
 * The Dart has an edit toggle (`_isEditing`) that re-enables three fields and writes them through
 * `userViewModel.updateUser`. That arrives with the account package; until then every field renders
 * in the app's *disabled* state, which is the state a customer sees 99% of the time anyway. Email is
 * `enabled: false` unconditionally in the Dart, so it stays that way whatever this becomes.
 *
 * Cards are the app's only grey-filled ones: `Card(color: Colors.grey[200])` with radius 12 and
 * `EdgeInsets.all(24)`, headings in Oswald 20 bold. `_buildTextField` (`:506-544`) is not the auth
 * field — no outline at all (`BorderSide.none`), a bare 14px label *above* the box instead of a
 * floating one, and a white fill sitting on the grey card.
 *
 * Two of the Dart's four cards are absent, and they are absent because the features are: Cart
 * Summary needs the cart provider (package 7) and Payment History needs the payment screens. A
 * `\$0.00` checkout button that goes nowhere is not parity, it is a dead link.
 */
export default async function ProfilePage() {
  const session = await requireProfile()
  if (!session) redirect(`${ROUTES.login}?next=${encodeURIComponent(ROUTES.profile)}`)

  const { user } = session
  const meta = user.user_metadata

  const fields = [
    { label: 'Full Name', name: 'full_name', value: text(meta.full_name) },
    { label: 'Email', name: 'email', value: user.email ?? '' },
    { label: 'Phone', name: 'phone', value: text(meta.phone) },
    { label: 'Address', name: 'address', value: text(meta.address), multiline: true },
  ]

  return (
    /* `Center` + `ConstrainedBox(maxWidth: 1200)`, then `Padding(all: isMobile ? 16 : 24)` where
       isMobile is *content* width < 768 — inside a 1200 cap that is the same test as the viewport's,
       so `md:` is exact here. */
    <div className="mx-auto w-full max-w-[1200px] p-4 md:p-6">
      <h1 className="font-display text-[28px] leading-[normal] font-bold text-on-surface md:text-4xl">
        My Profile
      </h1>
      <p className="mt-2 font-body text-base text-grey-800">
        Manage your account information and orders
      </p>

      <div className="mt-8 flex flex-col gap-6 md:flex-row md:items-start">
        <div className="flex flex-col gap-6 md:flex-[3]">
          <Card className="bg-grey-200 p-6 shadow-[var(--shadow-e1)]">
            <div className="flex items-center justify-between">
              <CardTitle as="h2">Personal Information</CardTitle>
              {/* `IconButton(icon: Icon(Icons.edit, color: Colors.red[200]))` — 24px glyph in a 48px
                  touch target, and it is inert until the save action exists. */}
              <span className="flex h-12 w-12 items-center justify-center text-primary">
                <Icon name="edit" />
              </span>
            </div>

            <div className="mt-6 flex flex-col gap-4">
              {fields.map((f) => (
                <label key={f.label} className="flex flex-col gap-2">
                  <span className="font-body text-sm text-on-surface">{f.label}</span>
                  {f.multiline ? (
                    <textarea
                      readOnly
                      rows={3}
                      defaultValue={f.value}
                      name={f.name}
                      className="resize-none rounded-[var(--radius-control)] bg-surface px-3 py-3.5 font-body text-sm text-on-surface"
                    />
                  ) : (
                    <input
                      readOnly
                      type="text"
                      defaultValue={f.value}
                      name={f.name}
                      className="rounded-[var(--radius-control)] bg-surface px-3 py-3.5 font-body text-sm text-on-surface"
                    />
                  )}
                </label>
              ))}
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-6 md:flex-[2]">
          <form action={signOutAction}>
            {/* `ElevatedButton.icon` with `minimumSize: Size(double.infinity, 48)`, red[200] on white,
                and no confirmation dialog — the app signs you out on the first tap. */}
            <Button variant="elevated" className="h-12 w-full">
              <Icon name="logout" />
              Logout
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}

function text(raw: unknown): string {
  return typeof raw === 'string' ? raw : ''
}
