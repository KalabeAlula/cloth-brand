'use client'

import { useActionState, useEffect, useRef } from 'react'
import { useFormStatus } from 'react-dom'
import Link from 'next/link'
import clsx from 'clsx'
import { Field, PasswordField, type MaterialIconName } from '@/components/ui'
import type { FormResult } from '@/lib/auth/schemas'

export type AuthField = {
  name: string
  label: string
  type?: 'text' | 'email' | 'password' | 'tel'
  autoComplete?: string
  required?: boolean
  /** Native constraint so an empty or malformed field is caught before a round-trip. */
  pattern?: string
  minLength?: number
  maxLength?: number
  hint?: string
  monospace?: boolean
  placeholder?: string
  /** Which `InputDecoration` recipe the field copies. See `components/ui/Field.tsx`. */
  tone?: 'standard' | 'signup'
  /** `Signup.dart` gives every field a grey[700] `prefixIcon`; the other three screens do not. */
  leadingIcon?: MaterialIconName
}

/**
 * How a screen reports a form-level failure. The four auth screens split into two recipes and
 * neither is a guess:
 *
 * - `text` — a bare centred `Text`, no box, *below* the submit button. `LoginWeb.dart:195-203`
 *   paints it in red[200]; `Signup.dart:147-158` paints the same slot in `Colors.redAccent`.
 * - `plate` — a `Container` with `padding: all(12)`, `margin-bottom: 16`, `radius 8` and a
 *   1px border, *above* the button. `ForgotPassword.dart:90-107` and `ResetPassword.dart:86-103`:
 *   red[50] fill, red[200] side, red[700] label.
 *
 * A success message always uses the plate, because that is the only success recipe in the Dart
 * (green[50]/green[200]/green[700], `ForgotPassword.dart:110-127`) — the login `?sent=` notice
 * borrows it rather than inventing a third box.
 */
type MessageStyle = 'text' | 'plate'

const PLATE = {
  error: 'border-primary bg-primary-050 text-primary-700',
  success: 'border-success-200 bg-success-050 text-success-700',
} as const

/**
 * One form shell for all four auth screens. Validation is declared twice on purpose: the
 * native attributes give instant feedback with no JavaScript, and the same rules run again
 * in the server action, which is the only copy that can be trusted.
 */
export function AuthForm({
  action,
  fields,
  submitLabel,
  next,
  notice,
  formError,
  messageStyle = 'plate',
  errorColor = 'primary',
  beforeSubmit,
  children,
}: {
  action: (prev: FormResult | null, formData: FormData) => Promise<FormResult | void>
  fields: AuthField[]
  submitLabel: string
  next?: string
  notice?: string
  formError?: string
  messageStyle?: MessageStyle
  errorColor?: 'primary' | 'accent'
  /** Sits between the last field and the button — where Flutter puts "Forgot Password?". */
  beforeSubmit?: React.ReactNode
  children?: React.ReactNode
}) {
  const [state, formAction] = useActionState(
    async (prev: FormResult | null, payload: FormData) => (await action(prev, payload)) ?? null,
    null,
  )

  const shown = state?.formError ?? formError
  const shownNotice = state?.notice ?? notice
  const messageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (shown) messageRef.current?.focus()
  }, [shown])

  return (
    <>
      <form action={formAction as unknown as (formData: FormData) => void} className="flex flex-col gap-4">
      {next && <input type="hidden" name="next" value={next} />}

      {messageStyle === 'plate' && shown && (
        <Plate ref={messageRef} kind="error" role="alert">
          {shown}
        </Plate>
      )}
      {messageStyle === 'plate' && shownNotice && <Plate kind="success">{shownNotice}</Plate>}

      {fields.map((f) =>
        f.type === 'password' ? (
          <PasswordField key={f.name} {...f} error={state?.fieldErrors?.[f.name]} />
        ) : (
          <Field key={f.name} type={f.type ?? 'text'} {...f} error={state?.fieldErrors?.[f.name]} />
        ),
      )}

      {beforeSubmit}

      <SubmitButton label={submitLabel} />

      {messageStyle === 'text' && (
        <>
          {shownNotice && (
            <p className="mt-4 text-center font-body text-sm text-grey-600">{shownNotice}</p>
          )}
          {shown && (
            <div
              ref={messageRef}
              tabIndex={-1}
              role="alert"
              className={clsx(
                'mt-4 text-center font-body text-sm outline-none',
                errorColor === 'accent' ? 'text-accent-plain' : 'text-primary',
              )}
            >
              {shown}
            </div>
          )}
        </>
      )}

      </form>

      {children}
    </>
  )
}

/** `Container(padding: all(12), marginBottom: 16, radius 8, border 1px)` — the forgot/reset plate. */
function Plate({
  kind,
  children,
  ...rest
}: {
  kind: keyof typeof PLATE
  children: React.ReactNode
  ref?: React.Ref<HTMLDivElement>
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'ref'>) {
  return (
    <div
      className={clsx(
        'mb-4 rounded-[var(--radius-control)] border p-3 text-center font-body text-sm',
        PLATE[kind],
      )}
      {...rest}
    >
      {children}
    </div>
  )
}

/** ElevatedButton: redAccent[100] fill, black label, radius 8, vertical 16, Roboto 16 bold. */
function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-2 inline-flex h-14 w-full items-center justify-center rounded-[var(--radius-control)] bg-accent font-body text-base font-bold text-on-surface shadow-[var(--shadow-e2)] transition-colors hover:bg-primary disabled:pointer-events-none disabled:opacity-38"
    >
      {pending ? <Spinner /> : label}
    </button>
  )
}

/** CircularProgressIndicator(strokeWidth: 2) in a 20×20 box, as the Dart renders while pending. */
function Spinner() {
  return (
    <span
      role="status"
      aria-label="Working"
      className="h-5 w-5 animate-spin rounded-full border-2 border-on-surface border-t-transparent"
    />
  )
}

/**
 * The heading block every auth screen opens with — Oswald 36 at w500, centred, exactly as
 * `LoginWeb.dart:77-90` renders it. `ForgotPassword.dart:54-61` adds the grey[600] 14 sub-line.
 */
export function AuthHeading({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-10 text-center">
      <h1 className="font-display text-5xl font-medium">{title}</h1>
      {sub && <p className="mt-4 font-body text-sm text-grey-600">{sub}</p>}
    </div>
  )
}

/** Material TextButton: transparent, red[200] Roboto 14 label, 8px radius, 12px horizontal pad. */
export function AuthLink({
  href,
  children,
  className,
}: {
  href: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <Link
      href={href}
      className={clsx(
        'inline-flex h-10 items-center justify-center rounded-[var(--radius-control)] px-3',
        'font-body text-sm text-primary transition-colors hover:bg-grey-100',
        className,
      )}
    >
      {children}
    </Link>
  )
}
