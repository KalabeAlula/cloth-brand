'use client'

import clsx from 'clsx'
import { useWeaveIn } from '@/hooks/use-weave-in'

export type TibebVariant = 'nav' | 'rule' | 'card-edge' | 'divider' | 'rail'

type Props = {
  variant?: TibebVariant
  /** Sweep the band in as it reaches the viewport. Off for the nav underline. */
  weaveIn?: boolean
  /**
   * 0..1, for the checkout rail. Sets the woven amount directly and skips the
   * observer — the motif then reads as progress instead of decoration.
   */
  progress?: number
  as?: 'div' | 'hr' | 'span'
  className?: string
  /** Only set this when the band carries meaning; decorative bands stay hidden. */
  label?: string
}

export function TibebBand({
  variant = 'rule',
  weaveIn = true,
  progress,
  as: Tag = 'div',
  className,
  label,
}: Props) {
  const drivenByProgress = progress !== undefined
  const ref = useWeaveIn(weaveIn && !drivenByProgress)

  return (
    <Tag
      ref={ref}
      data-variant={variant}
      data-woven={drivenByProgress || !weaveIn ? 'static' : undefined}
      style={
        drivenByProgress
          ? ({ '--tibeb-woven': `${Math.min(Math.max(progress, 0), 1) * 100}%` } as React.CSSProperties)
          : undefined
      }
      role={label ? 'img' : 'presentation'}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={clsx('tibeb-band', className)}
    />
  )
}
