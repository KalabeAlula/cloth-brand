import Image from 'next/image'
import Link from 'next/link'
import { Icon, type MaterialIconName } from '@/components/ui'
import { ROUTES } from '@/lib/routes'

/**
 * The four sections below the hero, ported from `LandingPageWeb.dart:563-582` and the widgets it
 * instantiates: `HorizontalWheelScroll`, `PromoSection`, `ServicesAboutSection`.
 */

/**
 * `_exampleData`, `LandingPageWeb.dart:13-64`, verbatim — titles, descriptions and asset names.
 *
 * The last four point at `cap.jpg`, `tote.jpg`, `apron.jpg` and `socks.jpg`, none of which exist in
 * the Flutter `assets/` directory. The live app renders Flutter's `errorBuilder` for them: a flat
 * grey box with "Image not found". That fallback is reproduced here rather than dropped, because
 * four of ten cards showing it is what the deployed site actually looks like today.
 */
const CARDS: readonly { title: string; description: string; src: string | null }[] = [
  {
    title: 'Custom T-Shirt',
    description: 'Design your own T-shirt with unique patterns and text.',
    src: '/landing/image1.webp',
  },
  {
    title: 'Hoodie Creator',
    description: 'Create personalized hoodies with various colors and designs.',
    src: '/landing/image2.webp',
  },
  {
    title: 'Mug Designer',
    description: 'Print your favorite photos or quotes on custom mugs.',
    src: '/landing/mug.webp',
  },
  {
    title: 'Phone Case Designer',
    description: 'Create unique phone cases that reflect your style.',
    src: '/landing/phone.webp',
  },
  {
    title: 'Pillow Designer',
    description: 'Design custom pillows for your home.',
    src: '/landing/pillow.webp',
  },
  {
    title: 'Sweater Designer',
    description: 'Design custom sweaters for your home.',
    src: '/landing/sweater.webp',
  },
  { title: 'Custom Cap', description: 'Top off your look with a personalized cap.', src: null },
  {
    title: 'Tote Bag',
    description: 'Carry your essentials in a custom-designed tote bag.',
    src: null,
  },
  { title: 'Custom Apron', description: 'Cook in style with a personalized apron.', src: null },
  { title: 'Funky Socks', description: 'Step up your sock game with custom designs.', src: null },
]

/**
 * `horizontal_wheel_scroll.dart` — a `ListWheelScrollView` with `itemExtent: 350`,
 * `containerHeight: 200` and `diameterRatio: 9`.
 *
 * `diameterRatio: 9` puts the cylinder radius at 4.5× the viewport, so the barrel distortion is
 * almost nothing: cards sit side by side and the centre one is snapped to. That is what CSS scroll
 * snapping gives for free, so this is a `scroll-snap` row and not a 3D transform.
 *
 * Three honest divergences, all of them deliberate:
 * - The Dart has no `childCount`, so the wheel loops forever in both directions. This renders the
 *   ten cards once. An infinite loop needs JS to reposition the scroll offset, which the landing
 *   should not pay for.
 * - The Dart starts centred on index 4 (`jumpToItem((items.length - 1) ~/ 2)`). This starts at the
 *   left edge, because an initial centring scroll would be a layout shift.
 * - The Dart wraps the wheel in `SizedBox(height: 350)` while the wheel's own viewport is 200, and
 *   a card measures ~324 tall — so the app clips the bottom of every card. This does not clip. The
 *   clip is a layout bug, not a design, and shipping it would cost real content (the image) on every
 *   card; the rest of the geometry is unchanged.
 */
export function CardWheel() {
  return (
    <div className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-2">
      {CARDS.map((c) => (
        <figure
          key={c.title}
          className="w-[330px] shrink-0 snap-center rounded-[24px] border border-primary bg-[rgba(244,67,54,0.05)] p-4 shadow-[var(--shadow-e5)]"
        >
          <figcaption className="font-poppins text-xl font-bold text-on-surface">{c.title}</figcaption>
          <p className="mt-2 font-inter text-base leading-[1.5] text-on-surface">{c.description}</p>
          {c.src ? (
            <Image
              src={c.src}
              alt={c.title}
              width={700}
              height={400}
              className="mt-3 h-[200px] w-full rounded-[16px] object-cover"
              sizes="330px"
            />
          ) : (
            <div className="mt-3 flex h-[200px] w-full items-center justify-center bg-grey-500">
              <span className="text-sm text-on-surface">Image not found</span>
            </div>
          )}
        </figure>
      ))}
    </div>
  )
}

/**
 * `promo_section.dart` — a 400 px band with `WavePainter` behind centred copy.
 *
 * The painter strokes 20 paths at `startY = 400*0.05 + i*30`, so lines 13-19 fall below the 400 px
 * clip and only ~13 are ever seen; each carries one "car" segment that traverses its path in 3 s.
 * Here: 13 paths, `pathLength=100` so a single dash pattern normalises every one of them, and the
 * car is an animated dash offset — which is the same motion the Dart computes per frame.
 *
 * The road lines themselves are `white.withOpacity(0.5)` on a white scaffold, so they are invisible.
 * That is reproduced (they cost one element) rather than fixed. Likewise `_waveColors` has six
 * entries commented Blue/Green/Red/Purple/Cyan that are all literally `#F28C82`, so every car is
 * salmon at 50%. Each line's `isForward` is `Random(i).nextBool()`, so cars run in both directions;
 * the seeded per-line randomness becomes index parity here, which reads the same.
 */
export function PromoBand() {
  return (
    <section className="relative h-[400px] w-full overflow-hidden bg-surface">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1200 400"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {Array.from({ length: 13 }, (_, i) => {
          const y = 20 + i * 30
          const d = `M1200 ${y} Q900 ${160 + i * 10} 600 ${120 + i * 10} Q600 ${80 + i * 40} 0 ${
            120 + i * 10
          }`
          return (
            <g key={i}>
              <path d={d} fill="none" style={{ stroke: 'var(--color-white-50)' }} strokeWidth={2} />
              <path
                d={d}
                pathLength={100}
                fill="none"
                stroke="rgba(242,140,130,0.5)"
                strokeWidth={4}
                strokeLinecap="round"
                strokeDasharray="10 90"
                className={i % 2 ? 'promo-car promo-car--rev' : 'promo-car'}
                style={{ animationDelay: `-${(i * 0.23).toFixed(2)}s` }}
              />
            </g>
          )
        })}
      </svg>

      <div className="relative flex h-full items-start justify-center px-8 py-4">
        <div className="flex flex-col items-center">
          <h2 className="text-center font-poppins text-[48px] leading-[normal] font-bold text-on-surface">
            Cheap. Fast. Better.
          </h2>
          <div className="mt-4" />
          <p className="text-center font-inter text-2xl font-medium text-on-surface">
            Let&apos;s build something great together.
          </p>
          <div className="mt-8" />
          <Link
            href={ROUTES.contacts}
            className="inline-flex items-center rounded-[20px] bg-salmon px-8 py-4 font-poppins text-lg font-semibold text-on-surface shadow-[var(--shadow-e2)] transition-colors hover:opacity-90"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </section>
  )
}

/** `services_about_section.dart:33-75` — the four service cards, in the Dart's own order. */
const SERVICES: readonly { icon: MaterialIconName; title: string; description: string }[] = [
  {
    icon: 'print',
    title: 'Custom T-Shirt Printing',
    description: 'High-quality digital and screen printing for your custom designs',
  },
  {
    icon: 'support_agent',
    title: 'Customer Services',
    description: 'Dedicated support to ensure your complete satisfaction',
  },
  {
    icon: 'inventory',
    title: 'Bulk Orders',
    description: 'Special rates for bulk orders and business merchandise',
  },
  {
    icon: 'table_chart',
    title: 'Online Comfort',
    description: 'All the work is done online, so you can order from anywhere',
  },
]

/**
 * `services_about_section.dart:24-132`. The Dart stacks the cards in a `Column` under 600 and puts
 * them in a horizontally scrollable `Row` of fixed 300 px cards above. Its mobile branch separates
 * cards 2/3 and 3/4 with `SizedBox(width: 16)` inside a `Column` — a width gap in a vertical list, so
 * those two pairs actually touch. Not reproduced: the gap becomes `16` for all four, which is plainly
 * what was meant.
 */
export function ServicesBlock() {
  return (
    <section className="px-8 py-8">
      <h2 className="font-poppins text-[32px] leading-[normal] font-bold text-on-surface">Our Services</h2>
      <div className="mt-6 flex flex-col gap-4 desk:flex-row desk:overflow-x-auto">
        {SERVICES.map((s) => (
          <article
            key={s.title}
            className="flex w-full shrink-0 flex-col items-center rounded-[16px] bg-surface p-6 text-center shadow-[var(--shadow-e4)] desk:w-[300px]"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-050">
              <Icon name={s.icon} className="h-10 w-10 text-primary" />
            </span>
            <div className="mt-5" />
            <h3 className="text-center font-poppins text-xl font-semibold text-black-87">{s.title}</h3>
            <div className="mt-3" />
            <p className="text-center font-inter text-[15px] leading-[1.5] text-black-54">
              {s.description}
            </p>
          </article>
        ))}
      </div>
    </section>
  )
}

/**
 * `services_about_section.dart:135-217`, the about teaser at the foot of the home page.
 *
 * The Dart constrains this block to 800 px and centres it — unlike the About page itself, which
 * caps nothing and runs its paragraphs edge-to-edge on a 2560 px screen. The logo is drawn at
 * `width: 150, height: 150` with Flutter's default `BoxFit.fill`, which stretches it out of aspect;
 * `object-fill` reproduces that exactly. Reproduced rather than fixed, because it is what the live
 * site shows.
 */
export function AboutTeaser() {
  return (
    <section className="mx-auto w-full max-w-[800px] p-6">
      <div className="flex flex-col items-center">
        <Image
          src="/logo-transparent.png"
          alt="Custom Ware Clothes logo"
          width={150}
          height={150}
          className="h-[150px] w-[150px] object-fill"
          unoptimized
        />
        <div className="mt-4" />
        <h2 className="font-poppins text-[28px] leading-[normal] font-bold text-on-surface">About Us</h2>
        <div className="mt-4" />
        <p className="text-center font-inter text-base leading-[1.5] text-on-surface">
          With over a decade of experience in the printing industry, we specialize in delivering
          high-quality custom printed apparel. Our state-of-the-art printing facility ensures that
          your designs are reproduced with precision and vibrancy on every garment.
        </p>
        <div className="mt-6" />
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            href={ROUTES.contacts}
            className="inline-flex items-center gap-2 rounded-[var(--radius-control)] bg-on-surface px-6 py-3 text-sm text-primary transition-colors hover:bg-grey-800"
          >
            <Icon name="phone" className="h-6 w-6 text-primary" />
            Contact Us
          </Link>
          <Link
            href={ROUTES.about}
            className="inline-flex items-center gap-2 rounded-[var(--radius-control)] border border-primary bg-surface px-6 py-3 text-sm text-primary transition-colors hover:bg-grey-050"
          >
            <Icon name="email" className="h-6 w-6 text-primary" />
            Learn More
          </Link>
        </div>
      </div>
    </section>
  )
}
