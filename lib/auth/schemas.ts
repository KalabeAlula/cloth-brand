import { z } from 'zod'

/**
 * The rules the Flutter app enforces (`Web/Screens/auth/Signup.dart:205-345`), kept
 * identical on purpose: an account created in the old app must be able to sign in to
 * the new one, and a password that passes here must pass there.
 *
 * These run on the server as well as in the browser. The client copy is for feel;
 * without the server copy, `curl` is the client.
 */
export const ETHIOPIAN_PHONE = /^(\+251[0-9]{9}|09[0-9]{8})$/
export const SPECIAL_CHARS = /[!@#$%^&*(),.?":{}|<>]/

const email = z.string().trim().min(1, 'Please enter your email').email('Please enter a valid email')

const password = z
  .string()
  .min(1, 'Please enter your password')
  // Deliberately not min(8) here: existing accounts predate the signup rules, and a
  // login form that re-validates strength would lock its own users out.
  .max(72, 'Password must be at most 72 characters')

const newPassword = password
  .refine((v) => v.length >= 8, 'Password must be at least 8 characters')
  .refine((v) => /[A-Z]/.test(v), 'Password must contain at least one uppercase letter')
  .refine((v) => /[0-9]/.test(v), 'Password must contain at least one number')
  .refine((v) => SPECIAL_CHARS.test(v), 'Password must contain at least one special character')

export const loginSchema = z.object({ email, password })

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(1, 'Please enter your full name').max(120),
    email,
    phone: z
      .string()
      .trim()
      .min(1, 'Please enter your phone number')
      .regex(ETHIOPIAN_PHONE, 'Enter a valid Ethiopian number (+251xxxxxxxxx or 09xxxxxxxx)'),
    address: z.string().trim().min(1, 'Please enter your address').max(400),
    password: newPassword,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export const forgotSchema = z.object({ email })

export const resetSchema = z
  .object({ password: newPassword, confirmPassword: z.string().min(1, 'Please confirm your password') })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
export type ResetInput = z.infer<typeof resetSchema>

/**
 * What a server action hands back to the form. `formError` is the one banner above the
 * fields (credentials rejected, email send failed); `fieldErrors` maps to inputs.
 */
export type FormResult = {
  ok?: boolean
  notice?: string
  formError?: string
  fieldErrors?: Record<string, string>
}

export function fieldErrors(error: z.ZodError): FormResult['fieldErrors'] {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path[0]
    if (typeof key === 'string' && !out[key]) out[key] = issue.message
  }
  return out
}

/**
 * Copy for the fixed `?auth_error=` codes the callback and the Google action can set.
 * Unknown values render nothing — see the note at the top of lib/auth/callback.ts.
 */
const AUTH_ERROR_COPY: Record<string, string> = {
  provider: 'Google sign-in did not complete. Try again, or use your email and password.',
  link: 'That link did not work. It may already be used or expired — send yourself a new one.',
  token: 'That link was missing its sign-in token. Send yourself a new one.',
}

export function authErrorCopy(raw: string | null | undefined): string | undefined {
  return raw ? AUTH_ERROR_COPY[raw] : undefined
}

/**
 * GoTrue's own failures, translated. Matched on the lowercased message the way
 * `_getRegistrationErrorMessage` does, because the SDK gives no error codes to switch on.
 */
export function authErrorMessage(raw: string | undefined, kind: 'signup' | 'login' | 'reset'): string {
  const m = (raw ?? '').toLowerCase()

  if (m.includes('email already') || m.includes('already registered') || m.includes('already exists')) {
    return 'An account with this email already exists. Please try signing in instead.'
  }
  if (m.includes('rate limit') || m.includes('too many')) {
    return 'Too many attempts — wait a minute and try again.'
  }
  if (m.includes('invalid login credentials') || m.includes('invalid email or password')) {
    return 'That email and password do not match an account.'
  }
  if (m.includes('email not confirmed')) {
    return 'Confirm your email first — check your inbox for the link we sent.'
  }
  if (m.includes('for testing purposes') || m.includes('external authentication')) {
    return 'This project has not finished its email setup. Sign in another way for now.'
  }
  // GoTrue's 500 `unexpected_failure` / "Error sending confirmation email" and "Error sending
  // recovery email" — the SMTP credential on the live project is broken, and a signup that
  // fails here rolls the whole user row back, so the customer must be able to retry.
  if (m.includes('error sending') && m.includes('email')) {
    return 'Our email service is not delivering right now. Try again in a few minutes.'
  }
  if (kind === 'reset' && (m.includes('invalid') || m.includes('expired'))) {
    return 'That reset link is no longer valid. Request a new one.'
  }
  return kind === 'signup'
    ? 'Registration failed. Please try again.'
    : 'Something went wrong. Please try again.'
}
