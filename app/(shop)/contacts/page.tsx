import type { Metadata } from 'next'
import { BrandIcon } from '@/components/ui'
import { BUSINESS_HOURS, CONTACT, SOCIAL_LINKS } from '@/lib/contact'
import { ContactForm } from '@/components/contact/ContactForm'

export const metadata: Metadata = {
  title: 'Contact',
  description:
    'Reach Custom Ware Clothes in Addis Ababa — phone, opening hours, and the shop on Instagram, Facebook, Twitter and LinkedIn.',
}

/**
 * Ported from `Web/Screens/contact/contact_page.dart` + `widgets/social_section.dart`.
 *
 * `ContactForm` is deliberately not ported. It collects SMTP credentials in the browser and posts
 * them to `customwearbackend.vercel.app/send-email`, so it is a credential leak before it is a form;
 * it returns with the `/api/contact` route-handler package. That is the only thing missing from this
 * page — the row keeps the Dart's 60px gap, which collapses to nothing when it has one child, so the
 * social rail sits at exactly the width and position it occupies in the app.
 *
 * Two breakpoints, and they are not the same kind:
 * - `isMobile = screenWidth < 768` asks `MediaQuery`, so it is the viewport and it is Tailwind's `md:`.
 * - `isWide = constraints.maxWidth > 900` asks a `LayoutBuilder`, so it is the *content* width after
 *   that 16/24px padding — a container query, not a media query. 901px because the test is strict.
 */
export default function ContactsPage() {
  return (
    <div className="px-4 py-6 md:px-6 md:py-10">
      <h1 className="font-body text-[28px] leading-[normal] font-bold text-on-surface md:text-5xl">
        Contact Us
      </h1>
      <p className="mt-2 font-body text-base text-grey-400 md:text-lg">Get in touch with our team</p>

      <div className="@container mt-[60px]">
        <div className="flex flex-col gap-10 @min-[901px]:flex-row @min-[901px]:items-start @min-[901px]:gap-[60px]">
          {/* `SizedBox(width: isWide ? 300 : double.infinity)` — the rail is 300 wide beside the
              form and full width above it. */}
          <div className="w-full @min-[901px]:w-[300px] @min-[901px]:shrink-0">
            <h2 className="font-body text-2xl font-bold text-on-surface">Connect With Us</h2>

            <div className="mt-6 flex flex-col gap-4">
              {SOCIAL_LINKS.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="flex items-center gap-4 rounded-[var(--radius-control)] border border-grey-800 px-4 py-3 transition-colors hover:bg-primary-050"
                >
                  <BrandIcon name={s.icon} size={20} className="text-primary" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-body text-base font-bold text-on-surface">
                      {s.label}
                    </span>
                    <span className="mt-0.5 block truncate font-body text-sm text-grey-400">
                      {s.handle}
                    </span>
                  </span>
                </a>
              ))}
            </div>

            <h3 className="mt-8 font-body text-xl font-bold text-on-surface">Business Hours</h3>
            {/* One `Text` with embedded newlines in the Dart (`social_section.dart:80`), so this is
                one paragraph with `white-space: pre-line` rather than three of them. */}
            <p className="mt-3 font-body text-base leading-[1.6] whitespace-pre-line text-grey-400">
              {BUSINESS_HOURS.join('\n')}
            </p>
            {/* The app paints this as plain text. It is a `tel:` link here, styled to be
                indistinguishable from that plain text — a phone number nobody can tap on a phone is
                a regression, not a parity. */}
            <p className="mt-3 font-body text-base leading-[1.6] text-grey-400">
              <a href={`tel:${CONTACT.phoneE164}`} className="hover:underline">
                {`Phone: ${CONTACT.phoneLabel}`}
              </a>
            </p>
          </div>

          <div className="w-full @min-[901px]:flex-1">
            <ContactForm />
          </div>
        </div>
      </div>
    </div>
  )
}
