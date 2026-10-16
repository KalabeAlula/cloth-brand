import Link from 'next/link'
import { TibebBand } from '@/components/tibeb'
import { AnimatedWord } from '@/components/landing/AnimatedWord'
import { BottomBar, TopNav } from '@/components/layout/TopNav'
import { Card, SectionLabel } from '@/components/ui'

const GARMENTS = ['HOODIES', 'TEAM KIT', 'SHIRTS', 'CAPS', 'DRESSES'] as const

const MAKES = [
  { title: 'Tees & Tops', note: 'Screen or DTF print, 180–220 gsm cotton', from: 650 },
  { title: 'Hoodies & Sweats', note: 'Fleece or french terry, hood or crew', from: 1850 },
  { title: 'Team Kit', note: 'Numbering, sponsor marks, bulk sizing', from: 900 },
  { title: 'Habesha Dress', note: 'Custom tibeb border, made to measurement', from: 3200 },
] as const

const STEPS = [
  { n: '01', t: 'Pick the garment', d: 'Choose type, colour and size. Quantity per variant, not per product.' },
  { n: '02', t: 'Add your artwork', d: 'Upload a logo or design and place it on the garment yourself.' },
  { n: '03', t: 'Pay your way', d: 'Card through Chapa, or a Telebirr transfer. Over 50 pieces, half now.' },
  { n: '04', t: 'We make it', d: 'Printed and finished in Addis. Ready in 5–9 working days.' },
] as const

export default function LandingPage() {
  return (
    <>
      <TopNav cartCount={0} />

      {/* ── HERO ───────────────────────────────────────────────── */}
      <section className="border-b border-teff-3">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-[1.15fr_1fr] md:items-center md:py-20">
          <div>
            <SectionLabel>
              Custom Ware Clothes <span className="text-teff-3">/</span> Addis Ababa
            </SectionLabel>

            {/* Amharic first, Latin second — the identity lands before the words do. */}
            <h1 className="mt-4 text-hero">
              <span lang="am" className="block text-tibeb">
                በትዕዛዝ የተሰራ
              </span>
              <span className="block">MADE TO ORDER</span>
            </h1>

            <p className="mt-5 max-w-lg text-lg text-ink-70">
              Print <AnimatedWord words={GARMENTS} label={`Hoodies, team kit, shirts, caps and dresses`} />{' '}
              with your own artwork, on your own colours and sizes. No minimum, no guesswork.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/products"
                className="inline-flex h-12 items-center gap-2 rounded-[var(--radius-card)] bg-ochre px-6 font-display text-base font-bold uppercase text-ink transition-colors hover:bg-ochre-dark"
              >
                Start an order
              </Link>
              <Link
                href="/about"
                className="inline-flex h-12 items-center rounded-[var(--radius-card)] border border-ink px-6 font-display text-base font-bold uppercase text-ink transition-colors hover:bg-ink hover:text-teff"
              >
                How it works
              </Link>
            </div>

            <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4 border-t border-teff-3 pt-6">
              {[
                ['5–9', 'working days'],
                ['1', 'piece minimum'],
                ['ETB', 'local pricing'],
              ].map(([v, k]) => (
                <div key={k}>
                  <dt className="spec text-2xl font-bold text-ink">{v}</dt>
                  <dd className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-ink-40">
                    {k}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <Figure />
        </div>
      </section>

      {/* ── MARQUEE ────────────────────────────────────────────── */}
      <div className="overflow-hidden border-b border-teff-3 bg-ink py-2.5">
        <div className="flex w-max animate-marquee gap-8 whitespace-nowrap font-display text-sm font-bold uppercase tracking-[0.2em] text-teff">
          {Array.from({ length: 2 }, (_, dup) => (
            <span key={dup} className="flex gap-8" aria-hidden={dup === 1}>
              {[...GARMENTS, 'NO MINIMUM', 'ADDIS ABABA', 'SINCE 2024'].map((w) => (
                <span key={w} className="flex gap-8">
                  {w}
                  <span className="text-ochre">&#9670;</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <TibebBand variant="divider" />

      {/* ── WHAT WE MAKE ───────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="flex items-end justify-between gap-6">
          <h2 className="text-3xl">What we make</h2>
          <Link
            href="/products"
            className="font-display text-sm font-bold uppercase text-ink-70 underline decoration-ochre decoration-2 underline-offset-4 hover:text-ink"
          >
            All products
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MAKES.map((m) => (
            <Card key={m.title} className="flex flex-col">
              <div className="flex flex-1 flex-col gap-2 p-4">
                <h3 className="font-display text-xl font-black uppercase">{m.title}</h3>
                <p className="flex-1 text-sm text-ink-70">{m.note}</p>
                <p className="spec pt-2 text-sm text-ink">
                  <span className="text-ink-40">from </span>Br&thinsp;
                  {m.from.toLocaleString('en-ET')}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <TibebBand variant="rule" />

      {/* ── HOW IT WORKS ───────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-3xl">How an order runs</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.n} className="flex flex-col gap-2">
              <span className="spec text-xs font-bold text-ochre-dark">{s.n}</span>
              <h3 className="font-display text-lg font-black uppercase">{s.t}</h3>
              <p className="text-sm text-ink-70">{s.d}</p>
              <TibebBand variant="rail" progress={(i + 1) / STEPS.length} className="mt-2" />
            </li>
          ))}
        </ol>
      </section>

      <footer className="border-t border-teff-3 bg-teff-2">
        <TibebBand variant="rule" weaveIn={false} />
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-lg font-black uppercase">Custom Ware Clothes</p>
            <p lang="am" className="text-sm text-ink-70">
              ከአዲስ አበባ &#183; በትዕዛዝ የተሰራ
            </p>
          </div>
          <address className="spec text-sm not-italic text-ink-70">
            Addis Ababa, Ethiopia
            <br />
            <a href="tel:+251942120480" className="hover:text-ink">
              +251 94 212 0480
            </a>
          </address>
        </div>
      </footer>

      <BottomBar />
      {/* Keep the fixed bottom bar from covering the last row of content. */}
      <div className="h-16 md:hidden" aria-hidden="true" />
    </>
  )
}

/**
 * A garment drawn rather than photographed. Real product imagery replaces this
 * in the landing package; until then an outline carrying the actual woven hem is
 * more honest than a stock t-shirt, and it costs nothing over the wire.
 */
function Figure() {
  return (
    <div className="relative mx-auto aspect-[10/11] w-full max-w-sm">
      <div className="absolute inset-0 opacity-[0.55] [background-image:linear-gradient(var(--color-teff-3)_1px,transparent_1px),linear-gradient(90deg,var(--color-teff-3)_1px,transparent_1px)] [background-size:28px_28px]" />
      <svg viewBox="0 0 200 220" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path
          d="M75 18 C80 32 120 32 125 18 L162 33 L192 80 L158 98 L148 82 L148 206 L52 206 L52 82 L42 98 L8 80 L38 33 Z"
          fill="var(--color-teff-2)"
          stroke="var(--color-ink)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M75 18 C80 32 120 32 125 18"
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth="2.5"
        />
      </svg>
      {/* The tibeb hem — the motif sitting where it does on real cloth. */}
      <TibebBand variant="card-edge" className="absolute inset-x-[27%] bottom-[6%]" />
    </div>
  )
}
