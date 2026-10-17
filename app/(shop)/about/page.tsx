import type { Metadata } from 'next'
import { AboutSection } from '@/components/about/AboutSection'
import type { MaterialIconName } from '@/components/ui'

export const metadata: Metadata = {
  title: 'About',
  description:
    'Custom Ware Clothes — custom apparel printing and finishing in Addis Ababa. Single pieces, bulk orders and B2B apparel solutions.',
}

/**
 * Ported from `Web/Screens/about/about_page.dart`.
 *
 * The prose is verbatim from the Dart, including the lowercase `addis ababa` and the straight
 * apostrophes. The page is Roboto-only and has zero elevation anywhere — `GoogleFonts` is used for
 * the family, never for a shape, and the only boxes are the four photographs.
 *
 * The Dart caps nothing: it is `Padding(horizontal: 24)` around a `Column`, so on a 2560px screen the
 * paragraphs run 2512px wide and the figures take the other half. Reproduced as-is; there is no
 * `max-w-` on this page because the app has none either.
 */
const SECTIONS: readonly {
  icon: MaterialIconName
  title: string
  paragraph1: string
  paragraph2: string
  src: string
  alt: string
  imageSide: 'left' | 'right'
  narrowHeight: number
  wideHeight: number
}[] = [
  {
    icon: 'people_outline',
    title: 'Who We Are',
    paragraph1:
      "Custom Ware Clothes is a premier apparel customization company founded in 2025 with a passion for turning ordinary clothing into unique personal expressions. Based in addis ababa, we've grown from a small local shop to an industry leader serving clients nationwide.",
    paragraph2:
      'Our team combines artistic vision with technical expertise to deliver exceptional custom apparel solutions. We pride ourselves on sustainability, using eco-friendly materials and processes whenever possible while maintaining the highest quality standards in the industry.',
    src: '/about/team.webp',
    alt: 'The Custom Ware Clothes team',
    imageSide: 'right',
    narrowHeight: 300,
    wideHeight: 550,
  },
  {
    icon: 'brush_outlined',
    title: 'Custom Printing Excellence',
    paragraph1:
      'We specialize in premium custom printing on all types of clothing and apparel. From logos and graphics to personalized designs, our state-of-the-art printing technology ensures vibrant, long-lasting results on everything from t-shirts and hoodies to accessories.',
    paragraph2:
      'Our expert team can transform your creative vision into wearable art with precise detail and exceptional color accuracy. Whether you need a single custom piece or bulk orders for your team or business, we deliver consistent quality across all products.',
    src: '/about/tshirts.webp',
    alt: 'Custom printed t-shirts',
    imageSide: 'right',
    narrowHeight: 250,
    wideHeight: 400,
  },
  {
    icon: 'rocket_launch_outlined',
    title: 'Fast, High-Quality Service',
    paragraph1:
      'We pride ourselves on combining rapid turnaround times with exceptional quality. Our efficient production process ensures your custom orders are completed quickly without compromising on craftsmanship or attention to detail.',
    paragraph2:
      'Using industry-leading equipment and premium materials, we maintain consistent quality standards that exceed expectations. Our dedicated quality control team inspects every item to ensure perfect results, and we stand behind our work with a satisfaction guarantee.',
    src: '/about/hoodies.webp',
    alt: 'Finished hoodies',
    imageSide: 'left',
    narrowHeight: 250,
    wideHeight: 400,
  },
  {
    icon: 'business_outlined',
    title: 'B2B Solutions',
    paragraph1:
      "Custom Ware Clothes offers specialized services for businesses of all sizes. From corporate uniforms and branded merchandise to event-specific apparel, we provide comprehensive B2B solutions tailored to your company's unique needs.",
    paragraph2:
      'Our dedicated account managers work closely with business clients to understand their requirements and deliver consistent results across multiple orders and campaigns. We offer volume discounts, streamlined reordering, and customized fulfillment options to support your business goals.',
    src: '/about/b2b.webp',
    alt: 'Branded shirts for a corporate order',
    imageSide: 'right',
    narrowHeight: 250,
    wideHeight: 400,
  },
]

export default function AboutPage() {
  return (
    /* `EdgeInsets.symmetric(horizontal: 24, vertical: 40)` — and note the trailing 80px below the
       last section, which the Dart writes explicitly rather than as a gap. */
    <div className="px-6 py-10">
      <h1 className="font-body text-5xl font-bold text-on-surface">About Us</h1>
      <p className="mt-2 font-body text-lg text-grey-400">
        Custom Ware Clothes - Premium Customization Services
      </p>

      <div className="mt-[60px] flex flex-col gap-20">
        {SECTIONS.map((s) => (
          <AboutSection key={s.title} {...s} />
        ))}
      </div>

      <div className="h-20" />
    </div>
  )
}
