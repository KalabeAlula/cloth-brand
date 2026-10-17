'use client'

import { useCallback, useEffect, useRef } from 'react'
import clsx from 'clsx'

/**
 * Quantity control for the configurator.
 *
 * Fires on pointerdown, not click, and repeats on hold — "add 40 hoodies" is a
 * real order for this business, and tapping plus forty times is not an answer.
 * Pointer capture keeps the release reliable when a finger slides off the button.
 */

const REPEAT_DELAY = 400
const REPEAT_RATE = 70

export function Stepper({
  value,
  onChange,
  min = 0,
  max = 999,
  label,
  className,
}: {
  value: number
  onChange: (next: number) => void
  min?: number
  max?: number
  label: string
  className?: string
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const repeat = useRef<ReturnType<typeof setInterval> | null>(null)

  const stop = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    if (repeat.current) clearInterval(repeat.current)
    timer.current = repeat.current = null
  }, [])

  useEffect(stop, [stop])

  const step = useCallback(
    (delta: number) => {
      onChange(Math.min(max, Math.max(min, value + delta)))
    },
    [max, min, onChange, value],
  )

  const start = (delta: number) => (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    e.currentTarget.setPointerCapture(e.pointerId)
    step(delta)
    timer.current = setTimeout(() => {
      repeat.current = setInterval(() => step(delta), REPEAT_RATE)
    }, REPEAT_DELAY)
  }

  const btn =
    'h-11 w-11 shrink-0 font-body text-lg leading-none text-on-surface transition-colors ' +
    'active:bg-primary disabled:text-grey-500 disabled:bg-transparent'

  return (
    <div
      className={clsx(
        'inline-flex items-stretch overflow-hidden rounded-[var(--radius-control)] border border-grey-300',
        className,
      )}
    >
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        className={clsx(btn, 'bg-[#f5f5f5] disabled:bg-transparent')}
        disabled={value <= min}
        onPointerDown={start(-1)}
        onPointerUp={stop}
        onPointerCancel={stop}
        onLostPointerCapture={stop}
      >
        &#8722;
      </button>

      <input
        aria-label={label}
        value={value}
        onChange={(e) => {
          const raw = e.target.value.replace(/\D/g, '')
          onChange(raw === '' ? min : Math.min(max, Number(raw)))
        }}
        inputMode="numeric"
        pattern="[0-9]*"
        className={clsx(
          'spec h-11 w-14 border-x border-grey-300 bg-surface text-center text-base font-semibold',
          'text-on-surface focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary',
        )}
      />

      <button
        type="button"
        aria-label={`Increase ${label}`}
        className={clsx(btn, 'bg-[#f5f5f5] disabled:bg-transparent')}
        disabled={value >= max}
        onPointerDown={start(1)}
        onPointerUp={stop}
        onPointerCancel={stop}
        onLostPointerCapture={stop}
      >
        +
      </button>
    </div>
  )
}
