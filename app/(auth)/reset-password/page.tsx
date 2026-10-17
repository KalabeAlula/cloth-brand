import type { Metadata } from 'next'
import { AuthForm, AuthHeading, AuthLink, type AuthField } from '@/components/auth/AuthForm'
import { resetPasswordAction } from '@/lib/auth/actions'
import { getVerifiedUser } from '@/lib/supabase/server'
import { ROUTES } from '@/lib/routes'

export const metadata: Metadata = {
  title: 'Choose a New Password',
  description: 'Set a new password for your Custom Ware Clothes account.',
  robots: { index: false, follow: false },
}

/** Ported from `Web/Screens/auth/ResetPassword.dart`. */
const FIELDS: AuthField[] = [
  {
    name: 'password',
    label: 'New Password',
    type: 'password',
    autoComplete: 'new-password',
    required: true,
    minLength: 8,
    maxLength: 72,
    hint: 'At least 8 characters, one uppercase letter, one number and one special character',
  },
  {
    name: 'confirmPassword',
    label: 'Confirm Password',
    type: 'password',
    autoComplete: 'new-password',
    required: true,
    maxLength: 72,
  },
]

export default async function ResetPasswordPage() {
  // The recovery link is exchanged at /auth/callback, which puts a session in the cookies before
  // this page renders. No session therefore means the link was never followed — or it expired,
  // which is the `isTokenValid == false` branch Flutter renders in ResetPassword.dart:75-78.
  const user = await getVerifiedUser()

  if (!user) {
    return (
      <>
        <AuthHeading title="Reset Password" sub="We couldn't verify your reset link." />
        <div className="flex justify-center">
          <AuthLink href={ROUTES.forgotPassword}>Send a New Link</AuthLink>
          <AuthLink href={ROUTES.login}>Back to Login</AuthLink>
        </div>
      </>
    )
  }

  return (
    <>
      <AuthHeading title="Reset Password" sub="Enter your new password below." />

      {/* No `next` field here: resetPasswordAction always lands on the profile, and a reset is
          exactly the moment a stale ?next= from a two-hour-old tab should not be honoured. */}
      <AuthForm action={resetPasswordAction} fields={FIELDS} submitLabel="Update Password">
        <div className="mt-6 flex justify-center">
          <AuthLink href={ROUTES.login}>Go to Login</AuthLink>
        </div>
      </AuthForm>
    </>
  )
}
