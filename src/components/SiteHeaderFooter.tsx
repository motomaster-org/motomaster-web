'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useMemo, useState, type ReactNode } from 'react'
import type { Category, Product } from '@/types/store'
import { ConfirmModal } from './ConfirmModal'
import { Drawer } from './Drawer'
import { Icon } from './Icons'
import { LoginModal } from './LoginModal'
import { useStore } from './StoreContext'
import { TrackOrderDrawer } from './TrackOrderDrawer'
import { MobileBottomNav } from './layout/MobileBottomNav'
import { ScrollToTopButton } from './layout/ScrollToTopButton'
import { SiteFooter } from './layout/SiteFooter'
import { SiteHeader } from './layout/SiteHeader'
import { BagDrawer } from './layout/drawers/BagDrawer'
import { PolicyDrawer } from './layout/drawers/PolicyDrawer'
import { SavedDrawer } from './layout/drawers/SavedDrawer'
import { SearchDrawer } from './layout/drawers/SearchDrawer'
import { DARK_BTN, ICON_BTN, LIGHT_BTN, MENU_LINK, SHELL } from './layout/layoutStyles'

export { DARK_BTN, ICON_BTN, LIGHT_BTN, SHELL }

export function matchesFilterCategory(product: Product, category: string): boolean {
  if (category === 'All products') return true
  if (category === 'Duos') return product.packCount === 2
  if (category === 'Trios') return product.packCount === 3
  return product.categoryName === category || product.parentCategoryName === category
}

export function SiteShell({
  products,
  categories,
  onJumpSection,
  children,
}: {
  products: Product[]
  categories?: Category[]
  activeCategory?: string
  activeBrand?: string
  onSelectCategory?: (category: string) => void
  onJumpSection?: (id: string) => void
  children: ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const {
    categories: storeCategories,
    user,
    setUser,
    savedIds,
    panel,
    setPanel,
    loginOpen,
    setLoginOpen,
    statusMessage,
    bagCount,
  } = useStore()

  const [query, setQuery] = useState('')
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const navCategories = useMemo(
    () => (categories && categories.length > 0 ? categories : storeCategories),
    [categories, storeCategories]
  )

  async function handleSignOut() {
    setPanel(null)
    await fetch('/api/auth/logout', { method: 'POST' })
    setUser(null)
    router.refresh()
  }

  function handleJump(id: string) {
    setPanel(null)
    if (pathname === '/' && onJumpSection) {
      onJumpSection(id)
      return
    }
    router.push(`/#${id}`)
  }

  const panelTitles: Record<string, string> = {
    search: 'Search Moto Master',
    bag: `Shopping bag (${bagCount})`,
    saved: `Saved products (${savedIds.length})`,
    menu: 'Menu',
    track: 'Track Order',
    about: 'About Moto Master',
    shipping: 'Shipping & returns',
    privacy: 'Privacy Policy',
    terms: 'Terms & Conditions',
  }

  return (
    <>
      <SiteHeader
        products={products}
        navCategories={navCategories}
        pathname={pathname}
        query={query}
        setQuery={setQuery}
        onOpenSignOutConfirm={() => setSignOutConfirmOpen(true)}
      />

      <main className="bg-white">{children}</main>

      <SiteFooter pathname={pathname} navCategories={navCategories} />

      <p role="status" className="sr-only">
        {statusMessage}
      </p>

      {panel && (
        <Drawer
          title={panelTitles[panel] ?? ''}
          side={panel === 'menu' ? 'left' : 'right'}
          autoFocusSelector={panel === 'search' ? '#product-search' : '#drawer-title'}
          lockOuterScroll={panel === 'bag'}
          close={() => setPanel(null)}
        >
          {panel === 'bag' && <BagDrawer products={products} />}

          {panel === 'search' && (
            <SearchDrawer products={products} query={query} setQuery={setQuery} />
          )}

          {panel === 'saved' && <SavedDrawer products={products} />}

          {panel === 'menu' && (
            <nav
              aria-label="Store navigation"
              className="flex flex-1 flex-col items-start justify-start px-5 py-3 text-left sm:px-7 sm:py-4"
            >
              <div className="w-full space-y-1">
                <Link href="/shop" onClick={() => setPanel(null)} className={MENU_LINK}>
                  <Icon name="box" size={20} />
                  <span>Shop All</span>
                </Link>
                <Link href="/brands" onClick={() => setPanel(null)} className={MENU_LINK}>
                  <Icon name="filter" size={20} />
                  <span>Brands</span>
                </Link>
                <Link href="/new-arrivals" onClick={() => setPanel(null)} className={MENU_LINK}>
                  <Icon name="plus" size={20} />
                  <span>New Arrivals</span>
                </Link>
                <Link href="/best-sellers" onClick={() => setPanel(null)} className={MENU_LINK}>
                  <Icon name="heart" size={20} />
                  <span>Best Sellers</span>
                </Link>
                <button
                  type="button"
                  className={MENU_LINK}
                  onClick={() => handleJump('offers')}
                >
                  <Icon name="shield" size={20} />
                  <span>Offers</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPanel('track')}
                  className={MENU_LINK}
                >
                  <Icon name="search" size={20} />
                  <span>Track Order</span>
                </button>
                {user ? (
                  <Link href="/account" onClick={() => setPanel(null)} className={MENU_LINK}>
                    <Icon name="user" size={20} />
                    <span>My Account</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setPanel(null)
                      setLoginOpen(true)
                    }}
                    className={MENU_LINK}
                  >
                    <Icon name="user" size={20} />
                    <span>Customer Login / Register</span>
                  </button>
                )}
                {user && (
                  <button
                    type="button"
                    onClick={() => {
                      setPanel(null)
                      setSignOutConfirmOpen(true)
                    }}
                    className={`${MENU_LINK} text-red-700`}
                  >
                    <Icon name="arrowLeft" size={20} />
                    <span>Sign Out</span>
                  </button>
                )}
                <Link href="/about" className={MENU_LINK} onClick={() => setPanel(null)}>
                  <Icon name="home" size={20} />
                  <span>About Moto Master</span>
                </Link>
                <Link href="/contact" className={MENU_LINK} onClick={() => setPanel(null)}>
                  <Icon name="phone" size={20} />
                  <span>Contact Us</span>
                </Link>
              </div>
            </nav>
          )}

          {panel === 'track' && <TrackOrderDrawer />}

          {(panel === 'about' ||
            panel === 'shipping' ||
            panel === 'privacy' ||
            panel === 'terms') && <PolicyDrawer kind={panel} />}
        </Drawer>
      )}

      <MobileBottomNav pathname={pathname} navCategories={navCategories} />
      <ScrollToTopButton />

      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
      <ConfirmModal
        open={signOutConfirmOpen}
        title="Sign Out?"
        message="Are you sure you want to sign out of your Moto Master account?"
        confirmLabel="Sign Out"
        tone="danger"
        loading={signingOut}
        onCancel={() => {
          if (!signingOut) setSignOutConfirmOpen(false)
        }}
        onConfirm={async () => {
          setSigningOut(true)
          try {
            await handleSignOut()
          } finally {
            setSigningOut(false)
            setSignOutConfirmOpen(false)
          }
        }}
      />
    </>
  )
}
