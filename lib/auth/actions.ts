'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { siteUrl } from '@/lib/env'
import { ROUTES, safeNextPath } from '@/lib/routes'
import {
  authErrorMessage,
  fieldErrors,
  forgotSchema,
  loginSchema,
  registerSchema,
  resetSchema,
  type FormResult,
} from '@/lib/auth/schemas'

/**
 * Auth server actions. Every one of them validates on the server, because the form on the
 * other side of the wire is a suggestion, not a contract.
 *
 * `next` is read back out of the submitted form rather than closed over, so a crafted
 * `?next=https://evil.example` cannot survive the round-trip — see safeNextPath.
 */

function formValue(formData: FormData, key: string): string {
  const v = formData.get(key)
  return typeof v === 'string' ? v : ''
}

export async function signInAction(
  _prev: FormResult | null,
  formData: FormData,
): Promise<FormResult> {
  const parsed = loginSchema.safeParse({
    email: formValue(formData, 'email'),
    password: formValue(formData, 'password'),
  })
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) }

  const supabase = await createSupabaseServerClient()
  const { error } = await supabase.auth.signInWithPassword(parsed.data)

  if (error) return { formError: authErrorMessage(error.message, 'login') }

  redirect(safeNextPath(formValue(formData, 'next')))
}

export async function signUpAction(
  _prev: FormResult | null,
  formData: FormData,
): Promise<FormResult> {
  const parsed = registerSchema.safeParse({
    fullName: formValue(formData, 'fullName'),
    email: formValue(formData, 'email'),
    phone: formValue(formData, 'phone'),
    address: formValue(formData, 'address'),
    password: formValue(formData, 'password'),
    confirmPassword: formValue(formData, 'confirmPassword'),
  })
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) }

  const { fullName, email, phone, address, ...password } = parsed.data

  const supabase = await createSupabaseServerClient()
  const { error } = await supabase.auth.signUp({
    email,
    ...password,
    // The Flutter app stores these three in user_metadata, and its admin screens read them
    // from there. Writing them anywhere else splits the customer record in two.
    options: {
      data: { full_name: fullName, phone, address },
      emailRedirectTo: `${siteUrl()}${ROUTES.authCallback}?next=${encodeURIComponent(ROUTES.profile)}`,
    },
  })

  if (error) return { formError: authErrorMessage(error.message, 'signup') }

  redirect(`${ROUTES.login}?next=${encodeURIComponent(ROUTES.profile)}&sent=1`)
}

export async function forgotPasswordAction(
  _prev: FormResult | null,
  formData: FormData,
): Promise<FormResult> {
  const parsed = forgotSchema.safeParse({ email: formValue(formData, 'email') })
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) }

  const supabase = await createSupabaseServerClient()
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl()}${ROUTES.authCallback}?next=${encodeURIComponent(ROUTES.resetPassword)}`,
  })

  if (error) return { formError: authErrorMessage(error.message, 'reset') }

  // GoTrue answers 200 whether or not the address exists, and that is the behaviour to
  // preserve here — confirming "this email is registered" to an anonymous caller is an
  // account enumeration oracle.
  return {
    ok: true,
    notice: 'If that email has an account, a reset link is on its way.',
  }
}

/**
 * Reached only from `/reset-password`, and only after `/auth/callback` has exchanged a
 * recovery code for a session. The new password goes through `updateUser`, never a
 * token-in-the-query-string endpoint.
 */
export async function resetPasswordAction(
  _prev: FormResult | null,
  formData: FormData,
): Promise<FormResult> {
  const parsed = resetSchema.safeParse({
    password: formValue(formData, 'password'),
    confirmPassword: formValue(formData, 'confirmPassword'),
  })
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) }

  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { formError: 'That reset link is no longer valid. Request a new one.' }
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) return { formError: authErrorMessage(error.message, 'reset') }

  revalidatePath(ROUTES.profile)
  redirect(ROUTES.profile)
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect(ROUTES.home)
}

/**
 * Google sign-in, started from a server action so the PKCE code verifier is written by the
 * same server-side client that will exchange the code. Starting it from the browser is how
 * the verifier and the exchange end up in different places.
 *
 * Failures bounce back to `/login?auth_error=` rather than returning a `FormResult`, because
 * this button is a standalone form with no `useActionState` attached to read a return value.
 */
export async function googleSignInAction(formData: FormData) {
  const next = safeNextPath(formValue(formData, 'next'))
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${siteUrl()}${ROUTES.authCallback}?next=${encodeURIComponent(next)}` },
  })

  if (error || !data.url) {
    redirect(`${ROUTES.login}?auth_error=provider`)
  }

  redirect(data.url)
}

/**
 * Update user profile metadata.
 * Called from ProfileForm to update full_name, phone, and address.
 */
export async function updateProfileAction(
  _prev: FormResult | null,
  formData: FormData,
): Promise<FormResult> {
  const fullName = formValue(formData, 'fullName')
  const phone = formValue(formData, 'phone')
  const address = formValue(formData, 'address')

  if (!fullName || fullName.length < 2) {
    return { fieldErrors: { fullName: 'Full name must be at least 2 characters' } }
  }

  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { formError: 'Not authenticated' }
  }

  const { error } = await supabase.auth.updateUser({
    data: {
      full_name: fullName,
      phone,
      address,
    },
  })

  if (error) {
    return { formError: error.message || 'Failed to update profile. Please try again.' }
  }

  revalidatePath(ROUTES.profile)
  return { ok: true, notice: 'Profile updated successfully' }
}
