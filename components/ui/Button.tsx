import clsx from 'clsx'

type Variant = 'elevated' | 'accent' | 'ink' | 'outlined' | 'text'
type Size = 'sm' | 'md' | 'lg'

/**
 * Material's button roles as this app actually uses them.
 *
 * Labels are *not* uppercased. Flutter renders `Text(...)` verbatim, and the live app proves it:
 * "Explore Products", "Contact Us", "Go back", "Sign Up" all appear in mixed case. Any uppercase
 * left in the Next tree came from the design system this replaced, not from the app.
 */
const base =
  'inline-flex items-center justify-center gap-2 font-body font-medium ' +
  'rounded-[var(--radius-control)] transition-colors select-none ' +
  'disabled:pointer-events-none disabled:opacity-38'

/* Each variant names the Dart that sets it. Anything the Flutter theme supplies by
   inheritance is called out, because `main.dart:422-435` sets only four properties and most
   unstyled widgets in this app are silently picking up red[200]. */
const variants: Record<Variant, string> = {
  /* ElevatedButton with `backgroundColor` never set → colorScheme.primary red[200], and
     onPrimary white. That is review_page's Submit and profile_page's Payment History button —
     the two places the old app looks like a different brand because nobody styled them. */
  elevated: 'bg-primary text-on-primary shadow-[var(--shadow-e2)] hover:bg-primary-300',
  /* The auth submit: an explicit ButtonStyle of redAccent[100] on black, radius 8. */
  accent: 'bg-accent text-on-surface shadow-[var(--shadow-e2)] hover:bg-primary',
  /* The nav's Sign Up: `ElevatedButton.icon` with backgroundColor black, foregroundColor
     red[200]. Inverted from every other button in the app. */
  ink: 'bg-on-surface text-primary shadow-[var(--shadow-e2)] hover:bg-grey-800',
  /* OutlinedButton — 'Learn More', 'View Payment History'. red[200] side and label. */
  outlined: 'border border-primary bg-surface text-primary shadow-none hover:bg-grey-050',
  /* TextButton — 'Forgot Password?' and every auth link. Transparent, red[200] label. */
  text: 'bg-transparent text-primary shadow-none hover:bg-grey-100',
}

const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-9 px-4 text-sm',
  /* The Dart's own shape: `padding: EdgeInsets.symmetric(vertical: 16)` on a 16px bold label,
     which measures 48 tall. Used by all four auth submits. */
  lg: 'h-12 px-6 text-base font-bold',
}

export function buttonClass(variant: Variant = 'elevated', size: Size = 'md', className?: string) {
  return clsx(base, variants[variant], sizes[size], className)
}

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: Size
}

export function Button({ variant = 'elevated', size = 'md', className, ...rest }: Props) {
  return <button {...rest} className={buttonClass(variant, size, className)} />
}
