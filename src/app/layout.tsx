import type { Metadata, Viewport } from 'next'
import { Barlow, Chakra_Petch } from 'next/font/google'
import './globals.css'
import { StoreProvider } from '@/components/StoreContext'
import { getCategories, getStoreSettings } from '@/lib/db/catalog-repo'
import { getSessionUser } from '@/lib/auth'
import { getUserWishlistIds } from '@/lib/db/user-repo'

const barlow = Barlow({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-barlow',
  display: 'swap',
})

const chakraPetch = Chakra_Petch({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-chakra',
  display: 'swap',
})

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#101b2a',
}

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStoreSettings()
  return {
    title: {
      default: `${settings.storeName} — Polishes & Compounds`,
      template: `%s | ${settings.storeName}`,
    },
    description: settings.heroSubtitle,
    icons: {
      icon: '/favicon.png',
    },
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const [settings, user, categories] = await Promise.all([
    getStoreSettings(),
    getSessionUser(),
    getCategories(),
  ])
  const wishlistIds = user ? await getUserWishlistIds(user.id) : []

  return (
    <html lang="en" className={`${barlow.variable} ${chakraPetch.variable}`}>
      <body className="min-h-dvh bg-white font-sans text-ink antialiased">
        <StoreProvider
          initialSettings={settings}
          initialCategories={categories}
          initialUser={user}
          initialWishlistIds={wishlistIds}
        >
          {children}
        </StoreProvider>
      </body>
    </html>
  )
}

