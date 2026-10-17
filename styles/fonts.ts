import { Inter, Oswald, Poppins, Roboto } from 'next/font/google'
import localFont from 'next/font/local'

/**
 * Four self-hosted families, one system stack, one subset webfont.
 *
 * Flutter has no `fonts:` block in `pubspec.yaml`, so every typeface in the live app arrives at
 * runtime through `google_fonts` — which fetches the CSS and the woff2 from fonts.gstatic.com
 * during the first frame. Self-hosting the same four families is therefore not a parity tax, it is
 * the parity win: identical appearance, no runtime fetch, and `adjustFontFallback`'s metric
 * overrides make the swap invisible.
 *
 *   Oswald  — `GoogleFonts.oswald`. Auth titles, profile/payment page titles, card headings,
 *             product-section labels. This is `--font-display`.
 *   Roboto  — `GoogleFonts.roboto`, plus every `TextStyle` that sets no family at all, because
 *             Roboto is Material 2's default. This is `--font-body`.
 *   Poppins — `GoogleFonts.poppins`, landing page only.
 *   Inter   — `GoogleFonts.inter`, landing page secondary copy only.
 *   mono    — system stack, not a webfont. No Flutter equivalent; this is a Next-side addition so
 *             prices, quantities and txRefs cannot jitter horizontally as values change.
 *   Noto Sans Ethiopic — Amharic, applied only via `.font-ethiopic`.
 *
 * The Ethiopic face is kept even though the 1:1 port does not currently render Amharic: a grep for
 * the Ethiopic ranges across the Flutter app's `lib/` returns nothing, so the live app has no
 * Amharic anywhere — while `rosy-ravine-chub.md` line 44 calls the Amharic hero "the most
 * characteristic thing on the page" and its acceptance checks require it to render glyph-correct with
 * zero CLS. That is a direction conflict for Kaleab to settle, not a call to make silently, so the
 * subset and its metric overrides stay wired and unreferenced rather than being deleted.
 *
 * Poppins and Inter are NOT applied app-wide. Most of the landing's own headings look like the
 * rest of the app but are Roboto in disguise: `LandingPageWeb.dart:365` sets
 * `fontFamily: 'Poppins'` as a *string* on the hero headline, and an unregistered string family
 * falls back to Roboto — so 'Design Your Style' renders Roboto 800 while the sentence directly
 * under it renders Poppins. Reproduced at `app/(shop)/page.tsx`, not fixed.
 *
 * `next/font/google` downloads during `next build`, so a dropped connection fails the deploy
 * outright. That is the risk the vendored Ethiopic subset exists to avoid; these four are the
 * primary type, so they are accepted here rather than vendored.
 */

export const oswald = Oswald({
  weight: ['400', '500', '600', '700'],
  style: ['normal'],
  subsets: ['latin'],
  variable: '--font-oswald',
  display: 'swap',
})

export const roboto = Roboto({
  weight: ['400', '500', '700', '800'],
  style: ['normal'],
  subsets: ['latin'],
  variable: '--font-roboto',
  display: 'swap',
})

export const poppins = Poppins({
  weight: ['400', '600', '700'],
  style: ['normal'],
  subsets: ['latin'],
  variable: '--font-poppins',
  display: 'swap',
})

export const inter = Inter({
  weight: ['400', '500'],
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

export const fontVariables: string = [
  oswald.variable,
  roboto.variable,
  poppins.variable,
  inter.variable,
  ethiopic.variable,
].join(' ')
