import type { Metadata } from 'next'
import { AuthForm, AuthHeading, AuthLink, type AuthField } from '@/components/auth/AuthForm'
import { forgotPasswordAction } from '@/lib/auth/actions'
import { ROUTES } from '@/lib/routes'

export const metadata: Metadata = {
  title: 'Reset Password',
  description: 'Send yourself a reset link for your Custom Ware Clothes account.',
  robots: { index: false, follow: false },
}

/** Ported from `Web/Screens/auth/ForgotPassword.dart` — which is titled "Reset Password". */
const FIELDS: AuthField[] = [
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', required: true },
]

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthHeading
        title="Reset Password"
        sub="Enter your email address and we'll send you a link to reset your password."
      />

      <AuthForm action={forgotPasswordAction} fields={FIELDS} submitLabel="Send Reset Link">
        <div className="mt-6 flex justify-center">
          <AuthLink href={ROUTES.login}>Back to Login</AuthLink>
        </div>
      </AuthForm>
    </>
  )
}
