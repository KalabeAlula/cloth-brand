# Fonts

Three downloaded faces and one system stack. Nothing is fetched from Google at
runtime — `next/font` self-hosts everything at build time.

| Family | Used for | Where it comes from |
|---|---|---|
| Archivo 700/900 | Display, headings, buttons | `next/font/google` |
| Inter 400/500/600 | Body, forms | `next/font/google` |
| System mono stack | Every price, quantity, txRef, size token | CSS only, no download |
| Noto Sans Ethiopic 400/700 | Amharic, via `.font-ethiopic` | **vendored + subset** |

Mono is a system stack deliberately. The reason for monospacing those values is
tabular figures — `Br 1,250.00` must not shift horizontally as a quantity
changes — and every platform ships a mono font that gives that for free.
Downloading one would cost bytes to buy something we already have.

## Why Ethiopic is vendored instead of loaded from Google

Two reasons, and both bite harder here than most places.

1. **`next/font/google` downloads during `next build`.** A dropped connection
   mid-build fails the deploy, and Vercel will retry a build that failed over a
   font file it couldn't reach. The Ethiopic face is the one family we can make
   deterministic, so we do.
2. **The full face is 194 KB covering roughly 1000 glyphs.** This site renders
   34 of them. Unsubsets, the Amharic hero alone would blow the whole page
   weight budget.

The subset is **9.9 KB** — a 95% reduction.

## Regenerating the subset

The character set is derived from `lib/copy.ts`, which is the only place Amharic
strings are declared. After adding or changing an Amharic string:

```bash
npm run fonts:subset
```

That rewrites `styles/fonts/noto-sans-ethiopic-{400,700}-ethiopic.woff2` from
the originals in `.font-src/`.

`.font-src/` is gitignored (it holds ~450 KB of full-size originals). On a fresh
clone, re-download it:

```bash
mkdir -p .font-src && cd .font-src
curl -sL -A "Mozilla/5.0" \
  "https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;700&display=swap" \
  -o ../.fontsrc.css
# then pull the url(...) for each `/* ethiopic */` block at weight 400 and 700
# and save them as noto-sans-ethiopic-400-ethiopic.woff2 / -700-
```

The script refuses to build if it finds fewer than 8 Ethiopic characters, so a
silent failure that would render tofu boxes in production shows up as an error
instead.

## Layout shift

`adjustFontFallback: 'Arial'` in `styles/fonts.ts` makes Next measure the real
Ethiopic metrics and emit them as `ascent-override` / `descent-override` /
`size-adjust` on an `ethiopic Fallback` face (currently `ascent=106.9%`,
`descent=29.3%`, `size-adjust=100.0%`). The fallback therefore occupies the same
box, so the swap is invisible.

That guarantee breaks if someone puts another named family in the middle of the
stack. `--font-ethiopic` in `globals.css` is `var(--font-ethiopic), 'Noto Sans
Ethiopic', sans-serif` and should stay that way — generic last, nothing between.

Ethiopic glyphs sit taller than Latin, so `.font-ethiopic` gets its own
`line-height: 1.35` rather than inheriting Archivo's `0.95`, which clips their
ascenders.
