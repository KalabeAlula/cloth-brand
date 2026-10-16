import { Archivo, Inter } from 'next/font/google'
import localFont from 'next/font/local'

/**
 * Two downloaded families, one system stack, one subset webfont:
 *
 *   Archivo — display. Heavy and tight; carries the brand voice.
 *   Inter   — body and forms.
 *   mono    — the system stack, not a webfont. Every price, quantity, txRef and size
 *             token is monospaced so "Br 1,250.00" can't jitter horizontally as
 *             quantities change, and we get tabular figures for zero bytes.
 *   Noto Sans Ethiopic — Amharic, applied only via `.font-ethiopic`.
 *
 * Ethiopic is vendored and subset rather than pulled from Google at build time, for
 * two reasons that both bite specifically here: `next/font/google` downloads during
 * `next build`, so a dropped connection fails the deploy outright; and the full face
 * is 194 KB covering ~1000 glyphs of which this site renders 34. The subset is 10 KB.
 * See scripts/subset-ethiopic.mjs.
 */

export const archivo = Archivo({
  weight: ['700', '900'],
  style: ['normal'],
  subsets: ['latin'],
  variable: '--font-archivo',
  display: 'swap',
})

export const inter = Inter({
  weight: ['400', '500', '600'],
  style: ['normal'],
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const ethiopic = localFont({
  src: [
    {
      path: '../styles/fonts/noto-sans-ethiopic-400-ethiopic.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../styles/fonts/noto-sans-ethiopic-700-ethiopic.woff2',
      weight: '700',
      style: 'normal',
    },
  ],
  variable: '--font-ethiopic',
  display: 'swap',
  // Next derives ascent/descent/line-gap/size-adjust overrides from the real metrics
  // so the swap happens inside an identical box. Putting another named family in the
  // middle of this stack would defeat that and reintroduce the layout shift.
  //
  // No unicodeRange here: next/font/local in Next 15 does not accept it per source.
  // It does not matter — the subset contains only the 34 Ethiopic codepoints in
  // lib/copy.ts, so there is nothing in this file for Latin text to use, and the
  // family is referenced solely by `.font-ethiopic` (see globals.css).
  fallback: ['Arial', 'sans-serif'],
  adjustFontFallback: 'Arial',
})

export const fontVariables: string = [archivo.variable, inter.variable, ethiopic.variable].join(
  ' ',
)
