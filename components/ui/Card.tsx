import clsx from 'clsx'

/**
 * Material `Card`.
 *
 * The app reaches for five different card recipes, so this component is the *default* one and
 * nothing more: white surface, Material 3's 12px radius, elevation 1. Call sites that need
 * grey[200] (`profile_page.dart` — the only grey-filled cards in the app), radius 16
 * (`services_about_section.dart`), or the dark grey[900] of the cart and the success screen pass
 * `className`, exactly as the Dart passes `color:` and `shape:`.
 *
 * Note the Flutter app runs with `useMaterial3` never set, which on Flutter 3.38 means it is
 * **true**: Material 3 defaults, not Material 2's. That is visible in the live app — an M2
 * `ElevatedButton` would print "EXPLORE PRODUCTS", and it does not. Anything here that would
 * differ between the two is commented at the call site that cares.
 */
export function Card({
  className,
  children,
  ...rest
}: React.HTMLAttributes<HTMLDivElement> & { children: React.ReactNode }) {
  return (
    <div
      className={clsx(
        'rounded-[var(--radius-card)] bg-surface text-on-surface shadow-[var(--shadow-e1)]',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}

/**
 * Card and section headings. `GoogleFonts.oswald(fontSize: 20, fontWeight: bold, color: black)`
 * is the single heading style the app repeats — cart drawer, profile cards, checkout panels,
 * payment rows. The landing's equivalent is Poppins 32 and lives at its own call site.
 */
export function CardTitle({
  className,
  children,
  as: Tag = 'h3',
}: {
  className?: string
  children: React.ReactNode
  as?: 'h2' | 'h3' | 'h4'
}) {
  return (
    <Tag className={clsx('font-display text-xl font-bold text-on-surface', className)}>
      {children}
    </Tag>
  )
}

/**
 * A Material `Divider`. Deliberately not opinionated about colour: the app's dividers run from
 * grey[300] to pure black (`profile_page.dart:344`) to `white30`, which is invisible on a white
 * scaffold, so the caller names the one it is copying.
 */
export function Divider({
  className,
  color = 'bg-grey-300',
}: {
  className?: string
  color?: string
}) {
  return <hr className={clsx('h-px w-full border-0', color, className)} />
}
