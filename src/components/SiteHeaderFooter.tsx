'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Category, Product } from '@/types/store'
import { searchProducts } from '@/lib/search'
import { formatWeightFromGrams } from '@/lib/shipping'
import { ConfirmModal } from './ConfirmModal'
import { Drawer } from './Drawer'
import { Icon } from './Icons'
import { LoginModal } from './LoginModal'
import { Logo, ProductPhoto } from './ProductVisuals'
import { calculateBagShipping, resolveBagLines, useStore } from './StoreContext'
import { TrackOrderDrawer } from './TrackOrderDrawer'

export const SHELL =
  'mx-auto w-[calc(100%-32px)] max-w-7xl sm:w-[calc(100%-64px)] lg:w-[calc(100%-112px)]'
export const ICON_BTN =
  'inline-flex size-11 shrink-0 items-center justify-center transition-colors hover:bg-neutral-100'
export const DARK_BTN =
  'inline-flex min-h-12 items-center justify-center gap-3 rounded-lg bg-ink px-5 text-sm font-semibold text-white transition-all duration-200 hover:bg-brand active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50'
export const LIGHT_BTN =
  'inline-flex min-h-12 w-fit items-center gap-5 rounded-lg bg-white px-5 text-sm font-semibold text-ink transition-all duration-200 hover:bg-neutral-200 active:translate-y-px'

const MENU_LINK =
  'flex min-h-12 w-full items-center justify-center py-2.5 text-center font-display text-xl font-medium tracking-tight hover:text-brand sm:min-h-14 sm:py-3 sm:text-[26px]'

export function matchesFilterCategory(product: Product, category: string): boolean {
  if (category === 'All products') return true
  if (category === 'Duos') return product.packCount === 2
  if (category === 'Trios') return product.packCount === 3
  return product.categoryName === category || product.parentCategoryName === category
}

export function SiteShell({
  products,
  categories,
  activeCategory,
  activeBrand,
  onSelectCategory,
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
    settings,
    categories: storeCategories,
    brands: storeBrands,
    user,
    setUser,
    bag,
    updateBag,
    savedIds,
    toggleSaved,
    panel,
    setPanel,
    loginOpen,
    setLoginOpen,
    statusMessage,
    money,
    bagCount,
  } = useStore()

  const [query, setQuery] = useState('')
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false)
  const [mobileCatClosing, setMobileCatClosing] = useState(false)

  function closeMobileCategories() {
    if (mobileCatClosing) return
    setMobileCatClosing(true)
    window.setTimeout(() => {
      setMobileCategoriesOpen(false)
      setMobileCatClosing(false)
    }, 220)
  }
  const [placeholderIndex, setPlaceholderIndex] = useState(0)
  const [searchFocused, setSearchFocused] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const mobileSearchInputRef = useRef<HTMLInputElement>(null)
  const searchBoxRef = useRef<HTMLDivElement>(null)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const profileMenuRef = useRef<HTMLDivElement>(null)
  const [openNavDropdown, setOpenNavDropdown] = useState<'category' | 'brand' | null>(null)
  const navDropdownRef = useRef<HTMLDivElement | null>(null)
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [newsletterMessage, setNewsletterMessage] = useState('')
  const [mobileHeaderVisible, setMobileHeaderVisible] = useState(true)
  const [footerAccordion, setFooterAccordion] = useState<'categories' | 'care' | null>(null)
  const lastScrollYRef = useRef(0)

  useEffect(() => {
    setMobileHeaderVisible(true)
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname])

  useEffect(() => {
    function onScroll() {
      const y = window.scrollY
      const last = lastScrollYRef.current
      if (y <= 16 || mobileSearchOpen || openNavDropdown || panel) {
        setMobileHeaderVisible(true)
      } else if (y > last + 4 && y > 64) {
        setMobileHeaderVisible(false)
      } else if (y < last - 4) {
        setMobileHeaderVisible(true)
      }
      lastScrollYRef.current = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [mobileSearchOpen, openNavDropdown, panel])

  useEffect(() => {
    if (!profileMenuOpen && !searchFocused && !openNavDropdown) return
    function handleOutsideClick(e: MouseEvent) {
      const target = e.target as Node
      if (profileMenuOpen && profileMenuRef.current && !profileMenuRef.current.contains(target)) {
        setProfileMenuOpen(false)
      }
      if (searchFocused && searchBoxRef.current && !searchBoxRef.current.contains(target)) {
        setSearchFocused(false)
      }
      if (openNavDropdown && navDropdownRef.current && !navDropdownRef.current.contains(target)) {
        setOpenNavDropdown(null)
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpenNavDropdown(null)
        setProfileMenuOpen(false)
        setSearchFocused(false)
        setMobileSearchOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [profileMenuOpen, searchFocused, openNavDropdown])

  async function handleSignOut() {
    setProfileMenuOpen(false)
    setPanel(null)
    await fetch('/api/auth/logout', { method: 'POST' })
    setUser(null)
    router.refresh()
  }

  const navCategories = useMemo(
    () => (categories && categories.length > 0 ? categories : storeCategories),
    [categories, storeCategories]
  )

  const navBrands = useMemo(() => {
    if (storeBrands && storeBrands.length > 0) {
      return storeBrands
    }
    const map = new Map<string, { id: number; name: string; slug: string; logoUrl: string | null }>()
    for (const p of products) {
      if (!p.brandSlug || map.has(p.brandSlug)) continue
      map.set(p.brandSlug, { id: p.brandId, name: p.brandName, slug: p.brandSlug, logoUrl: null })
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
  }, [storeBrands, products])

  const bagLines = useMemo(() => resolveBagLines(bag, products), [products, bag])

  const subtotal = useMemo(
    () => bagLines.reduce((total, line) => total + line.unitPrice * line.quantity, 0),
    [bagLines]
  )

  const searchResults = useMemo(() => searchProducts(products, query), [products, query])

  const placeholderNames = useMemo(() => {
    const names = products.slice(0, 6).map((p) => p.name)
    return names.length > 0 ? names : ['Rupes BigFoot', 'Menzerna 2500', 'Finishing Polish']
  }, [products])

  useEffect(() => {
    if (query.length > 0 || placeholderNames.length <= 1) return
    const timer = window.setInterval(() => {
      if (document.hidden) return
      setPlaceholderIndex((i) => (i + 1) % placeholderNames.length)
    }, 2500)
    return () => window.clearInterval(timer)
  }, [query.length, placeholderNames.length])

  const savedProducts = useMemo(
    () => products.filter((p) => savedIds.includes(p.id)),
    [products, savedIds]
  )

  function handleCategoryNavigate(category: string) {
    setPanel(null)
    if (pathname === '/' && onSelectCategory) {
      onSelectCategory(category)
      return
    }
    if (category === 'All products') {
      router.push('/shop')
      return
    }
    const matched = navCategories.find((c) => c.name === category)
    if (matched) {
      router.push(`/category/${matched.slug}`)
      return
    }
    router.push(`/shop?category=${encodeURIComponent(category)}`)
  }

  function handleJump(id: string) {
    setPanel(null)
    if (pathname === '/' && onJumpSection) {
      onJumpSection(id)
      return
    }
    router.push(`/#${id}`)
  }

  async function handleNewsletterSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!newsletterEmail.trim()) return
    setNewsletterStatus('loading')
    setNewsletterMessage('')
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail }),
      })
      const data = (await res.json()) as { ok?: boolean; error?: string }
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not subscribe right now.')
      }
      setNewsletterStatus('success')
      setNewsletterMessage('Subscribed! Watch your inbox for product updates.')
      setNewsletterEmail('')
    } catch (err) {
      setNewsletterStatus('error')
      setNewsletterMessage(err instanceof Error ? err.message : 'Subscription failed.')
    }
  }

  const detail = panel && typeof panel === 'object' ? panel : null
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

  const shippingCalc = useMemo(
    () => calculateBagShipping(bagLines, settings),
    [bagLines, settings]
  )
  const freeShippingRemaining = shippingCalc.amountToFreeNonWeightShipping
  const freeShippingProgress =
    shippingCalc.hasNonWeightBasedItems &&
    !shippingCalc.hasWeightBasedItems &&
    shippingCalc.nonWeightShippingEnabled
      ? Math.min(
          100,
          Math.round(
            (subtotal / Math.max(1, shippingCalc.nonWeightFreeShippingThreshold)) * 100
          )
        )
      : 0

  function renderSaveButton(product: Product) {
    const isSaved = savedIds.includes(product.id)
    return (
      <button
        type="button"
        aria-label={isSaved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
        aria-pressed={isSaved}
        onClick={() => toggleSaved(product)}
        className={`${ICON_BTN} bg-white/90 ${isSaved ? 'text-brand [&_svg]:fill-current' : ''}`}
      >
        <Icon name="heart" size={19} />
      </button>
    )
  }

  function renderResultList(list: Product[], empty: string) {
    if (!list.length) {
      return <p className="py-6 text-sm text-neutral-700">{empty}</p>
    }
    return (
      <ul className="space-y-2.5 pt-3">
        {list.map((product) => (
          <li key={product.id}>
            <Link
              href={`/products/${product.slug}`}
              onClick={() => setPanel(null)}
              className="group flex w-full items-center gap-3.5 rounded-xl border border-slate-100 bg-white p-3 text-left shadow-xs transition-all hover:border-brand/40"
            >
              <ProductPhoto
                product={product}
                className="size-16 shrink-0 rounded-lg bg-[#f8fafc] p-1.5"
              />
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className="block truncate text-[11px] font-semibold text-brand">
                  {product.brandName}
                  {product.categoryName && product.categoryName !== 'Uncategorized'
                    ? ` · ${product.categoryName}`
                    : ''}
                </span>
                <span className="block truncate text-sm font-bold text-ink group-hover:text-brand">
                  {product.name}
                </span>
                <span className="line-clamp-1 text-xs text-neutral-500">
                  {product.subtitle}
                </span>
              </span>
              <span className="shrink-0 text-sm font-bold text-ink">{money(product.price)}</span>
            </Link>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <>

      {/* Main Sticky Header */}
      <header
        className={`sticky top-0 z-40 border-b border-white/15 bg-brand text-white shadow-[0_2px_12px_rgba(16,27,42,0.14)] transition-transform duration-300 ease-out ${
          mobileHeaderVisible ? 'translate-y-0' : '-translate-y-full md:translate-y-0'
        }`}
      >
        <div
          className={`${SHELL} flex items-center justify-between gap-3 py-3 md:grid md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-x-6 md:py-3.5 lg:gap-x-10`}
        >
          <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              className="hidden size-10 shrink-0 items-center justify-center rounded-md text-white transition-colors hover:bg-white/15 md:inline-flex"
              aria-label="Open navigation menu"
              aria-haspopup="dialog"
              onClick={() => setPanel('menu')}
            >
              <Icon name="menu" size={21} />
            </button>
            <Link
              href="/"
              className="inline-flex min-h-9 w-fit items-center md:min-h-10"
              aria-label="Moto Master home"
            >
              <Logo
                src={settings.logoUrl}
                className="h-12 w-[68px] rounded-lg object-contain sm:h-[54px] sm:w-[84px]"
              />
            </Link>
          </div>

          <div
            ref={searchBoxRef}
            className="relative col-start-2 row-start-1 mx-auto hidden w-full min-w-0 max-w-[540px] md:block"
          >
            <form
              role="search"
              aria-label="Store search"
              onSubmit={(event) => {
                event.preventDefault()
                setSearchFocused(false)
                setPanel('search')
              }}
              className="flex w-full min-w-0 overflow-hidden rounded-lg bg-white text-ink shadow-xs transition-shadow focus-within:ring-2 focus-within:ring-white/60"
            >
              <label htmlFor="header-search" className="sr-only">
                Search Moto Master products
              </label>
              <div className="relative flex min-w-0 flex-1 items-center">
                <input
                  id="header-search"
                  type="search"
                  autoComplete="off"
                  value={query}
                  onFocus={() => setSearchFocused(true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setSearchFocused(false)
                  }}
                  onChange={(event) => {
                    setQuery(event.target.value)
                    setSearchFocused(true)
                  }}
                  className="min-w-0 w-full flex-1 bg-transparent px-3.5 text-xs focus-visible:-outline-offset-4 sm:text-[13px]"
                />
                {!query && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center overflow-hidden px-3.5 text-xs text-neutral-500"
                  >
                    <span className="shrink-0">Search&nbsp;</span>
                    <div className="h-6 min-w-0 flex-1 overflow-hidden">
                      <div
                        className="transition-transform duration-400 ease-out"
                        style={{ transform: `translateY(-${placeholderIndex * 24}px)` }}
                      >
                        {placeholderNames.map((name, idx) => (
                          <div key={`${name}-${idx}`} className="flex h-6 items-center">
                            <span className="truncate">{name}...</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <button
                type="submit"
                aria-label="Search products"
                className="flex min-h-10 min-w-11 shrink-0 items-center justify-center bg-navy text-white transition-colors hover:bg-ink focus-visible:-outline-offset-4 sm:min-h-10 sm:min-w-13"
              >
                <Icon name="search" size={19} />
              </button>
            </form>

            {searchFocused && query.trim().length > 0 && (
              <div
                role="listbox"
                aria-label="Related search suggestions"
                className="no-scrollbar absolute inset-x-0 top-full z-50 mt-1 max-h-[70vh] overflow-y-auto border border-slate-200 bg-white shadow-xl"
              >
                {searchResults.length > 0 ? (
                  <>
                    <div className="border-b border-slate-100 bg-[#f8fafc] px-3.5 py-2 text-[11px] font-bold tracking-wider text-neutral-600 uppercase">
                      {searchResults.length}{' '}
                      {searchResults.length === 1 ? 'related product' : 'related products'}
                    </div>
                    <ul className="divide-y divide-slate-100">
                      {searchResults.slice(0, 6).map((product) => (
                        <li key={product.id}>
                          <Link
                            href={`/products/${product.slug}`}
                            onClick={() => setSearchFocused(false)}
                            className="flex items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50"
                          >
                            <ProductPhoto
                              product={product}
                              className="size-12 shrink-0 border border-slate-100 bg-[#f3f4f6] p-1"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block text-[11px] font-semibold text-brand">
                                {product.brandName} · {product.categoryName}
                              </span>
                              <span className="block truncate text-sm font-bold text-ink">
                                {product.name}
                              </span>
                              <span className="block truncate text-xs text-neutral-600">
                                {product.subtitle}
                              </span>
                            </span>
                            <span className="shrink-0 text-sm font-bold text-ink">
                              {money(product.price)}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {searchResults.length > 6 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchFocused(false)
                          setPanel('search')
                        }}
                        className="block w-full border-t border-slate-200 bg-[#f8fafc] px-4 py-2.5 text-center text-xs font-bold text-brand hover:bg-slate-100"
                      >
                        View all {searchResults.length} matching products
                      </button>
                    )}
                  </>
                ) : (
                  <div className="px-4 py-5 text-center text-sm text-neutral-600">
                    No matching products found for &ldquo;{query.trim()}&rdquo;.
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="col-start-3 row-start-1 flex items-center justify-end gap-1 sm:gap-1.5">
            <button
              type="button"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-md text-white transition-colors hover:bg-white/15 md:hidden"
              aria-label={mobileSearchOpen ? 'Close search' : 'Search products'}
              aria-expanded={mobileSearchOpen}
              onClick={() => {
                setMobileSearchOpen((prev) => {
                  const next = !prev
                  if (next) {
                    window.setTimeout(() => mobileSearchInputRef.current?.focus(), 40)
                  }
                  return next
                })
              }}
            >
              <Icon name={mobileSearchOpen ? 'close' : 'search'} size={20} />
            </button>
            <button
              type="button"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-md text-white transition-colors hover:bg-white/15 md:hidden"
              aria-label="Open navigation menu"
              aria-haspopup="dialog"
              onClick={() => setPanel('menu')}
            >
              <Icon name="menu" size={21} />
            </button>
            {user ? (
              <div ref={profileMenuRef} className="relative hidden md:block">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((open) => !open)}
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  aria-label={`Account menu: ${user.name}`}
                  className="inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-md px-2 text-sm font-semibold text-white transition-colors hover:bg-white/15"
                >
                  <Icon name="user" size={20} />
                  <span className="hidden lg:inline">
                    {user.name.split(' ')[0]}
                  </span>
                </button>
                {profileMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 z-50 mt-1 w-56 border border-slate-200 bg-white py-1 text-left shadow-lg"
                  >
                    <div className="border-b border-slate-100 px-4 py-2.5">
                      <p className="truncate text-xs font-bold text-ink">{user.name}</p>
                      <p className="truncate text-[11px] text-neutral-500">{user.email}</p>
                    </div>
                    <Link
                      href="/account"
                      role="menuitem"
                      onClick={() => setProfileMenuOpen(false)}
                      className="block px-4 py-2.5 text-sm font-medium text-ink hover:bg-slate-50 hover:text-brand"
                    >
                      My Account &amp; Orders
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false)
                        setPanel('track')
                      }}
                      className="block w-full px-4 py-2.5 text-left text-sm font-medium text-ink hover:bg-slate-50 hover:text-brand"
                    >
                      Track Order
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false)
                        setLoginOpen(true)
                      }}
                      className="block w-full px-4 py-2.5 text-left text-sm font-medium text-ink hover:bg-slate-50 hover:text-brand"
                    >
                      Switch Account
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false)
                        setSignOutConfirmOpen(true)
                      }}
                      className="block w-full border-t border-slate-100 px-4 py-2.5 text-left text-sm font-semibold text-red-700 hover:bg-red-50"
                    >
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setLoginOpen(true)}
                className="hidden min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-md px-2 text-sm font-semibold text-white transition-colors hover:bg-white/15 md:inline-flex"
                aria-label="Customer login"
              >
                <Icon name="user" size={20} />
                <span className="hidden lg:inline">Login</span>
              </button>
            )}

            <button
              type="button"
              className="relative hidden size-10 shrink-0 items-center justify-center rounded-md text-white transition-colors hover:bg-white/15 md:inline-flex"
              aria-label={`Wishlist, ${savedIds.length} saved`}
              onClick={() => setPanel('saved')}
            >
              <Icon name="heart" size={20} />
              {savedIds.length > 0 && (
                <span className="absolute top-1.5 right-1.5 grid min-h-4 min-w-4 place-items-center rounded-xs bg-white px-1 text-[10px] font-bold text-brand">
                  {savedIds.length}
                </span>
              )}
            </button>

            <button
              type="button"
              className="relative hidden min-h-10 min-w-10 items-center justify-center gap-2 rounded-md px-2 text-sm font-bold text-white transition-colors hover:bg-white/15 sm:px-2.5 md:inline-flex"
              aria-label={`Shopping bag, ${bagCount} items`}
              onClick={() => setPanel('bag')}
            >
              <span className="relative inline-flex">
                <Icon name="bag" size={20} />
                {bagCount > 0 && (
                  <span className="absolute -top-2 -right-2 text-[11px] leading-none font-bold text-white">
                    {bagCount}
                  </span>
                )}
              </span>
              <span className="hidden lg:inline">Bag</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Search Popup Overlay (mobile only) */}
      {mobileSearchOpen && (
        <div
          className="fixed inset-0 z-[70] flex flex-col bg-black/55 p-4 pt-14 backdrop-blur-[2px] animate-fade-in md:hidden"
          onClick={() => setMobileSearchOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search Moto Master"
            onClick={(e) => e.stopPropagation()}
            className="mx-auto w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <form
              role="search"
              aria-label="Mobile store search"
              onSubmit={(e) => {
                e.preventDefault()
                mobileSearchInputRef.current?.focus()
              }}
              className="flex w-full items-center border-b border-slate-100 bg-white p-2 text-ink"
            >
              <label htmlFor="mobile-header-search" className="sr-only">
                Search Moto Master products
              </label>
              <span className="pl-2 text-neutral-400">
                <Icon name="search" size={18} />
              </span>
              <div className="relative flex min-w-0 flex-1 items-center">
                <input
                  ref={mobileSearchInputRef}
                  id="mobile-header-search"
                  type="text"
                  inputMode="search"
                  autoComplete="off"
                  value={query}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setMobileSearchOpen(false)
                  }}
                  onChange={(event) => setQuery(event.target.value)}
                  className="min-h-10 min-w-0 w-full flex-1 bg-transparent px-2.5 text-sm text-ink focus:outline-none"
                />
                {!query && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center overflow-hidden px-2.5 text-xs text-neutral-500"
                  >
                    <span className="shrink-0">Search&nbsp;</span>
                    <div className="h-6 min-w-0 flex-1 overflow-hidden">
                      <div
                        className="transition-transform duration-400 ease-out"
                        style={{ transform: `translateY(-${placeholderIndex * 24}px)` }}
                      >
                        {placeholderNames.map((name, idx) => (
                          <div key={`m-${name}-${idx}`} className="flex h-6 items-center">
                            <span className="truncate">{name}...</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <button
                type="button"
                aria-label="Close search popup"
                onClick={() => {
                  setQuery('')
                  setMobileSearchOpen(false)
                }}
                className="ml-1 inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#f4f6f9] text-ink hover:bg-slate-200"
              >
                <Icon name="close" size={16} />
              </button>
            </form>

            {query.trim().length > 0 && (
              <div
                role="listbox"
                aria-label="Related search products"
                className="no-scrollbar max-h-[58dvh] overflow-y-auto bg-white text-ink"
              >
                {searchResults.length > 0 ? (
                  <>
                    <div className="border-b border-slate-100 bg-[#f8fafc] px-4 py-2 text-[11px] font-bold tracking-wider text-neutral-600 uppercase">
                      {searchResults.length}{' '}
                      {searchResults.length === 1 ? 'related product' : 'related products'}
                    </div>
                    <ul className="divide-y divide-slate-100">
                      {searchResults.map((product) => (
                        <li key={product.id}>
                          <Link
                            href={`/products/${product.slug}`}
                            onClick={() => setMobileSearchOpen(false)}
                            className="flex items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-slate-50"
                          >
                            <ProductPhoto
                              product={product}
                              className="size-12 shrink-0 rounded-md border border-slate-100 bg-[#f8fafc] p-1"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[11px] font-semibold text-brand">
                                {product.brandName}
                                {product.categoryName && product.categoryName !== 'Uncategorized'
                                  ? ` · ${product.categoryName}`
                                  : ''}
                              </span>
                              <span className="block truncate text-sm font-bold text-ink">
                                {product.name}
                              </span>
                              <span className="line-clamp-1 text-xs text-neutral-500">
                                {product.subtitle}
                              </span>
                            </span>
                            <span className="shrink-0 text-sm font-bold text-ink">
                              {money(product.price)}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <div className="px-4 py-5 text-center text-sm text-neutral-600">
                    No matching products found for &ldquo;{query.trim()}&rdquo;.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Responsive Sub-Navbar */}
      {pathname === '/' && (
      <div
        ref={(el) => {
          navDropdownRef.current = el
        }}
        className="relative z-30 hidden bg-[#f4f6f9] md:block"
      >
        <nav
          aria-label="Shop navigation"
          className={`${SHELL} flex flex-nowrap items-center justify-start gap-x-2 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:justify-center md:gap-x-7 md:overflow-visible lg:gap-x-9`}
        >
          <Link
            href="/shop"
            onClick={() => setOpenNavDropdown(null)}
            className="inline-flex min-h-11 shrink-0 items-center border-b-2 border-transparent px-2.5 text-xs font-semibold tracking-wide text-neutral-700 uppercase transition-colors hover:text-brand md:px-1 md:text-[13px]"
          >
            Shop All
          </Link>

          {/* Category Dropdown */}
          <div
            className="relative shrink-0"
            onMouseEnter={() => setOpenNavDropdown('category')}
            onMouseLeave={() => setOpenNavDropdown((cur) => (cur === 'category' ? null : cur))}
          >
            <button
              type="button"
              aria-expanded={openNavDropdown === 'category'}
              aria-haspopup="menu"
              onClick={() =>
                setOpenNavDropdown((cur) => (cur === 'category' ? null : 'category'))
              }
              className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 px-2.5 text-xs font-semibold tracking-wide uppercase transition-colors hover:text-brand md:px-1 md:text-[13px] ${
                pathname.startsWith('/category/') || openNavDropdown === 'category'
                  ? 'border-brand text-brand'
                  : 'border-transparent text-neutral-700'
              }`}
            >
              <span>Category</span>
              <span
                className={`transition-transform duration-200 ${
                  openNavDropdown === 'category' ? 'rotate-180' : ''
                }`}
              >
                <Icon name="chevron" size={14} />
              </span>
            </button>

            {openNavDropdown === 'category' && (
              <div
                aria-hidden="true"
                className="hidden md:block md:absolute md:inset-x-0 md:top-full md:h-3"
              />
            )}
          </div>

          {/* Brand Dropdown */}
          <div
            className="relative shrink-0"
            onMouseEnter={() => setOpenNavDropdown('brand')}
            onMouseLeave={() => setOpenNavDropdown((cur) => (cur === 'brand' ? null : cur))}
          >
            <button
              type="button"
              aria-expanded={openNavDropdown === 'brand'}
              aria-haspopup="menu"
              onClick={() => setOpenNavDropdown((cur) => (cur === 'brand' ? null : 'brand'))}
              className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 px-2.5 text-xs font-semibold tracking-wide uppercase transition-colors hover:text-brand md:px-1 md:text-[13px] ${
                pathname.startsWith('/brand/') || openNavDropdown === 'brand'
                  ? 'border-brand text-brand'
                  : 'border-transparent text-neutral-700'
              }`}
            >
              <span>Brand</span>
              <span
                className={`transition-transform duration-200 ${
                  openNavDropdown === 'brand' ? 'rotate-180' : ''
                }`}
              >
                <Icon name="chevron" size={14} />
              </span>
            </button>

            {openNavDropdown === 'brand' && (
              <div
                aria-hidden="true"
                className="hidden md:block md:absolute md:inset-x-0 md:top-full md:h-3"
              />
            )}
          </div>

          <Link
            href="/new-arrivals"
            onClick={() => setOpenNavDropdown(null)}
            className="inline-flex min-h-11 shrink-0 items-center border-b-2 border-transparent px-2.5 text-xs font-semibold tracking-wide text-neutral-700 uppercase transition-colors hover:text-brand md:px-1 md:text-[13px]"
          >
            New Arrivals
          </Link>
          <Link
            href="/best-sellers"
            onClick={() => setOpenNavDropdown(null)}
            className="inline-flex min-h-11 shrink-0 items-center border-b-2 border-transparent px-2.5 text-xs font-semibold tracking-wide text-neutral-700 uppercase transition-colors hover:text-brand md:px-1 md:text-[13px]"
          >
            Best Sellers
          </Link>
        </nav>

        {/* Desktop Brand Mega-Menu */}
        {openNavDropdown === 'brand' && (
          <div
            role="menu"
            onMouseEnter={() => setOpenNavDropdown('brand')}
            onMouseLeave={() => setOpenNavDropdown((cur) => (cur === 'brand' ? null : cur))}
            className="animate-dropdown-open absolute inset-x-0 top-full z-50 min-h-[340px] max-h-[80vh] overflow-y-auto bg-white shadow-[0_22px_50px_rgba(16,27,42,0.14)]"
          >
            <div className={`${SHELL} py-10 lg:py-12`}>
              <div className="grid grid-cols-3 gap-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
                {navBrands.map((b) => {
                  const href = `/brand/${b.slug}`
                  const isActive = pathname === href
                  return (
                    <Link
                      key={b.slug}
                      href={href}
                      role="menuitem"
                      onClick={() => setOpenNavDropdown(null)}
                      className={`group flex min-h-[124px] flex-col items-center justify-between rounded-xl p-4 text-center transition-all hover:bg-white hover:shadow-[0_6px_20px_rgba(16,27,42,0.08)] ${
                        isActive
                          ? 'bg-brand/5 ring-1 ring-brand'
                          : 'bg-[#f8fafc]'
                      }`}
                    >
                      {b.logoUrl ? (
                        <img
                          src={b.logoUrl}
                          alt={b.name}
                          className="h-16 w-full object-contain transition-transform duration-200 group-hover:scale-105"
                        />
                      ) : (
                        <span className="grid h-16 w-full place-items-center font-display text-base font-extrabold tracking-wider text-navy uppercase transition-colors group-hover:text-brand">
                          {b.name}
                        </span>
                      )}
                      <span
                        className={`mt-2.5 w-full truncate text-xs font-semibold transition-colors group-hover:text-brand ${
                          isActive ? 'text-brand' : 'text-neutral-700'
                        }`}
                      >
                        {b.name}
                      </span>
                    </Link>
                  )
                })}
                <div className="flex items-center justify-start">
                  <Link
                    href="/shop"
                    role="menuitem"
                    onClick={() => setOpenNavDropdown(null)}
                    className="group inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-xs font-bold tracking-wide text-white shadow-xs transition-all hover:bg-navy"
                  >
                    <span>View all brands</span>
                    <span className="transition-transform duration-200 group-hover:translate-x-0.5">
                      <Icon name="arrow" size={14} />
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Desktop Category Mega-Menu */}
        {openNavDropdown === 'category' && (
          <div
            role="menu"
            onMouseEnter={() => setOpenNavDropdown('category')}
            onMouseLeave={() => setOpenNavDropdown((cur) => (cur === 'category' ? null : cur))}
            className="animate-dropdown-open absolute inset-x-0 top-full z-50 min-h-[340px] max-h-[80vh] overflow-y-auto bg-white shadow-[0_22px_50px_rgba(16,27,42,0.14)]"
          >
            <div className={`${SHELL} py-10 lg:py-12`}>
              {navCategories.filter((c) => c.parentId === null).length === 0 ? (
                <p className="text-sm text-neutral-500">No categories configured yet.</p>
              ) : (
                <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-3 lg:grid-cols-5">
                  {navCategories
                    .filter((c) => c.parentId === null)
                    .map((main) => {
                      const href = `/category/${main.slug}`
                      const isActive = pathname === href
                      const subs = navCategories.filter((s) => s.parentId === main.id)
                      return (
                        <div key={main.id} className="min-w-0">
                          <Link
                            href={href}
                            role="menuitem"
                            onClick={() => setOpenNavDropdown(null)}
                            className={`group flex items-center justify-between gap-2.5 rounded-xl bg-[#f4f6f9] px-3.5 py-3 font-display text-sm font-bold tracking-tight transition-colors hover:bg-brand/10 hover:text-brand ${
                              isActive ? 'bg-brand/10 text-brand' : 'text-ink'
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              {main.imageUrl && (
                                <img
                                  src={main.imageUrl}
                                  alt=""
                                  className="size-8 shrink-0 rounded-md bg-white object-contain p-0.5"
                                />
                              )}
                              <span className="truncate">{main.name}</span>
                            </span>
                            <span className="shrink-0 text-neutral-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-brand">
                              <Icon name="arrow" size={14} />
                            </span>
                          </Link>
                          {subs.length > 0 && (
                            <ul className="mt-3 space-y-1.5">
                              {subs.map((sub) => {
                                const subHref = `/category/${sub.slug}`
                                const subActive = pathname === subHref
                                return (
                                  <li key={sub.id}>
                                    <Link
                                      href={subHref}
                                      role="menuitem"
                                      onClick={() => setOpenNavDropdown(null)}
                                      className={`block rounded-lg px-3 py-2 text-[13px] leading-snug transition-all hover:bg-[#f4f6f9] hover:pl-4 hover:text-brand ${
                                        subActive
                                          ? 'bg-[#f4f6f9] font-semibold text-brand'
                                          : 'font-normal text-neutral-600'
                                      }`}
                                    >
                                      {sub.name}
                                    </Link>
                                  </li>
                                )
                              })}
                            </ul>
                          )}
                        </div>
                      )
                    })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mobile Dropdown Panel (outside horizontal scroll container so it is never clipped) */}
        {openNavDropdown === 'category' && (
          <div
            role="menu"
            className="animate-dropdown-open drawer-scroll-y absolute inset-x-4 top-full z-50 max-h-72 overflow-y-auto border border-slate-200 bg-white py-1.5 shadow-xl md:hidden"
          >
            {navCategories.length === 0 ? (
              <p className="px-4 py-2.5 text-xs text-neutral-500">No categories yet</p>
            ) : (
              navCategories
                .filter((c) => c.parentId === null)
                .map((main) => {
                  const subs = navCategories.filter((s) => s.parentId === main.id)
                  return (
                    <div key={main.id}>
                      <Link
                        href={`/category/${main.slug}`}
                        role="menuitem"
                        onClick={() => setOpenNavDropdown(null)}
                        className={`block px-4 py-2 text-sm font-semibold transition-colors hover:bg-slate-50 hover:text-brand ${
                          pathname === `/category/${main.slug}`
                            ? 'bg-slate-50 text-brand'
                            : 'text-ink'
                        }`}
                      >
                        {main.name}
                      </Link>
                      {subs.map((sub) => (
                        <Link
                          key={sub.id}
                          href={`/category/${sub.slug}`}
                          role="menuitem"
                          onClick={() => setOpenNavDropdown(null)}
                          className={`block py-1.5 pl-7 pr-4 text-xs font-medium transition-colors hover:bg-slate-50 hover:text-brand ${
                            pathname === `/category/${sub.slug}`
                              ? 'bg-slate-50 font-semibold text-brand'
                              : 'text-neutral-600'
                          }`}
                        >
                          ↳ {sub.name}
                        </Link>
                      ))}
                    </div>
                  )
                })
            )}
          </div>
        )}
        {openNavDropdown === 'brand' && (
          <div
            role="menu"
            className="animate-dropdown-open drawer-scroll-y absolute inset-x-4 top-full z-50 max-h-72 overflow-y-auto border border-slate-200 bg-white py-1.5 shadow-xl md:hidden"
          >
            {navBrands.map((b) => (
              <Link
                key={b.slug}
                href={`/brand/${b.slug}`}
                role="menuitem"
                onClick={() => setOpenNavDropdown(null)}
                className={`block px-4 py-2.5 text-sm font-medium transition-colors hover:bg-slate-50 hover:text-brand ${
                  pathname === `/brand/${b.slug}` ? 'bg-slate-50 font-semibold text-brand' : 'text-ink'
                }`}
              >
                {b.name}
              </Link>
            ))}
          </div>
        )}
      </div>
      )}

      <main className="bg-white">{children}</main>

      <footer
        className={`${
          pathname === '/' ? 'block' : 'hidden md:block'
        } border-t border-white/10 bg-black pb-20 text-white md:pb-0`}
      >
        <div
          className={`${SHELL} grid grid-cols-1 gap-x-8 gap-y-10 py-10 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.9fr_0.9fr_1.15fr] lg:py-16`}
        >
          {/* Column 1: Brand, Address & Social Media */}
          <div className="space-y-4">
            <Link
              href="/"
              aria-label="Moto Master home"
              className="inline-flex min-h-11 w-fit items-center"
            >
              <Logo
                src={settings.logoUrl}
                className="h-12 w-[68px] rounded-lg object-contain sm:h-[54px] sm:w-[84px]"
              />
            </Link>

            {settings.tagline && (
              <p className="max-w-[34ch] text-sm leading-relaxed text-neutral-300">
                {settings.tagline}
              </p>
            )}

            {settings.storeAddress?.trim() && (
              <p className="max-w-[36ch] whitespace-pre-line text-sm leading-relaxed text-neutral-400">
                {settings.storeAddress.trim()}
              </p>
            )}

            {(settings.socialLinks?.instagram ||
              settings.socialLinks?.facebook ||
              settings.socialLinks?.youtube ||
              settings.socialLinks?.whatsapp) && (
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {settings.socialLinks.instagram && (
                  <a
                    href={settings.socialLinks.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="inline-flex size-9 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-brand hover:bg-brand"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="2" y="2" width="20" height="20" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                    </svg>
                  </a>
                )}
                {settings.socialLinks.facebook && (
                  <a
                    href={settings.socialLinks.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    className="inline-flex size-9 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-brand hover:bg-brand"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                    </svg>
                  </a>
                )}
                {settings.socialLinks.youtube && (
                  <a
                    href={settings.socialLinks.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="YouTube"
                    className="inline-flex size-9 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-brand hover:bg-brand"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
                      <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="currentColor" stroke="none" />
                    </svg>
                  </a>
                )}
                {settings.socialLinks.whatsapp && (
                  <a
                    href={settings.socialLinks.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp"
                    className="inline-flex size-9 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-brand hover:bg-brand"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                    </svg>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Column 2: Categories */}
          <div>
            <button
              type="button"
              onClick={() =>
                setFooterAccordion((cur) => (cur === 'categories' ? null : 'categories'))
              }
              aria-expanded={footerAccordion === 'categories'}
              className="flex w-full items-center justify-between text-left font-display text-xs font-bold tracking-[.16em] text-neutral-300 uppercase sm:hidden"
            >
              <span>Categories</span>
              <span
                className={`transition-transform duration-200 ${
                  footerAccordion === 'categories' ? 'rotate-180' : ''
                }`}
              >
                <Icon name="chevron" size={16} />
              </span>
            </button>
            <h3 className="hidden font-display text-xs font-bold tracking-[.16em] text-neutral-400 uppercase sm:block">
              Categories
            </h3>
            <div
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out sm:grid-rows-[1fr] sm:opacity-100 ${
                footerAccordion === 'categories'
                  ? 'grid-rows-[1fr] opacity-100'
                  : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <ul className="mt-3 space-y-2.5 text-sm sm:mt-4">
                  <li>
                    <Link
                      href="/shop"
                      className="text-neutral-200 transition-colors hover:text-[#93c5fd]"
                    >
                      Shop All
                    </Link>
                  </li>
                  {navCategories
                    .filter((c) => c.parentId === null)
                    .slice(0, 6)
                    .map((cat) => (
                      <li key={cat.id}>
                        <Link
                          href={`/category/${cat.slug}`}
                          className="text-neutral-200 transition-colors hover:text-[#93c5fd]"
                        >
                          {cat.name}
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Column 3: Customer Care */}
          <div>
            <button
              type="button"
              onClick={() => setFooterAccordion((cur) => (cur === 'care' ? null : 'care'))}
              aria-expanded={footerAccordion === 'care'}
              className="flex w-full items-center justify-between text-left font-display text-xs font-bold tracking-[.16em] text-neutral-300 uppercase sm:hidden"
            >
              <span>Customer Care</span>
              <span
                className={`transition-transform duration-200 ${
                  footerAccordion === 'care' ? 'rotate-180' : ''
                }`}
              >
                <Icon name="chevron" size={16} />
              </span>
            </button>
            <h3 className="hidden font-display text-xs font-bold tracking-[.16em] text-neutral-400 uppercase sm:block">
              Customer Care
            </h3>
            <div
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out sm:grid-rows-[1fr] sm:opacity-100 ${
                footerAccordion === 'care'
                  ? 'grid-rows-[1fr] opacity-100'
                  : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <ul className="mt-3 space-y-2.5 text-sm sm:mt-4">
                  <li>
                    <button
                      type="button"
                      onClick={() => setPanel('track')}
                      className="text-neutral-200 transition-colors hover:text-[#93c5fd]"
                    >
                      Track Order
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setPanel('shipping')}
                      className="text-neutral-200 transition-colors hover:text-[#93c5fd]"
                    >
                      Shipping &amp; Returns
                    </button>
                  </li>
                  <li>
                    <Link
                      href="/about"
                      className="text-neutral-200 transition-colors hover:text-[#93c5fd]"
                    >
                      About Moto Master
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setPanel('privacy')}
                      className="text-neutral-200 transition-colors hover:text-[#93c5fd]"
                    >
                      Privacy Policy
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setPanel('terms')}
                      className="text-neutral-200 transition-colors hover:text-[#93c5fd]"
                    >
                      Terms &amp; Conditions
                    </button>
                  </li>
                  {settings.supportEmail && (
                    <li>
                      <a
                        href={`mailto:${settings.supportEmail}`}
                        className="text-neutral-300 transition-colors hover:text-[#93c5fd]"
                      >
                        {settings.supportEmail}
                      </a>
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>

          {/* Column 4: Newsletter */}
          <div className="space-y-3">
            <h3 className="font-display text-xs font-bold tracking-[.16em] text-neutral-400 uppercase">
              Newsletter
            </h3>
            <p className="text-sm text-neutral-300">
              Get product drops, detailing guides, and exclusive offers.
            </p>
            <form
              onSubmit={handleNewsletterSubmit}
              className="flex min-w-0 overflow-hidden rounded-lg bg-white/10"
            >
              <label htmlFor="footer-newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="footer-newsletter-email"
                type="email"
                required
                value={newsletterEmail}
                onChange={(event) => setNewsletterEmail(event.target.value)}
                placeholder="Enter your email"
                className="min-h-11 min-w-0 flex-1 bg-transparent px-3 text-sm text-white placeholder:text-neutral-400"
              />
              <button
                type="submit"
                disabled={newsletterStatus === 'loading'}
                className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-none bg-brand px-4 text-xs font-bold tracking-wider text-white uppercase transition-colors hover:bg-navy disabled:opacity-50"
              >
                {newsletterStatus === 'loading' ? 'Saving...' : 'Subscribe'}
                <Icon name="arrow" size={14} />
              </button>
            </form>
            {newsletterMessage && (
              <p
                role="status"
                className={`mt-1.5 text-xs font-semibold ${
                  newsletterStatus === 'error' ? 'text-red-400' : 'text-[#93c5fd]'
                }`}
              >
                {newsletterMessage}
              </p>
            )}
          </div>
        </div>

        <div className="border-t border-white/15">
          <div
            className={`${SHELL} flex flex-wrap items-center justify-between gap-3 py-5 text-xs text-neutral-400`}
          >
            <p>&copy; {new Date().getFullYear()} {settings.storeName}. All rights reserved.</p>
            {settings.dispatchHours && (
              <p className="text-neutral-400">{settings.dispatchHours}</p>
            )}
          </div>
        </div>
      </footer>

      <p role="status" className="sr-only">
        {statusMessage}
      </p>

      {panel && (
        <Drawer
          title={detail?.name ?? (typeof panel === 'string' ? panelTitles[panel] : '')}
          side={panel === 'menu' ? 'left' : 'right'}
          autoFocusSelector={panel === 'search' ? '#product-search' : '#drawer-title'}
          lockOuterScroll={panel === 'bag' || Boolean(detail)}
          close={() => setPanel(null)}
        >
          {detail && (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-5 py-4 sm:px-7">
              <div className="min-h-0 flex-1 space-y-3.5 overflow-hidden">
                <div className="relative">
                  <ProductPhoto
                    product={detail}
                    className="aspect-[1.55] w-full bg-[#f8fafc] p-4"
                  />
                  <div className="absolute top-2 right-2">
                    {renderSaveButton(detail)}
                  </div>
                </div>
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-brand sm:text-sm">
                      {detail.brandName} / {detail.categoryName}
                    </p>
                    <span className="text-xs font-medium text-neutral-600">
                      {detail.volumeLabel} · SKU {detail.sku}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-baseline gap-3">
                    <p className="text-2xl font-bold">{money(detail.price)}</p>
                    {detail.compareAtPrice && detail.compareAtPrice > detail.price && (
                      <p className="text-sm text-neutral-500 line-through">
                        {money(detail.compareAtPrice)}
                      </p>
                    )}
                  </div>
                  <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-neutral-700">
                    {detail.description}
                  </p>
                </div>

                {(detail.cutLevel != null || detail.glossLevel != null) && (
                  <div className="grid grid-cols-2 gap-4 rounded-lg bg-white p-3">
                    {detail.cutLevel != null && (
                      <div>
                        <div className="mb-1 flex justify-between text-xs font-semibold uppercase">
                          <span>Cut</span>
                          <span>{detail.cutLevel}/10</span>
                        </div>
                        <div className="h-1.5 bg-neutral-200">
                          <div
                            className="h-full bg-brand"
                            style={{ width: `${Math.min(100, detail.cutLevel * 10)}%` }}
                          />
                        </div>
                      </div>
                    )}
                    {detail.glossLevel != null && (
                      <div>
                        <div className="mb-1 flex justify-between text-xs font-semibold uppercase">
                          <span>Gloss</span>
                          <span>{detail.glossLevel}/10</span>
                        </div>
                        <div className="h-1.5 bg-neutral-200">
                          <div
                            className="h-full bg-ink"
                            style={{ width: `${Math.min(100, detail.glossLevel * 10)}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <Link
                  href={`/products/${detail.slug}`}
                  onClick={() => setPanel(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-brand uppercase hover:underline"
                >
                  View full specifications <Icon name="arrow" size={14} />
                </Link>
              </div>

              <div className="mt-auto shrink-0 pt-4">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={detail.stockQty <= 0}
                    className={`${DARK_BTN} w-full bg-brand px-3 hover:bg-navy`}
                    onClick={() => {
                      updateBag(detail, 1)
                      setPanel('bag')
                    }}
                  >
                    {detail.stockQty > 0 ? 'Add to cart' : 'Out of stock'}
                  </button>
                  <button
                    type="button"
                    disabled={detail.stockQty <= 0}
                    className={`${DARK_BTN} w-full bg-brand px-3 hover:bg-navy`}
                    onClick={() => {
                      updateBag(detail, 1)
                      setPanel(null)
                      router.push('/checkout')
                    }}
                  >
                    Buy now <Icon name="arrow" size={16} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {panel === 'bag' && (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-5 py-5 sm:px-7">
              {bagCount > 0 ? (
                <>
                  {shippingCalc.hasNonWeightBasedItems &&
                  !shippingCalc.hasWeightBasedItems &&
                  shippingCalc.nonWeightShippingEnabled ? (
                    <div className="mb-4 shrink-0 rounded-lg bg-white p-4">
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-neutral-700">
                        <span>
                          {shippingCalc.nonWeightShippingFree
                            ? 'Non-weight items qualify for FREE shipping.'
                            : `Add ${money(freeShippingRemaining)} more for FREE non-weight shipping.`}
                        </span>
                        <span className="shrink-0 font-bold text-brand">{freeShippingProgress}%</span>
                      </div>
                      <div className="mt-2.5 h-1.5 w-full overflow-hidden bg-slate-200">
                        <div
                          className="h-full bg-brand transition-all duration-300"
                          style={{ width: `${freeShippingProgress}%` }}
                        />
                      </div>
                    </div>
                  ) : shippingCalc.hasWeightBasedItems ? (
                    <div className="mb-4 shrink-0 rounded-lg bg-white p-3.5 text-xs font-medium text-neutral-600">
                      Weight-based shipping calculated for{' '}
                      <strong className="text-ink">
                        {formatWeightFromGrams(shippingCalc.totalWeightGrams)}
                      </strong>
                      .
                    </div>
                  ) : null}

                  <ul className="min-h-0 flex-1 space-y-2.5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {bagLines.map((line) => (
                      <li key={line.key} className="flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-[#f4f6f9] p-3.5">
                        <Link
                          href={`/products/${line.product.slug}`}
                          onClick={() => setPanel(null)}
                          className="shrink-0 rounded-lg border border-slate-200/60 bg-white p-1.5"
                        >
                          <ProductPhoto
                            product={line.product}
                            className="size-[64px] sm:size-[76px]"
                          />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Link
                                href={`/products/${line.product.slug}`}
                                onClick={() => setPanel(null)}
                                className="block truncate font-semibold text-ink hover:text-brand"
                              >
                                {line.product.name}
                              </Link>
                              <p className="mt-0.5 text-xs font-medium text-neutral-600">
                                {line.product.brandName} · {line.sizeLabel}
                              </p>
                            </div>
                            <button
                              type="button"
                              aria-label={`Remove ${line.product.name} from bag`}
                              onClick={() => updateBag(line.product, -line.quantity, line.variant)}
                              className="inline-flex size-7 shrink-0 items-center justify-center text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-red-600"
                            >
                              <Icon name="close" size={14} />
                            </button>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-3">
                            <div className="inline-flex items-center rounded-md border border-slate-200/80 bg-white">
                              <button
                                type="button"
                                className="inline-flex size-8 items-center justify-center text-ink transition-colors hover:bg-neutral-100"
                                aria-label={`Remove one ${line.product.name}`}
                                onClick={() => updateBag(line.product, -1, line.variant)}
                              >
                                <Icon name="minus" size={14} />
                              </button>
                              <span className="min-w-8 text-center text-xs font-bold">
                                {line.quantity}
                              </span>
                              <button
                                type="button"
                                className="inline-flex size-8 items-center justify-center text-ink transition-colors hover:bg-neutral-100"
                                aria-label={`Add one ${line.product.name}`}
                                onClick={() => updateBag(line.product, 1, line.variant)}
                              >
                                <Icon name="plus" size={14} />
                              </button>
                            </div>
                            <span className="text-sm font-bold text-ink">
                              {money(line.unitPrice * line.quantity)}
                            </span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 shrink-0 space-y-2.5 rounded-lg bg-white p-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-neutral-600">Subtotal</span>
                      <span className="font-bold text-ink">{money(shippingCalc.subtotal)}</span>
                    </div>
                    {shippingCalc.hasWeightBasedItems && (
                      <div className="flex justify-between">
                        <span className="text-neutral-600">
                          Weight Shipping ({formatWeightFromGrams(shippingCalc.totalWeightGrams)})
                        </span>
                        <span className="font-semibold text-ink">
                          {shippingCalc.weightShippingFee === 0
                            ? 'FREE'
                            : money(shippingCalc.weightShippingFee)}
                        </span>
                      </div>
                    )}
                    {shippingCalc.hasNonWeightBasedItems && !shippingCalc.hasWeightBasedItems && (
                      <div className="flex justify-between">
                        <span className="text-neutral-600">Standard Shipping</span>
                        <span className="font-semibold text-ink">
                          {shippingCalc.nonWeightShippingFree
                            ? 'FREE'
                            : money(shippingCalc.nonWeightShippingFee)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between pt-1.5 text-base">
                      <span className="font-bold text-ink">Total</span>
                      <span className="font-bold text-brand">
                        {money(shippingCalc.totalAmount)}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 space-y-2.5 pt-4">
                    <Link
                      href="/checkout"
                      onClick={() => setPanel(null)}
                      className={`${DARK_BTN} w-full bg-brand hover:bg-navy`}
                    >
                      Proceed to checkout <Icon name="arrow" size={17} />
                    </Link>
                    <p className="text-center text-xs text-neutral-600">
                      Guest checkout &amp; account checkout supported.
                    </p>
                  </div>
                </>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
                  <div className="mb-4 grid size-16 place-items-center bg-[#f4f6f9] text-brand">
                    <Icon name="bag" size={28} />
                  </div>
                  <p className="font-display text-lg font-bold text-ink">Your bag is empty</p>
                  <p className="mt-1.5 max-w-[26ch] text-sm text-neutral-600">
                    Add detailing compounds, pads, or accessories to get started.
                  </p>
                  <Link
                    href="/shop"
                    onClick={() => setPanel(null)}
                    className={`${DARK_BTN} mt-6`}
                  >
                    Explore the catalog <Icon name="arrow" size={17} />
                  </Link>
                </div>
              )}
            </div>
          )}

          {panel === 'search' && (
            <div className="px-5 py-5 sm:px-7">
              <label htmlFor="product-search" className="mb-2 block text-xs font-bold tracking-wider text-neutral-500 uppercase">
                Find a product
              </label>
              <div className="mb-3 flex items-center overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
                <span className="pl-3.5 text-neutral-400">
                  <Icon name="search" size={18} />
                </span>
                <input
                  id="product-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Try Rupes, Menzerna, or polish..."
                  className="min-h-11 w-full flex-1 bg-transparent px-3 text-sm text-ink focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setQuery('')}
                    className="pr-3 text-neutral-400 hover:text-ink"
                  >
                    <Icon name="close" size={16} />
                  </button>
                )}
              </div>
              <p role="status" className="text-xs font-semibold text-neutral-500">
                {searchResults.length} {searchResults.length === 1 ? 'related product' : 'related products'}
              </p>
              {renderResultList(searchResults, 'No products match your search.')}
            </div>
          )}

          {panel === 'saved' && (
            <div className="flex flex-1 flex-col px-5 py-6 sm:px-7">
              {savedProducts.length > 0 ? (
                renderResultList(savedProducts, '')
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
                  <div className="mb-4 grid size-16 place-items-center bg-[#f4f6f9] text-brand">
                    <Icon name="heart" size={28} />
                  </div>
                  <p className="font-display text-lg font-bold text-ink">Your wishlist is empty</p>
                  <p className="mt-1.5 max-w-[26ch] text-sm text-neutral-600">
                    Nothing saved yet. Tap the heart on a product to save it to your wishlist.
                  </p>
                  <Link
                    href="/shop"
                    onClick={() => setPanel(null)}
                    className={`${DARK_BTN} mt-6`}
                  >
                    Explore the catalog <Icon name="arrow" size={17} />
                  </Link>
                </div>
              )}
            </div>
          )}

          {panel === 'menu' && (
            <nav
              aria-label="Store navigation"
              className="flex flex-1 flex-col items-center justify-start px-5 py-6 text-center sm:px-7"
            >
              <div className="w-full space-y-2">
                  <Link
                    href="/shop"
                    onClick={() => setPanel(null)}
                    className={MENU_LINK}
                  >
                    Shop All
                  </Link>
                  <Link
                    href="/new-arrivals"
                    onClick={() => setPanel(null)}
                    className={MENU_LINK}
                  >
                    New Arrivals
                  </Link>
                  <Link
                    href="/best-sellers"
                    onClick={() => setPanel(null)}
                    className={MENU_LINK}
                  >
                    Best Sellers
                  </Link>
                  <button
                    type="button"
                    className={MENU_LINK}
                    onClick={() => handleJump('offers')}
                  >
                    Offers
                  </button>
                  <button
                    type="button"
                    onClick={() => setPanel('track')}
                    className={MENU_LINK}
                  >
                    Track Order
                  </button>
                  {user ? (
                    <Link
                      href="/account"
                      onClick={() => setPanel(null)}
                      className={MENU_LINK}
                    >
                      My Account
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
                      Customer Login / Register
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
                      Sign Out
                    </button>
                  )}
                  <Link
                    href="/about"
                    className={MENU_LINK}
                    onClick={() => setPanel(null)}
                  >
                    About Moto Master
                  </Link>
              </div>
            </nav>
          )}

          {panel === 'track' && <TrackOrderDrawer />}

          {panel === 'about' && (
            <div className="space-y-4 px-5 py-6 leading-relaxed text-neutral-700 sm:px-7">
              <p className="font-display text-xl font-bold text-ink">{settings.heroTitle}</p>
              <p>{settings.aboutText}</p>
              <Link
                href="/shop"
                onClick={() => setPanel(null)}
                className={DARK_BTN}
              >
                Explore the catalog <Icon name="arrow" size={17} />
              </Link>
            </div>
          )}

          {panel === 'shipping' && (
            <div className="space-y-4 px-5 py-6 leading-relaxed text-neutral-700 sm:px-7">
              <Icon name="box" size={28} />
              <p>
                Enjoy complimentary shipping on orders of{' '}
                <strong>{money(settings.freeShippingThreshold)}</strong> or more. Standard shipping
                is {money(settings.shippingFee)} below the threshold.
              </p>
              <p>
                Orders are dispatched within 24–48 business hours with tracking updates sent via
                email. Both registered customers and guest shoppers can track orders anytime.
              </p>
              <button
                type="button"
                onClick={() => setPanel('track')}
                className={DARK_BTN}
              >
                Track an order <Icon name="arrow" size={17} />
              </button>
            </div>
          )}

          {panel === 'privacy' && (
            <div className="space-y-4 px-5 py-6 text-sm leading-relaxed text-neutral-700 sm:px-7">
              <p className="font-display text-lg font-bold text-ink">
                How {settings.storeName} Handles Your Data
              </p>
              <p>
                We collect only the contact, shipping, and order details required to process your
                purchase, verify payments, and send dispatch notifications via email.
              </p>
              <p>
                <strong>Guest Checkout:</strong> You can complete orders without creating an
                account. Guest contact information is used solely for order fulfillment and order
                tracking.
              </p>
              <p>
                <strong>Payments &amp; Security:</strong> All card, UPI, and netbanking payments
                are processed directly by our payment gateway over encrypted connections. We never store raw
                card or UPI credentials on our servers.
              </p>
              <p>
                <strong>Newsletter &amp; Contact:</strong> Email addresses subscribed to our
                mailing list are never sold or shared with third-party advertisers. For data
                requests, contact{' '}
                {settings.supportEmail ? (
                  <a href={`mailto:${settings.supportEmail}`} className="font-semibold text-brand underline">
                    {settings.supportEmail}
                  </a>
                ) : (
                  'our support team'
                )}
                .
              </p>
            </div>
          )}

          {panel === 'terms' && (
            <div className="space-y-4 px-5 py-6 text-sm leading-relaxed text-neutral-700 sm:px-7">
              <p className="font-display text-lg font-bold text-ink">Terms &amp; Conditions</p>
              <p>
                All products listed on {settings.storeName} are subject to stock availability.
                Prices are displayed in {settings.currencyCode} ({settings.currencySymbol}) and
                shipping charges are calculated automatically at checkout.
              </p>
              <p>
                <strong>Orders &amp; Cancellations:</strong> Orders are confirmed once payment
                verification succeeds. If you need to modify or cancel an unshipped order,
                contact support immediately with your order number.
              </p>
              <p>
                <strong>Returns &amp; Damaged Goods:</strong> Sealed, unopened bottles may be
                returned within 7 days of delivery. Report transit damage within 48 hours of
                receiving your parcel with photos.
              </p>
            </div>
          )}
        </Drawer>
      )}

      {/* Mobile Bottom Navigation Bar (full-width white bar, mobile only) */}
      {pathname !== '/checkout' && (
        <nav
          aria-label="Mobile bottom navigation"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(16,27,42,0.06)] md:hidden"
        >
          <div className="grid h-14 grid-cols-5 items-center gap-1 py-1">
            {/* 1: Home */}
            <Link
              href="/"
              className={`flex h-full flex-col items-center justify-center gap-1 rounded-xl text-[10px] leading-none font-semibold transition-colors ${
                pathname === '/' && panel !== 'bag' && !mobileCategoriesOpen && !loginOpen
                  ? 'bg-brand/10 font-bold text-brand'
                  : 'text-neutral-600 hover:bg-slate-50 hover:text-ink'
              }`}
            >
              <Icon name="home" size={18} />
              <span>Home</span>
            </Link>

            {/* 2: Category */}
            <button
              type="button"
              onClick={() => setMobileCategoriesOpen(true)}
              className={`flex h-full flex-col items-center justify-center gap-1 rounded-xl text-[10px] leading-none font-semibold transition-colors ${
                (pathname.startsWith('/category/') || mobileCategoriesOpen) && panel !== 'bag'
                  ? 'bg-brand/10 font-bold text-brand'
                  : 'text-neutral-600 hover:bg-slate-50 hover:text-ink'
              }`}
            >
              <Icon name="filter" size={18} />
              <span>Category</span>
            </button>

            {/* 3: Cart (Center) */}
            <button
              type="button"
              onClick={() => setPanel('bag')}
              aria-label={`Shopping bag, ${bagCount} items`}
              className={`relative flex h-full flex-col items-center justify-center gap-1 rounded-xl text-[10px] leading-none font-semibold transition-colors ${
                panel === 'bag'
                  ? 'bg-brand/10 font-bold text-brand'
                  : 'text-neutral-600 hover:bg-slate-50 hover:text-ink'
              }`}
            >
              <span className="relative inline-flex">
                <Icon name="bag" size={18} />
                {bagCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 grid min-h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[9px] font-bold text-white ring-1 ring-white">
                    {bagCount}
                  </span>
                )}
              </span>
              <span>Cart</span>
            </button>

            {/* 4: Shop */}
            <Link
              href="/shop"
              className={`flex h-full flex-col items-center justify-center gap-1 rounded-xl text-[10px] leading-none font-semibold transition-colors ${
                pathname === '/shop' && panel !== 'bag' && !mobileCategoriesOpen && !loginOpen
                  ? 'bg-brand/10 font-bold text-brand'
                  : 'text-neutral-600 hover:bg-slate-50 hover:text-ink'
              }`}
            >
              <Icon name="box" size={18} />
              <span>Shop</span>
            </Link>

            {/* 5: Account */}
            {user ? (
              <Link
                href="/account"
                className={`flex h-full flex-col items-center justify-center gap-1 rounded-xl text-[10px] leading-none font-semibold transition-colors ${
                  pathname === '/account' && panel !== 'bag' && !mobileCategoriesOpen
                    ? 'bg-brand/10 font-bold text-brand'
                    : 'text-neutral-600 hover:bg-slate-50 hover:text-ink'
                }`}
              >
                <Icon name="user" size={18} />
                <span className="max-w-[52px] truncate">{user.name.split(' ')[0]}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setLoginOpen(true)}
                className={`flex h-full flex-col items-center justify-center gap-1 rounded-xl text-[10px] leading-none font-semibold transition-colors ${
                  loginOpen && panel !== 'bag' && !mobileCategoriesOpen
                    ? 'bg-brand/10 font-bold text-brand'
                    : 'text-neutral-600 hover:bg-slate-50 hover:text-ink'
                }`}
              >
                <Icon name="user" size={18} />
                <span>Account</span>
              </button>
            )}
          </div>
        </nav>
      )}

      {/* Mobile Bottom-to-Top Categories Sheet */}
      {mobileCategoriesOpen && (
        <div
          className={`fixed inset-0 z-[60] md:hidden ${
            mobileCatClosing ? 'animate-fade-out' : 'animate-fade-in'
          }`}
        >
          <div
            className="absolute inset-0 bg-black/50"
            onClick={closeMobileCategories}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-label="Browse Categories"
            className={`fixed inset-x-0 bottom-0 flex max-h-[80%] flex-col overflow-hidden rounded-t-2xl border-t border-slate-200 bg-white shadow-2xl ${
              mobileCatClosing ? 'animate-sheet-down' : 'animate-sheet-up'
            }`}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <span className="font-display text-base font-bold uppercase text-ink">
                Shop by Category
              </span>
              <button
                type="button"
                onClick={closeMobileCategories}
                aria-label="Close categories"
                className="inline-flex size-9 items-center justify-center text-ink hover:bg-neutral-100"
              >
                <Icon name="close" />
              </button>
            </div>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {navCategories.filter((c) => c.parentId === null).length === 0 ? (
                <p className="text-sm text-neutral-500">No categories configured yet.</p>
              ) : (
                navCategories
                  .filter((c) => c.parentId === null)
                  .map((main) => {
                    const subs = navCategories.filter((s) => s.parentId === main.id)
                    return (
                      <div key={main.id} className="space-y-2">
                        <Link
                          href={`/category/${main.slug}`}
                          onClick={closeMobileCategories}
                          className="flex items-center justify-between rounded-xl bg-[#f4f6f9] px-3.5 py-2.5 font-display text-sm font-bold text-ink hover:text-brand"
                        >
                          <span className="flex items-center gap-2.5">
                            {main.imageUrl && (
                              <img
                                src={main.imageUrl}
                                alt=""
                                className="size-7 rounded-md bg-white object-contain p-0.5"
                              />
                            )}
                            <span>{main.name}</span>
                          </span>
                          <Icon name="arrow" size={14} />
                        </Link>
                        {subs.length > 0 && (
                          <div className="grid grid-cols-2 gap-1.5 pl-2">
                            {subs.map((sub) => (
                              <Link
                                key={sub.id}
                                href={`/category/${sub.slug}`}
                                onClick={closeMobileCategories}
                                className="rounded-lg bg-[#f8fafc] px-3 py-2 text-xs font-medium text-neutral-700 hover:text-brand"
                              >
                                {sub.name}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })
              )}
            </div>
          </div>
        </div>
      )}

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

