'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Icon, type MaterialIconName } from '@/components/ui'
import { ROUTES } from '@/lib/routes'
import { WaveCanvas } from './WaveCanvas'
import { CardWheel3D } from './CardWheel3D'

/**
 * The four sections below the hero, ported from Flutter's `LandingPageWeb.dart:563-582`
 * and its widgets: `HorizontalWheelScroll`, `PromoSection`, `ServicesAboutSection`.
 */

/**
 * 3D Circular Rotating Wheel component.
 * Replaces the flat horizontal row with Flutter's 3D cylindrical circular rotating carousel.
 */
export function CardWheel() {
  return <CardWheel3D />
}

/**
 * `promo_section.dart` — a 400 px band with `WavePainter` behind centered copy.
 *
 * Uses `WaveCanvas` which runs requestAnimationFrame tied to React's lifecycle,
 * so the wave road lines and moving light cars animate continuously,
 * never stopping when moving to another page or when refreshed!
 */
export function PromoBand() {
  return (
    <section className="relative min-h-[420px] w-full overflow-hidden bg-surface flex items-center justify-center my-6">
      {/* 1:1 Flutter WavePainter on Canvas */}
      <WaveCanvas />

      <div className="relative z-10 flex h-full items-center justify-center px-6 py-12">
        <div className="flex flex-col items-center text-center max-w-[700px]">
          <h2 className="font-poppins text-3xl sm:text-[48px] leading-[1.15] font-bold text-on-surface">
            Cheap. Fast. Better.
          </h2>
          <div className="mt-4" />
          <p className="font-inter text-xl sm:text-2xl font-medium text-on-surface">
            Let&apos;s build something great together.
          </p>
          <div className="mt-8" />
          <Link
            href={ROUTES.contacts}
            className="inline-flex items-center rounded-full bg-[#F28C82] px-8 py-4 font-poppins text-lg font-semibold text-black shadow-[var(--shadow-e2)] transition-all hover:opacity-90 hover:scale-105 active:scale-95"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </section>
  )
}

/** `services_about_section.dart:33-75` — the four service cards */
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
 * `services_about_section.dart:24-132`.
 *
 * Fully centered matching Flutter's `crossAxisAlignment: CrossAxisAlignment.center`
 * and `mainAxisAlignment: MainAxisAlignment.center`.
 */
export function ServicesBlock() {
  return (
    <section className="mx-auto flex w-full max-w-[1300px] flex-col items-center justify-center px-6 py-12 text-center">
      <h2 className="font-poppins text-[32px] leading-[normal] font-bold text-on-surface text-center">
        Our Services
      </h2>
      <div className="mt-8 flex w-full flex-col items-center justify-center gap-6 sm:flex-row sm:flex-wrap desk:justify-center">
        {SERVICES.map((s) => (
          <article
            key={s.title}
            className="flex w-full max-w-[300px] desk:w-[280px] shrink-0 flex-col items-center rounded-[16px] bg-surface p-6 text-center shadow-[0_4px_16px_rgba(0,0,0,0.06)] border border-grey-100 transition-all hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)] hover:-translate-y-1"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50">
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
 */
export function AboutTeaser() {
  return (
    <section className="mx-auto w-full max-w-[800px] px-6 py-12 text-center">
      <div className="flex flex-col items-center">
        <Image
          src="/logo-transparent.png"
          alt="Custom Ware Clothes logo"
          width={150}
          height={150}
          className="h-[150px] w-[150px] object-contain"
          unoptimized
        />
        <div className="mt-4" />
        <h2 className="font-poppins text-[28px] leading-[normal] font-bold text-on-surface">About Us</h2>
        <div className="mt-4" />
        <p className="text-center font-inter text-base leading-[1.6] text-on-surface">
          With over a decade of experience in the printing industry, we specialize in delivering
          high-quality custom printed apparel. Our state-of-the-art printing facility ensures that
          your designs are reproduced with precision and vibrancy on every garment.
        </p>
        <div className="mt-8" />
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            href={ROUTES.contacts}
            className="inline-flex items-center gap-2 rounded-[8px] bg-black px-6 py-3 font-poppins text-sm font-medium text-primary transition-colors hover:bg-grey-800"
          >
            <Icon name="phone" className="h-5 w-5 text-primary" />
            Contact Us
          </Link>
          <Link
            href={ROUTES.about}
            className="inline-flex items-center gap-2 rounded-[8px] border border-primary bg-surface px-6 py-3 font-poppins text-sm font-medium text-primary transition-colors hover:bg-primary-050"
          >
            <Icon name="email" className="h-5 w-5 text-primary" />
            Learn More
          </Link>
        </div>
      </div>
    </section>
  )
}
