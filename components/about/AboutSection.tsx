'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Icon, type MaterialIconName } from '@/components/ui'

/**
 * One section of the About page, ported from `_SectionContent` in `about_page.dart:287-391` and the
 * four `Row`/`Column` branches above it.
 *
 * The two paragraphs behind Learn More are hardcoded in the Dart and are *the same two for all four
 * sections*, so they live here once instead of four times. Everything is verbatim from the app,
 * including `addis ababa` in lowercase and `we've` with a straight apostrophe: the copy is Kaleab's,
 * and under a 1:1 brief a typo is his to fix at the source, not mine to correct silently here.
 */
const MISSION = [
  'At Custom Ware Clothes, we believe that what you wear should reflect who you are. Our mission is to help individuals and businesses express their unique identity through high-quality customized apparel that stands the test of time.',
  "With advanced printing technology, skilled designers, and a commitment to customer satisfaction, we guarantee results that exceed expectations on every order, whether it's a single piece or bulk production.",
] as const

const BODY = 'font-body text-base leading-[1.6]'

export type AboutSectionProps = {
  icon: MaterialIconName
  title: string
  paragraph1: string
  paragraph2: string
  src: string
  alt: string
  /** `about_page.dart:187-207` puts this one image on the left; the other three sit on the right. */
  imageSide: 'left' | 'right'
  /** Both heights are hardcoded per section: 550/300 for the team image, 400/250 for the rest. */
  narrowHeight: number
  wideHeight: number
}

export function AboutSection({
  icon,
  title,
  paragraph1,
  paragraph2,
  src,
  alt,
  imageSide,
  narrowHeight,
  wideHeight,
}: AboutSectionProps) {
  const [open, setOpen] = useState(false)

  /* `isWide ? Row : Column`, branching at 900px. Narrow stacks the image first with a 30px gap; wide
     splits the row between two `Expanded`s with a 60px gap and centres them. `wide:order-*` is the
     only difference between the image-left and image-right sections. */
  return (
    <section className="flex flex-col items-stretch gap-[30px] wide:flex-row wide:items-center wide:gap-[60px]">
      <div
        className={`about-figure relative w-full overflow-hidden rounded-[16px] bg-grey-900 wide:min-w-0 wide:flex-1 ${
          imageSide === 'left' ? '' : 'wide:order-2'
        }`}
        style={
          { '--narrow-h': `${narrowHeight}px`, '--wide-h': `${wideHeight}px` } as React.CSSProperties
        }
      >
        {/* `DecorationImage(opacity: 0.7)` composites the photo over the container's grey[900], so
            the figure is a dark rectangle with a dimmed picture in it, not a picture alone. */}
        <Image
          src={src}
          alt={alt}
          fill
          sizes="(max-width: 900px) 100vw, 50vw"
          className="object-cover opacity-70"
        />
      </div>

      <div className="min-w-0 wide:flex-1">
        <div className="flex items-start gap-4">
          <Icon name={icon} className="h-[30px] w-[30px] text-primary" />
          <h2 className="font-body text-3xl font-bold text-on-surface">{title}</h2>
        </div>

        <p className={`${BODY} mt-5 text-on-surface`}>{paragraph1}</p>
        <p className={`${BODY} mt-4 text-grey-800`}>{paragraph2}</p>

        {open &&
          MISSION.map((p) => (
            <p key={p.slice(0, 24)} className={`${BODY} mt-4 text-grey-700`}>
              {p}
            </p>
          ))}

        {/* `TextButton.icon(foregroundColor: Colors.red[200])` — 14px medium label, 18px icon, and no
            uppercase, because Material 3 is on by default (`pubspec.lock` pins Flutter 3.38.4). */}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="-ml-2 mt-[30px] inline-flex h-10 items-center gap-2 rounded-full px-4 font-body text-sm font-medium text-primary transition-colors hover:bg-primary-050"
        >
          <Icon name={open ? 'arrow_upward' : 'arrow_forward'} className="h-[18px] w-[18px]" />
          {open ? 'Show Less' : 'Learn More'}
        </button>
      </div>
    </section>
  )
}
