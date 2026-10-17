import clsx from 'clsx'
import { Icon, type MaterialIconName } from './icons'

export type FieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'prefix'> & {
  label: string
  error?: string
  hint?: string
  /** `Icons.*` name for the Material prefix icon. Only the signup form uses these. */
  leadingIcon?: MaterialIconName
  /** Rendered inside the trailing slot — password reveal, clear button. */
  trailing?: React.ReactNode
  /** Rendered in .spec mono — for phone numbers, txRefs, measurements. */
  monospace?: boolean
  /**
   * Which of the two auth `InputDecoration`s to copy. See the doc comment.
   */
  tone?: 'standard' | 'signup'
}

/**
 * Material's outlined text field. The Flutter app has two recipes for it and they are not
 * interchangeable, which is why `tone` exists rather than one correct-looking component:
 *
 *   standard — `LoginWeb.dart:299-331`, `ForgotPassword.dart`, `ResetPassword.dart`
 *     enabled grey[300] 1px · focused red[200] 1.5px · error red[200] 1px/1.5px
 *     label grey[600]
 *
 *   signup — `Signup.dart:432-464`
 *     enabled grey[300] 1px · focused redAccent[100] 1.5px · error redAccent[700] 1px/1.5px
 *     label grey[700]
 *
 * Both: `filled`, `fillColor: Colors.white`, radius 8, `contentPadding: vertical 16 / h 12`.
 *
 * Sizes come from Material 2's text theme rather than the call sites, because neither recipe sets
 * `style:` or `hintStyle:` on its `InputDecoration`: the entered text and the resting label are
 * `bodyText2` at 14px, and the floated label is that scaled by Material's 0.75, so 10.5px.
 *
 * The label carries a white background and sits on the border line, which is how Material fakes
 * the notch — no SVG mask involved.
 *
 * `placeholder=" "` is load-bearing: it is what `:placeholder-shown` uses to tell "empty" from
 * "has a value", so the label floats without any JavaScript.
 */
export function Field({
  label,
  error,
  hint,
  leadingIcon,
  trailing,
  monospace,
  tone = 'standard',
  className,
  id,
  type = 'text',
  ...rest
}: FieldProps) {
  const inputId = id ?? `f-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  const signup = tone === 'signup'

  return (
    <div className="flex flex-col gap-1">
      <div className="relative">
        {leadingIcon && (
          <Icon
            name={leadingIcon}
            className={clsx(
              'pointer-events-none absolute left-3 top-1/2 -translate-y-1/2',
              signup ? 'text-grey-700' : 'text-grey-600',
            )}
          />
        )}

        <input
          id={inputId}
          type={type}
          placeholder=" "
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-err` : hint ? `${inputId}-hint` : undefined}
          {...rest}
          className={clsx(
            'peer h-14 w-full rounded-[var(--radius-control)] border bg-surface text-sm text-on-surface',
            'transition-colors placeholder:text-grey-500',
            leadingIcon ? 'pl-12' : 'pl-3',
            trailing ? 'pr-12' : 'pr-3',
            monospace && 'spec',
            // 1px at rest, 1.5px on focus — Material's own widths, in both the clean and the
            // error state, so `focus:border-[1.5px]` covers all four corners of the matrix.
            error
              ? signup
                ? 'border-accent-700 focus:border-accent-700'
                : 'border-primary focus:border-primary'
              : signup
                ? 'border-grey-300 focus:border-accent'
                : 'border-grey-300 focus:border-primary',
            'focus:border-[1.5px] focus:outline-none',
            className,
          )}
        />

        <label
          htmlFor={inputId}
          className={clsx(
            'pointer-events-none absolute left-3 top-0 -translate-y-1/2 bg-surface px-1',
            'font-body text-sm transition-all',
            signup ? 'text-grey-700' : 'text-grey-600',
            signup ? 'peer-focus:text-accent' : 'peer-focus:text-primary',
            'peer-focus:text-[10.5px]',
            // Resting state: centred inside the field, at body size, no notch.
            'peer-placeholder-shown:top-1/2 peer-placeholder-shown:bg-transparent peer-placeholder-shown:px-0 peer-placeholder-shown:text-sm',
            leadingIcon && 'peer-placeholder-shown:left-12',
          )}
        >
          {label}
        </label>

        {trailing && (
          <div className="absolute right-1 top-1/2 -translate-y-1/2">{trailing}</div>
        )}
      </div>

      {hint && !error && (
        <p id={`${inputId}-hint`} className="px-3 text-xs text-grey-600">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={`${inputId}-err`}
          className={clsx('px-3 text-xs', signup ? 'text-accent-plain' : 'text-error')}
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  )
}
