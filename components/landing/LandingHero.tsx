'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { AnimatedWord } from './AnimatedWord'
import { ROUTES } from '@/lib/routes'

const WORDS = ['Hero', 'Legend', 'Legacy', 'Creativity', 'Innovation', 'Message'] as const

/**
 * Hero, ported from `LandingPageWeb.dart:298-457` (the `SliverAppBar`) and `:493-560`
 * (the "Wear Your ___" line).
 *
 * The Dart's `SliverAppBar(pinned: true, expandedHeight: 50vh)` collapses its background as the page
 * scrolls and keeps a 56px bar, into which a logo + 'CWC' fades (`AnimatedOpacity`, 300ms) once the
 * offset passes `screenHeight / 4`. A CSS-pinned collapsing bar with a progressive fade needs
 * scroll-driven animations, which Safari does not ship yet, so this reproduces the two *states*
 * against a threshold instead of the continuous collapse: identical at rest (bar transparent) and
 * identical once scrolled, snapping between them rather than cross-fading on every pixel.
 *
 * Everything else here is literal, including three things that look like mistakes:
 * - 'Design Your Style' is 48px at every width. The Dart has no responsive branch for it, so it
 *   overflows a 320px screen exactly as the live app does.
 * - That headline is *not* Poppins: `:365` sets `fontFamily: 'Poppins'` as a bare string and
 *   `pubspec.yaml` declares no `fonts:` block, so Flutter falls back to Roboto. Reproduced with
 *   `--font-body`, because matching the app means matching what it actually paints.
 * - `Flutter` `Shadow(blurRadius: 20)` maps to a CSS blur-radius of half that value.
 */
export function LandingHero() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight / 4)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <div
        className="sticky top-0 z-30 flex h-14 items-center gap-2 bg-surface px-2 transition-opacity duration-300"
        style={{ opacity: scrolled ? 1 : 0 }}
        aria-hidden={!scrolled}
      >
        <Image src="/logo-transparent.png" alt="" width={30} height={30} unoptimized />
        <span className="font-poppins text-xl font-bold text-primary">CWC</span>
      </div>

      <section className="relative h-[50vh] min-h-[280px] w-full overflow-hidden">
        <Image
          src="/landing/sliverbar.webp"
          alt=""
          fill
          className="object-cover object-center"
          priority
          sizes="100vw"
        />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(to bottom, rgba(0,0,0,0.5) 10%, rgba(0,0,0,0.2) 50%, rgba(0,0,0,0) 90%)',
          }}
        />

        <div className="absolute inset-0 flex items-center justify-center px-5">
          <div className="flex flex-col items-center">
            <h1
              className="text-center font-body text-[48px] leading-[normal] font-extrabold text-white [text-shadow:0_4px_10px_rgba(0,0,0,0.54)]"
            >
              Design Your Style
            </h1>
            <div className="mt-4" />
            <p className="rounded-[20px] border border-white-20 bg-black-30 px-4 py-2 text-center font-inter text-lg font-medium text-white [text-shadow:0_2px_2px_rgba(0,0,0,0.45)]">
              Custom apparel for your unique personality
            </p>
            <div className="mt-[30px]" />
            <Link
              href={ROUTES.products}
              className="rounded-[50px] bg-primary px-10 py-5 font-poppins text-lg font-semibold tracking-[0.5px] text-white shadow-[0_5px_5px_-3px_rgba(239,154,154,0.5),0_8px_10px_1px_rgba(239,154,154,0.5),0_3px_14px_2px_rgba(239,154,154,0.5)] transition-colors hover:bg-primary-300"
            >
              Explore Products
            </Link>
          </div>
        </div>

        <Image
          src="/logo-transparent.png"
          alt="Custom Ware Clothes logo"
          width={80}
          height={80}
          className="absolute bottom-5 right-5 h-20 w-auto"
          unoptimized
        />
      </section>

      <section className="px-6 pt-6">
        <h2 className="text-center font-poppins text-[32px] leading-[normal] font-bold text-black-87 tracking-[-0.5px]">
          Discover Our Custom Collections
        </h2>
        <div className="mt-4" />
        <p className="text-center font-inter text-lg leading-[1.5] text-black-54">
          Browse through our innovative designs and customizable products
        </p>
      </section>

      <section className="flex flex-col items-center py-5 desk:flex-row desk:justify-center desk:gap-[10px]">
        <span className="font-poppins text-[36px] leading-[normal] font-normal text-primary desk:text-[64px]">
          Wear Your
        </span>
        <AnimatedWord
          words={WORDS}
          className="font-poppins text-[36px] leading-[normal] font-semibold desk:text-[64px]"
        />
      </section>
    </>
  )
}
