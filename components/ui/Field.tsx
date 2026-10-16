import clsx from 'clsx'

type Props = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string
  error?: string
  hint?: string
  /** Rendered in .spec mono — for phone numbers, txRefs, measurements. */
  monospace?: boolean
}

export function Field({ label, error, hint, monospace, className, id, ...rest }: Props) {
  const inputId = id ?? `f-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={inputId}
        className="font-mono text-xs uppercase tracking-[0.14em] text-ink-70"
      >
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${inputId}-err` : hint ? `${inputId}-hint` : undefined}
        {...rest}
        className={clsx(
          'h-11 w-full rounded-[var(--radius-card)] border bg-teff px-3 text-base text-ink',
          'placeholder:text-ink-40 transition-colors',
          monospace && 'spec',
          error
            ? 'border-berbere'
            : 'border-teff-3 hover:border-ink-40 focus:border-ink',
          'focus:outline-none focus:ring-2 focus:ring-ochre focus:ring-offset-0',
          className,
        )}
      />
      {hint && !error && (
        <p id={`${inputId}-hint`} className="text-xs text-ink-40">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${inputId}-err`} className="text-xs font-medium text-berbere" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
