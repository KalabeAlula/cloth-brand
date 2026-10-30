import type { Metadata, Viewport } from 'next'
import { fontVariables } from '@/styles/fonts'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'Custom Ware Clothes — made to order in Addis Ababa',
    template: '%s · Custom Ware Clothes',
  },
  description:
    'Custom apparel printed and finished in Addis Ababa. Choose your garment, colour and size, add your own artwork, pay with Chapa or Telebirr.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
}

export const viewport: Viewport = {
  themeColor: '#FFFFFF',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body
        className="min-h-dvh bg-surface text-on-surface antialiased"
        suppressHydrationWarning
      >
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-on-surface focus:px-3 focus:py-2 focus:text-surface"
        >
          Skip to content
        </a>
        {/* No <main> here: each route group supplies its own, wrapped in whatever
            chrome that group has. See NavigationShell. */}
        {children}
      </body>
    </html>
  )
}
