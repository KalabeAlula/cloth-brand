import type { Metadata } from 'next'
import { AuthForm, AuthHeading, AuthLink, type AuthField } from '@/components/auth/AuthForm'
import { GoogleButton, OrRule } from '@/components/auth/GoogleButton'
import { signInAction } from '@/lib/auth/actions'
import { authErrorCopy } from '@/lib/auth/schemas'
import { ROUTES, safeNextPath, searchValue } from '@/lib/routes'

export const metadata: Metadata = {
  title: 'Login',
  description:
    'Sign in to Custom Ware Clothes to track an order, review your payment history and reorder a garment.',
  robots: { index: false, follow: false },
}

/** Ported from `Web/Screens/auth/LoginWeb.dart`. */
const FIELDS: AuthField[] = [
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', required: true },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    autoComplete: 'current-password',
    required: true,
  },
]

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams
  const next = safeNextPath(searchValue(params.next))

  return (
    <>
      <AuthHeading title="Login" />

      <AuthForm
        action={signInAction}
        fields={FIELDS}
        submitLabel="Login"
        next={next}
        messageStyle="text"
        notice={
          searchValue(params.sent)
            ? "We've sent a verification email to your address. Please check your inbox and verify your email to complete registration."
            : undefined
        }
        formError={authErrorCopy(searchValue(params.auth_error))}
        beforeSubmit={
          <div className="flex justify-end">
            <AuthLink href={ROUTES.forgotPassword}>Forgot Password?</AuthLink>
          </div>
        }
      >
        <OrRule />
        <GoogleButton label="Sign in with Google" next={next} />
        <div className="flex justify-center">
          <AuthLink href={`${ROUTES.register}?next=${encodeURIComponent(next)}`}>
            Don&apos;t have an account?
          </AuthLink>
        </div>
      </AuthForm>
    </>
  )
}
