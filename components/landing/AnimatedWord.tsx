'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * The "Wear Your ___" typewriter, ported from `widgets/text/animated_text_widget.dart` and used at
 * `LandingPageWeb.dart:518` and `:541`.
 *
 * **The gradient is not a gradient.** `build()` (lines 145-166) constructs a two-stop
 * `LinearGradient` whose stops are `lerp(red800, red200, (sin(v·2π)+1)/2)` and
 * `lerp(red200, red800, (sin((v+0.5)·2π)+1)/2)`. Because `sin(x+π) = -sin(x)`, the second
 * parameter is always `1 - t`, and `lerp(c2, c1, 1-t) === lerp(c1, c2, t)` — so both stops resolve
 * to the *same* colour and the `ShaderMask` paints a flat, pulsing fill. Reproduced as an animated
 * `color` rather than a background-clip, which is what the Dart actually draws.
 *
 * The pulse is one sine cycle per `AnimationController(duration: 5s).repeat()`. Sampling that at
 * eighths and handing it to a CSS keyframe (see `.word-pulse` in globals.css) costs the main thread
 * nothing, versus a `requestAnimationFrame` loop that would repaint forever.
 *
 * The typing is a `Timer.periodic` chain in the Dart — 150 ms per character in, 1500 ms hold,
 * 75 ms per character out, next word, wrap. That is stateful, so this is a client component; it is
 * the only JavaScript the hero runs.
 *
 * Two deliberate divergences, both toward correctness rather than appearance:
 * - It renders the first word on the server instead of an empty string. Flutter's `_displayText`
 *   starts `''`, which on the web would mean the hero headline is missing from the HTML.
 * - `prefers-reduced-motion` freezes it on the full first word. Flutter has no such branch, but a
 *   permanently typing headline is exactly what that setting exists to stop.
 *
 * There is no width sizer. `LandingPageWeb.dart:536-548` puts the word in a `Flexible` inside a
 * centred `Row`, so the line *does* reflow as characters are typed and deleted; reserving the
 * widest word's box would stop that and look different from the app.
 */
const TYPING_SPEED_MS = 150
const DELETING_SPEED_MS = 75
const PAUSE_DURATION_MS = 1500

export function AnimatedWord({
  words,
  className,
}: {
  words: readonly string[]
  className?: string
}) {
  const [index, setIndex] = useState(0)
  const [text, setText] = useState(words[0] ?? '')
  const [deleting, setDeleting] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (words.length === 0) return

    const current = words[index] ?? ''

    if (!deleting) {
      if (text.length < current.length) {
        timer.current = setTimeout(() => setText(current.slice(0, text.length + 1)), TYPING_SPEED_MS)
      } else {
        timer.current = setTimeout(() => setDeleting(true), PAUSE_DURATION_MS)
      }
    } else if (text.length > 0) {
      timer.current = setTimeout(() => setText(current.slice(0, text.length - 1)), DELETING_SPEED_MS)
    } else {
      timer.current = setTimeout(() => {
        setDeleting(false)
        setIndex((index + 1) % words.length)
      }, TYPING_SPEED_MS)
    }

    return () => clearTimeout(timer.current)
  }, [text, deleting, index, words])

  return (
    <span className={`word-pulse ${className ?? ''}`}>
      <span aria-hidden="true">{text}</span>
      {/* The completed words never reach the HTML, so the full list stays readable to a screen
          reader and to anything that does not run this effect. */}
      <span className="sr-only">{words.join(', ')}</span>
    </span>
  )
}
