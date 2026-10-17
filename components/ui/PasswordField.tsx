'use client'

import { useState } from 'react'
import clsx from 'clsx'
import { Field, type FieldProps } from './Field'
import { Icon } from './icons'

/**
 * The password field with Flutter's visibility toggle.
 *
 * The icon logic is inverted from the usual web convention and reproduced as-is, because 1:1
 * means 1:1: `LoginWeb.dart:120-127` shows `Icons.visibility` (open eye) *while the value is
 * hidden* and `Icons.visibility_off` once it is revealed.
 *
 * The suffix colour follows the field's `tone`, because the app is not consistent about it:
 * `LoginWeb` and `ResetPassword` colour theirs `Colors.black`, `Signup` uses grey[600], and
 * `change_password_widget.dart` has no reveal toggle at all.
 */
export function PasswordField({ tone = 'standard', ...props }: FieldProps) {
  const [hidden, setHidden] = useState(true)

  return (
    <Field
      {...props}
      tone={tone}
      type={hidden ? 'password' : 'text'}
      trailing={
        <button
          type="button"
          onClick={() => setHidden((v) => !v)}
          aria-label={hidden ? 'Show password' : 'Hide password'}
          aria-pressed={!hidden}
          className={clsx(
            'flex h-12 w-11 items-center justify-center transition-colors',
            tone === 'signup' ? 'text-grey-600 hover:text-grey-800' : 'text-on-surface',
          )}
        >
          <Icon name={hidden ? 'visibility' : 'visibility_off'} />
        </button>
      }
    />
  )
}
