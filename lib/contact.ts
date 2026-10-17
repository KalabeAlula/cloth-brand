import type { BrandIconName } from '@/components/ui/BrandIcon'

/**
 * One source for the shop's public contact details. The contact page's social rail and the
 * footer-less mobile chrome both render these, so a number change is a single edit.
 *
 * Values and display forms are copied from `Web/Screens/contact/widgets/social_section.dart`,
 * which is the only place the old app states them. Note that Facebook and LinkedIn carry a
 * *page title* as their subtitle while Instagram and Twitter carry a *handle* — that is what the
 * Dart passes, and `contact_page.dart` renders it verbatim.
 */
export const CONTACT = {
  /** E.164, used for `tel:` hrefs. */
  phoneE164: '+251942120480',
  /** Display form, exactly as `social_section.dart:101` writes it. */
  phoneLabel: '+251-942-120-480',
  city: 'Addis Ababa',
  country: 'Ethiopia',
} as const

export const SOCIAL_LINKS: readonly {
  icon: BrandIconName
  label: string
  handle: string
  href: string
}[] = [
  {
    icon: 'instagram',
    label: 'Instagram',
    handle: '@customwareclothes',
    href: 'https://instagram.com/customwareclothes',
  },
  {
    icon: 'facebook-f',
    label: 'Facebook',
    handle: 'Custom Ware Clothes',
    href: 'https://facebook.com/customwareclothes',
  },
  {
    icon: 'twitter',
    label: 'Twitter',
    handle: '@customwareclothes',
    href: 'https://twitter.com/customwareclothes',
  },
  {
    icon: 'linkedin',
    label: 'LinkedIn',
    handle: 'Custom Ware Clothes',
    href: 'https://linkedin.com/company/customwareclothes',
  },
]

/** `social_section.dart:92` — three lines, one `Text` with embedded newlines. */
export const BUSINESS_HOURS = [
  'Monday - Friday: 9:00 AM - 6:00 PM',
  'Saturday: 10:00 AM - 4:00 PM',
  'Sunday: Closed',
] as const
