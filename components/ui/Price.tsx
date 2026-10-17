import clsx from 'clsx'

/**
 * Ethiopian Birr, formatted the way `utils/currency_formatter.dart`'s `formatCurrency` does it:
 * `'Br ${amount.toStringAsFixed(2)}'`.
 *
 * Two things that look like oversights and are reproductions:
 *
 *   No thousands separator. `toStringAsFixed` never groups, so the Flutter app prints
 *   `Br 1250.00` on a hoodie order and `Br 21600.00` on a bulk one. Grouping is better, but it
 *   makes the two apps disagree on the same number, which is the one thing the admin-round-trip
 *   acceptance gate cannot tolerate.
 *
 *   A plain space, not a thin space.
 *
 * The app itself is inconsistent about this — `price_summary.dart` and `product_card_customizable`
 * write `'\Br...'` with no space at all, and `profile_page` / `checkout_success_page` print `$`
 * for a Birr-priced store. This component follows the named formatter, which is the closest thing
 * the old app has to a canonical one.
 */
export function formatETB(amount: number): string {
  return `Br ${amount.toFixed(2)}`
}

export function Price({
  amount,
  className,
  as: Tag = 'span',
}: {
  amount: number
  className?: string
  as?: 'span' | 'p' | 'div' | 'li'
}) {
  return (
    <Tag className={clsx('spec font-semibold text-on-surface', className)}>{formatETB(amount)}</Tag>
  )
}
