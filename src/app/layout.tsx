import type { Metadata, Viewport } from 'next'
import { Inter, Outfit, Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'
import { StoreProvider } from '@/components/StoreContext'
import { getBrands, getCategories, getStoreSettings } from '@/lib/db/catalog-repo'
import { getSessionUser } from '@/lib/auth'
import { getUserWishlistIds } from '@/lib/db/user-repo'

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
})

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-outfit',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
})

export const dynamic = 'force-dynamic'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#101b2a',
}

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStoreSettings()
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://motomastercarcare.in'),
    title: {
      default: `${settings.storeName} — Polishes & Compounds`,
      template: `%s | ${settings.storeName}`,
    },
    description: settings.heroSubtitle,
    keywords: [
      'car care products Kerala',
      'car care products Ernakulam',
      'car care products Angamaly',
      'car wash machines Kerala',
      'car detailing machines Ernakulam',
      'pressure washer Kerala',
      'foam cannon',
      'auto detailing supplies India',
      'Moto Master Car Care',
    ],
    openGraph: {
      siteName: settings.storeName,
      locale: 'en_IN',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
      },
    },
    icons: {
      icon: [{ url: '/favicon.png', type: 'image/png', sizes: '512x512' }],
      apple: [{ url: '/favicon.png', sizes: '512x512', type: 'image/png' }],
      shortcut: ['/favicon.png'],
    },
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const [settings, user, categories, brands] = await Promise.all([
    getStoreSettings(),
    getSessionUser(),
    getCategories(),
    getBrands(),
  ])
  const wishlistIds = user ? await getUserWishlistIds(user.id) : []

  return (
    <html lang="en" className={`${plusJakartaSans.variable} ${outfit.variable} ${inter.variable}`}>
      <body
        className="min-h-dvh bg-[#f4f6f9] font-sans text-ink antialiased"
        suppressHydrationWarning
      >
        <StoreProvider
          initialSettings={settings}
          initialCategories={categories}
          initialBrands={brands}
          initialUser={user}
          initialWishlistIds={wishlistIds}
        >
          {children}
        </StoreProvider>
      </body>
    </html>
  )
}

