import type { Metadata } from 'next'
import { AuthForm, AuthHeading, AuthLink, type AuthField } from '@/components/auth/AuthForm'
import { GoogleButton, OrRule } from '@/components/auth/GoogleButton'
import { signUpAction } from '@/lib/auth/actions'
import { ROUTES, safeNextPath, searchValue } from '@/lib/routes'

export const metadata: Metadata = {
  title: 'Create Account',
  description: 'Create a Custom Ware Clothes account to place a made-to-order garment.',
  robots: { index: false, follow: false },
}

/**
 * Ported from `Web/Screens/auth/Signup.dart` — same six fields in the same order (email first,
 * then full name: `Signup.dart:219` and `:239`), same validators, same messages.
 * `full_name`, `phone` and `address` are written into `auth.users.user_metadata` exactly as the
 * Flutter app writes them, because its admin screens read them from there.
 *
 * Every field carries `tone: 'signup'` and a `leadingIcon`: `Signup.dart:432-463` defines its own
 * `InputDecoration` — grey[700] label, grey[700] `prefixIcon`, redAccent[100] focus border — rather
 * than sharing the one the other three auth screens use. Those two differences are the only reason
 * the signup form looks like a different form.
 */
const FIELDS: AuthField[] = [
  {
    name: 'email',
    label: 'Email',
    type: 'email',
    autoComplete: 'email',
    required: true,
    tone: 'signup',
    leadingIcon: 'email_outlined',
  },
  {
    name: 'fullName',
    label: 'Full Name',
    autoComplete: 'name',
    required: true,
    maxLength: 120,
    tone: 'signup',
    leadingIcon: 'person_outline',
  },
  {
    name: 'phone',
    label: 'Phone Number',
    type: 'tel',
    autoComplete: 'tel',
    required: true,
    pattern: '(\\+251[0-9]{9}|09[0-9]{8})',
    hint: 'Enter a valid Ethiopian number (+251xxxxxxxxx or 09xxxxxxxx)',
    tone: 'signup',
    leadingIcon: 'phone_outlined',
  },
  {
    name: 'address',
    label: 'Address',
    autoComplete: 'street-address',
    required: true,
    maxLength: 400,
    tone: 'signup',
    leadingIcon: 'home_outlined',
  },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    autoComplete: 'new-password',
    required: true,
    minLength: 8,
    maxLength: 72,
    hint: 'At least 8 characters, one uppercase letter, one number and one special character',
    tone: 'signup',
    leadingIcon: 'lock_outline',
  },
  {
    name: 'confirmPassword',
    label: 'Confirm Password',
    type: 'password',
    autoComplete: 'new-password',
    required: true,
    maxLength: 72,
    tone: 'signup',
    leadingIcon: 'lock_outline',
  },
]

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function RegisterPage({ searchParams }: Props) {
  const params = await searchParams
  const next = safeNextPath(searchValue(params.next))

  return (
    <>
      <AuthHeading title="Create Account" />

      <AuthForm
        action={signUpAction}
        fields={FIELDS}
        submitLabel="Register"
        next={next}
        messageStyle="text"
        errorColor="accent"
      >
        <OrRule />
        <GoogleButton label="Sign up with Google" next={next} />
        <div className="mt-6 flex justify-center">
          <AuthLink href={`${ROUTES.login}?next=${encodeURIComponent(next)}`}>
            Already have an account?
          </AuthLink>
        </div>
      </AuthForm>
    </>
  )
}
