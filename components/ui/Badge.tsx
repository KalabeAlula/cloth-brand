import clsx from 'clsx'

type Tone = 'ink' | 'ochre' | 'tibeb' | 'berbere' | 'muted'

const tones: Record<Tone, string> = {
  ink: 'bg-ink text-teff',
  ochre: 'bg-ochre text-ink',
  tibeb: 'bg-tibeb text-teff',
  berbere: 'bg-berbere text-teff',
  muted: 'bg-teff-2 text-ink-70 border border-teff-3',
}

export function Badge({
  tone = 'muted',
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
        'inline-flex items-center gap-1 rounded-[2px] px-2 py-0.5',
        'font-mono text-[0.68rem] uppercase tracking-[0.12em]',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

/** Order and payment states share one vocabulary across the whole app. */
export function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase()
  const tone: Tone =
    s === 'completed' || s === 'paid'
      ? 'tibeb'
      : s === 'partial' || s === 'awaiting_confirmation'
        ? 'ochre'
        : s === 'failed' || s === 'cancelled' || s === 'refunded'
          ? 'berbere'
          : 'muted'

  return <Badge tone={tone}>{status.replace(/_/g, ' ')}</Badge>
}
