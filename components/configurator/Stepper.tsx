/**
 * Quantity stepper with long-press repeat.
 *
 * Uses onPointerDown (not onClick) for long-press increment/decrement.
 * Repeats smoothly while pointer is held down.
 */
'use client'

import { useRef, useCallback, useEffect } from 'react'

type Props = {
  value: number
  min?: number
  max?: number
  disabled?: boolean
  onChange: (value: number) => void
}

const LONG_PRESS_DELAY = 500 // Initial delay before repeat starts
const REPEAT_INTERVAL = 100 // Interval between repeats

export function Stepper({ value, min = 0, max = 100, disabled = false, onChange }: Props) {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  
  const clearTimers = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])
  
  const currentValueRef = useRef(value)
  
  useEffect(() => {
    currentValueRef.current = value
  }, [value])
  
  const startRepeat = useCallback(
    (delta: number) => {
      clearTimers()
      
      // Initial change
      let nextValue = Math.max(min, Math.min(max, currentValueRef.current + delta))
      onChange(nextValue)
      currentValueRef.current = nextValue
      
      // Start repeat after delay
      timeoutRef.current = setTimeout(() => {
        intervalRef.current = setInterval(() => {
          nextValue = currentValueRef.current + delta
          if (nextValue < min || nextValue > max) {
            clearTimers()
            return
          }
          onChange(nextValue)
          currentValueRef.current = nextValue
        }, REPEAT_INTERVAL)
      }, LONG_PRESS_DELAY)
    },
    [min, max, onChange, clearTimers],
  )
  
  const handlePointerDown = useCallback(
    (delta: number) => (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault()
      if (disabled) return
      
      const target = e.currentTarget
      target.setPointerCapture(e.pointerId)
      
      startRepeat(delta)
    },
    [disabled, startRepeat],
  )
  
  const handlePointerUp = useCallback(() => {
    clearTimers()
  }, [clearTimers])
  
  const canDecrement = !disabled && value > min
  const canIncrement = !disabled && value < max
  
  return (
    <div className="flex items-center justify-center gap-1 bg-grey-100 rounded p-1">
      <button
        type="button"
        disabled={!canDecrement}
        onPointerDown={handlePointerDown(-1)}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="w-6 h-6 flex items-center justify-center rounded bg-surface text-grey-700 hover:bg-grey-200 disabled:opacity-38 disabled:pointer-events-none transition-colors touch-none"
        aria-label="Decrease quantity"
      >
        −
      </button>
      
      <span className="spec w-8 text-center text-sm font-semibold text-on-surface tabular-nums">
        {value}
      </span>
      
      <button
        type="button"
        disabled={!canIncrement}
        onPointerDown={handlePointerDown(1)}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="w-6 h-6 flex items-center justify-center rounded bg-surface text-grey-700 hover:bg-grey-200 disabled:opacity-38 disabled:pointer-events-none transition-colors touch-none"
        aria-label="Increase quantity"
      >
        +
      </button>
    </div>
  )
}
