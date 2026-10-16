import clsx from 'clsx'

/**
 * Ethiopian Birr. Every amount on the site is ETB, and the symbol is a
 * prefix with a thin space — "Br 1,250.00", never "$1250" and never a
 * trailing "ETB" that pushes the number out of alignment in a column.
 */
export function formatETB(amount: number): string {
  return `Br\u2009${amount.toLocaleString('en-ET', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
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
    <Tag className={clsx('spec font-semibold text-ink', className)}>{formatETB(amount)}</Tag>
  )
}
