import type { Metadata, Viewport } from 'next'
import { Inter, Outfit, Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'
import { StoreProvider } from '@/components/StoreContext'
import { getBrands, getCategories, getStoreSettings } from '@/lib/db/catalog-repo'
import { absoluteUrl, getSiteOrigin, LOCAL_SEO_KEYWORDS } from '@/lib/seo'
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
  const origin = getSiteOrigin()
  const firstHero = settings.heroImageUrl?.split(',')[0]?.trim()
  const ogImage = absoluteUrl(firstHero || settings.logoUrl)
  const localDescription = `${settings.heroSubtitle} Automotive care products retail store in Angamaly, Ernakulam, Kerala.`
  return {
    metadataBase: new URL(origin),
    title: {
      default: `${settings.storeName} — Polishes & Compounds`,
      template: `%s | ${settings.storeName}`,
    },
    description: localDescription,
    keywords: [settings.storeName, ...LOCAL_SEO_KEYWORDS],
    icons: {
      icon: [{ url: '/favicon.png', type: 'image/png', sizes: '512x512' }],
      apple: [{ url: '/apple-touch-icon.png', sizes: '512x512', type: 'image/png' }],
      shortcut: ['/favicon.png'],
    },
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      siteName: settings.storeName,
      title: `${settings.storeName} — Polishes & Compounds`,
      description: localDescription,
      images: [
        {
          url: ogImage,
          alt: settings.storeName,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${settings.storeName} — Polishes & Compounds`,
      description: localDescription,
      images: [ogImage],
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
        className="min-h-dvh bg-white font-sans text-ink antialiased"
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

