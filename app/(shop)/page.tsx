import { LandingHero } from '@/components/landing/LandingHero'
import { AboutTeaser, CardWheel, PromoBand, ServicesBlock } from '@/components/landing/LandingSections'

/**
 * Home, ported from `Web/Screens/Landing/LandingPageWeb.dart`.
 *
 * The Dart's `CustomScrollView` lists four slivers after the app bar (`:563-582`) and this renders
 * them in that order: the wheel, the promo band, then the services + about block that
 * `ServicesAboutSection` paints as one widget. There is no page-level padding in the Dart — each
 * section owns its own — so nothing wraps them here either.
 */
export default function LandingPage() {
  return (
    <>
      <LandingHero />
      <CardWheel />
      <PromoBand />
      <ServicesBlock />
      <AboutTeaser />
    </>
  )
}
