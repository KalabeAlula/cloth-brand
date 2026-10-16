/**
 * Rotating word, in pure CSS.
 *
 * Each word is a stacked span offset by duration/N. The Flutter original used
 * animated_text_kit; here it costs no JavaScript at all, which matters because
 * this sits inside the hero and would otherwise be the largest client island
 * on the landing page.
 */
export function AnimatedWord({ words, label }: { words: readonly string[]; label: string }) {
  const widest = words.reduce((a, b) => (b.length > a.length ? b : a), '')

  return (
    <span className="relative inline-block align-bottom" aria-label={label}>
      {/* Invisible sizer keeps the line from reflowing as words swap. */}
      <span className="invisible" aria-hidden="true">
        {widest}
      </span>
      {words.map((word, i) => (
        <span
          key={word}
          aria-hidden="true"
          className={`word-slot absolute inset-0 ${i === 0 ? 'word-slot--first' : ''}`}
          style={{ animationDelay: `${(i * 10) / words.length}s` }}
        >
          {word}
        </span>
      ))}
    </span>
  )
}
