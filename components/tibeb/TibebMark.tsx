import clsx from 'clsx'

/**
 * Three woven diamonds — a tibeb segment reduced to a mark. Inline rather than
 * a PNG so it costs ~400 bytes, inherits currentColor, and stays sharp on the
 * 3x phones this site is mostly read on. (assets/logo-transparent.png is 57 KB.)
 */
export function TibebMark({ className, title }: { className?: string; title?: string }) {
  // A diamond as a path: apex, right, nadir, left.
  const diamond = (cx: number, hw: number, hh: number) =>
    `M${cx} ${6 - hh} L${cx + hw} 6 L${cx} ${6 + hh} L${cx - hw} 6 Z`

  return (
    <svg
      viewBox="0 0 32 12"
      className={clsx('block h-3 w-auto', className)}
      fill="none"
      role={title ? 'img' : 'presentation'}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {[6, 16, 26].map((cx) => (
        <path key={cx} d={diamond(cx, 5, 5)} fill="currentColor" />
      ))}
      <path d={diamond(16, 2.5, 2.5)} fill="var(--color-ochre)" />
    </svg>
  )
}
