import clsx from 'clsx'
import { TibebBand } from '@/components/tibeb'

/**
 * Every card opens with a woven edge. It is the single most repeated element
 * of the identity, so it lives here rather than at each call site.
 */
export function Card({
  className,
  children,
  woven = true,
  variant = 'card-edge',
}: {
  className?: string
  children: React.ReactNode
  woven?: boolean
  variant?: 'card-edge' | 'nav' | 'rule'
}) {
  return (
    <div
      className={clsx(
        'overflow-hidden rounded-[var(--radius-card)] bg-teff shadow-[var(--shadow-card)]',
        'border border-teff-3',
        className,
      )}
    >
      {woven && <TibebBand variant={variant} />}
      {children}
    </div>
  )
}

export function SectionLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p
      className={clsx(
        'font-mono text-xs uppercase tracking-[0.22em] text-ink-40',
        className,
      )}
    >
      {children}
    </p>
  )
}
