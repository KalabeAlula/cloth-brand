import clsx from 'clsx'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

const base =
  'inline-flex items-center justify-center gap-2 font-display font-bold uppercase tracking-tight ' +
  'rounded-[var(--radius-card)] transition-colors select-none ' +
  'disabled:opacity-45 disabled:pointer-events-none'

/* Ochre is the only filled surface in the system — it is the thread that
   catches the light on a woven border, so it is reserved for the one action
   a view asks for. Secondary and ghost stay ink-on-paper to keep it legible. */
const variants: Record<Variant, string> = {
  primary: 'bg-ochre text-ink hover:bg-ochre-dark',
  secondary: 'bg-transparent text-ink border border-ink hover:bg-ink hover:text-teff',
  ghost: 'bg-transparent text-ink-70 hover:text-ink hover:bg-teff-2',
  danger: 'bg-berbere text-teff hover:bg-ink',
}

const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-6 text-base',
}

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  return clsx(base, variants[variant], sizes[size], className)
}

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: Size
}

export function Button({ variant = 'primary', size = 'md', className, ...rest }: Props) {
  return <button {...rest} className={buttonClass(variant, size, className)} />
}
