import clsx from 'clsx'

type Tone = 'completed' | 'pending' | 'failed' | 'refunded' | 'neutral'

/**
 * The five status chips in `paid_transactions_tab.dart:585-626`, colour-for-colour.
 *
 * This is the one place in the app that *does* uppercase its label — `status.toUpperCase()` —
 * while every button in it stays in case, so `capitalize` is left off here and applied below.
 *
 * Tonal pairs (fill from the [100] swatch, text from the [800]) rather than solid fills, because
 * a solid red[200] chip with white text would be a different object from the one the app draws.
 */
const tones: Record<Tone, string> = {
  completed: 'bg-[#c8e6c9] text-[#2e7d32]', // green[100] / green[800]
  pending: 'bg-[#ffe0b2] text-[#ef6c00]', // orange[100] / orange[800]
  failed: 'bg-[#ffcdd2] text-[#b71c1c]', // red[100] / red[800]
  refunded: 'bg-[#bbdefb] text-[#1565c0]', // blue[100] / blue[800]
  neutral: 'bg-grey-100 text-grey-800', // grey[100] / grey[800]
}

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: Tone
  className?: string
  children: React.ReactNode
}) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-[16px] px-3 py-1.5',
        'font-body text-xs font-bold uppercase',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

/**
 * `orders.status` and `payments.status` share one vocabulary in the Flutter UI: anything the
 * customer sees as settled is green, anything still moving is amber, anything that stopped is
 * red, and only an explicit refund is blue.
 */
export function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase()
  const tone: Tone =
    s === 'completed' || s === 'shipped'
      ? 'completed'
      : s === 'refunded'
        ? 'refunded'
        : s === 'failed' || s === 'cancelled'
          ? 'failed'
          : 'pending'

  return <Badge tone={tone}>{status.replace(/_/g, ' ')}</Badge>
}
