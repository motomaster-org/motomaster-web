'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Category, Product } from '@/types/store'
import { searchProducts } from '@/lib/search'
import { formatWeightFromGrams } from '@/lib/shipping'
import { Drawer } from './Drawer'
import { Icon } from './Icons'
import { LoginModal } from './LoginModal'
import { Logo, ProductPhoto } from './ProductVisuals'
import { calculateBagShipping, resolveBagLines, useStore } from './StoreContext'
import { TrackOrderDrawer } from './TrackOrderDrawer'

export const SHELL =
  'mx-auto w-[calc(100%-32px)] max-w-[1512px] sm:w-[calc(100%-64px)] lg:w-[calc(100%-112px)]'
export const ICON_BTN =
  'inline-flex size-11 shrink-0 items-center justify-center transition-colors hover:bg-neutral-100'
export const DARK_BTN =
  'inline-flex min-h-12 items-center justify-center gap-3 rounded-lg bg-ink px-5 text-sm font-semibold text-white transition-all duration-200 hover:bg-brand active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50'
export const LIGHT_BTN =
  'inline-flex min-h-12 w-fit items-center gap-5 rounded-lg bg-white px-5 text-sm font-semibold text-ink transition-all duration-200 hover:bg-neutral-200 active:translate-y-px'

const MENU_LINK =
  'flex min-h-12 w-full items-center justify-center py-2.5 text-center font-display text-xl font-extrabold tracking-tight hover:text-brand sm:min-h-14 sm:py-3 sm:text-[26px]'

export function matchesFilterCategory(product: Product, category: string): boolean {
  if (category === 'All products') return true
  if (category === 'Duos') return product.packCount === 2
  if (category === 'Trios') return product.packCount === 3
  return product.categoryName === category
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
  const [placeholderIndex, setPlaceholderIndex] = useState(0)
  const [searchFocused, setSearchFocused] = useState(false)
  const searchBoxRef = useRef<HTMLDivElement>(null)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const profileMenuRef = useRef<HTMLDivElement>(null)
  const [openNavDropdown, setOpenNavDropdown] = useState<'category' | 'brand' | null>(null)
  const navDropdownRef = useRef<HTMLDivElement | null>(null)
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [newsletterMessage, setNewsletterMessage] = useState('')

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
    const map = new Map<string, { id: number; name: string; slug: string }>()
    for (const p of products) {
      if (!p.brandSlug || map.has(p.brandSlug)) continue
      map.set(p.brandSlug, { id: p.brandId, name: p.brandName, slug: p.brandSlug })
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
  }, [products])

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
    shippingCalc.hasNonWeightBasedItems && shippingCalc.nonWeightShippingEnabled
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
              className="flex w-full items-center gap-4 rounded-lg bg-white p-3 text-left transition-colors hover:text-brand"
            >
              <ProductPhoto
                product={product}
                className="size-[68px] shrink-0 rounded-md bg-[#f8fafc] p-2"
              />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{product.name}</span>
                <span className="line-clamp-2 block text-sm text-neutral-600">
                  {product.brandName} · {product.subtitle}
                </span>
              </span>
              <span className="text-sm font-bold">{money(product.price)}</span>
            </Link>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <>
      {/* Top Announcement Bar */}
      <div className="flex min-h-9 items-center justify-center overflow-hidden bg-navy px-4 text-white">
        <Link
          href="/#offers"
          className="inline-flex min-h-9 items-center justify-center text-center text-xs font-medium tracking-wide whitespace-nowrap hover:text-[#c6dfff] motion-safe:animate-announcement-slide"
        >
          Free shipping on orders above ₹1,000
        </Link>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white shadow-[0_1px_8px_rgba(16,27,42,0.05)]">
        <div
          className={`${SHELL} grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-2 py-2.5 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-x-6 md:py-3 lg:gap-x-10`}
        >
          <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              className="inline-flex size-10 shrink-0 items-center justify-center transition-colors hover:bg-neutral-100 md:hidden"
              aria-label="Open navigation menu"
              aria-haspopup="dialog"
              onClick={() => setPanel('menu')}
            >
              <Icon name="menu" size={22} />
            </button>
            <button
              type="button"
              className="hidden size-11 shrink-0 items-center justify-center transition-colors hover:bg-neutral-100 md:inline-flex"
              aria-label="Open navigation menu"
              aria-haspopup="dialog"
              onClick={() => setPanel('menu')}
            >
              <Icon name="menu" size={22} />
            </button>
            <Link
              href="/"
              className="inline-flex min-h-10 w-fit items-center bg-white"
              aria-label="Moto Master home"
            >
              <Logo src={settings.logoUrl} />
            </Link>
          </div>

          <div
            ref={searchBoxRef}
            className="relative col-span-2 col-start-1 row-start-2 mx-auto w-full min-w-0 max-w-[680px] md:col-span-1 md:col-start-2 md:row-start-1"
          >
            <form
              role="search"
              aria-label="Store search"
              onSubmit={(event) => {
                event.preventDefault()
                setSearchFocused(false)
                setPanel('search')
              }}
              className="flex w-full min-w-0 overflow-hidden rounded-lg border border-slate-300 bg-[#f8fafc] text-ink transition-colors focus-within:border-brand focus-within:bg-white"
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
                className="flex min-h-10 min-w-11 shrink-0 items-center justify-center bg-brand text-white transition-colors hover:bg-navy focus-visible:-outline-offset-4 sm:min-h-11 sm:min-w-14"
              >
                <Icon name="search" size={19} />
              </button>
            </form>

            {searchFocused && query.trim().length > 0 && (
              <div
                role="listbox"
                aria-label="Related search suggestions"
                className="absolute inset-x-0 top-full z-50 mt-1 max-h-[70vh] overflow-y-auto border border-slate-200 bg-white shadow-xl"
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

          <div className="col-start-2 row-start-1 flex items-center justify-end gap-0.5 sm:gap-1.5 md:col-start-3">
            {user ? (
              <div ref={profileMenuRef} className="relative hidden md:block">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((open) => !open)}
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  aria-label={`Account menu: ${user.name}`}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 px-2 text-sm font-semibold text-ink transition-colors hover:bg-neutral-100"
                >
                  <Icon name="user" size={20} />
                  <span className="hidden lg:inline">
                    {user.role === 'admin' ? 'Account' : user.name.split(' ')[0]}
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
                    {user.role === 'admin' && (
                      <Link
                        href="/admin"
                        role="menuitem"
                        onClick={() => setProfileMenuOpen(false)}
                        className="block border-t border-slate-100 px-4 py-2.5 text-sm font-semibold text-brand hover:bg-slate-50"
                      >
                        Admin Console
                      </Link>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleSignOut()}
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
                className="hidden min-h-11 min-w-11 items-center justify-center gap-1.5 px-2 text-sm font-semibold text-ink transition-colors hover:bg-neutral-100 md:inline-flex"
                aria-label="Customer login"
              >
                <Icon name="user" size={20} />
                <span className="hidden lg:inline">Login</span>
              </button>
            )}

            <button
              type="button"
              className="relative inline-flex size-11 shrink-0 items-center justify-center text-ink transition-colors hover:bg-neutral-100"
              aria-label={`Wishlist, ${savedIds.length} saved`}
              onClick={() => setPanel('saved')}
            >
              <Icon name="heart" size={20} />
              {savedIds.length > 0 && (
                <span className="absolute top-1.5 right-1.5 grid min-h-4 min-w-4 place-items-center bg-brand px-1 text-[10px] font-bold text-white">
                  {savedIds.length}
                </span>
              )}
            </button>

            <button
              type="button"
              className="relative inline-flex min-h-11 min-w-11 items-center justify-center gap-2 px-2 text-sm font-bold text-ink transition-colors hover:bg-neutral-100 sm:px-2.5"
              aria-label={`Shopping bag, ${bagCount} items`}
              onClick={() => setPanel('bag')}
            >
              <span className="relative inline-flex">
                <Icon name="bag" size={20} />
                {bagCount > 0 && (
                  <span className="absolute -top-2 -right-2 text-[11px] leading-none font-bold text-ink">
                    {bagCount}
                  </span>
                )}
              </span>
              <span className="hidden lg:inline">Bag</span>
            </button>
          </div>
        </div>
      </header>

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
                role="menu"
                className="animate-dropdown-open hidden md:block md:absolute md:left-0 md:top-full md:z-50 md:w-60 border border-slate-200 bg-white py-1.5 shadow-xl"
              >
                {navCategories.map((cat) => {
                  const href = `/category/${cat.slug}`
                  const isActive = pathname === href
                  return (
                    <Link
                      key={cat.id}
                      href={href}
                      role="menuitem"
                      onClick={() => setOpenNavDropdown(null)}
                      className={`block px-4 py-2.5 text-sm font-medium transition-colors hover:bg-slate-50 hover:text-brand ${
                        isActive ? 'bg-slate-50 font-semibold text-brand' : 'text-ink'
                      }`}
                    >
                      {cat.name}
                    </Link>
                  )
                })}
              </div>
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
                role="menu"
                className="animate-dropdown-open drawer-scroll-y hidden md:block md:absolute md:left-0 md:top-full md:z-50 md:max-h-72 md:w-56 overflow-y-auto border border-slate-200 bg-white py-1.5 shadow-xl"
              >
                {navBrands.map((b) => {
                  const href = `/brand/${b.slug}`
                  const isActive = pathname === href
                  return (
                    <Link
                      key={b.slug}
                      href={href}
                      role="menuitem"
                      onClick={() => setOpenNavDropdown(null)}
                      className={`block px-4 py-2.5 text-sm font-medium transition-colors hover:bg-slate-50 hover:text-brand ${
                        isActive ? 'bg-slate-50 font-semibold text-brand' : 'text-ink'
                      }`}
                    >
                      {b.name}
                    </Link>
                  )
                })}
              </div>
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
          {user?.role === 'admin' && (
            <Link
              href="/admin"
              onClick={() => setOpenNavDropdown(null)}
              className="inline-flex min-h-11 shrink-0 items-center border-b-2 border-transparent px-2.5 text-xs font-bold tracking-wide text-brand uppercase hover:underline md:px-1 md:text-[13px]"
            >
              Admin
            </Link>
          )}
        </nav>

        {/* Mobile Dropdown Panel (outside horizontal scroll container so it is never clipped) */}
        {openNavDropdown === 'category' && (
          <div
            role="menu"
            className="animate-dropdown-open absolute inset-x-4 top-full z-50 border border-slate-200 bg-white py-1.5 shadow-xl md:hidden"
          >
            {navCategories.map((cat) => (
              <Link
                key={cat.id}
                href={`/category/${cat.slug}`}
                role="menuitem"
                onClick={() => setOpenNavDropdown(null)}
                className={`block px-4 py-2.5 text-sm font-medium transition-colors hover:bg-slate-50 hover:text-brand ${
                  pathname === `/category/${cat.slug}` ? 'bg-slate-50 font-semibold text-brand' : 'text-ink'
                }`}
              >
                {cat.name}
              </Link>
            ))}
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
        className={` bg-[#f8f8f8] ${
          bagCount > 0 ? 'pb-18 md:pb-0' : ''
        }`}
      >
        <div
          className={`${SHELL} grid items-center gap-x-6 gap-y-5 py-7 md:grid-cols-[auto_1fr_minmax(0,380px)] lg:py-9`}
        >
          <Link
            href="/"
            aria-label="Moto Master home"
            className="inline-flex min-h-11 w-fit items-center mix-blend-multiply"
          >
            <Logo src={settings.logoUrl} />
          </Link>

          <div className="flex flex-col items-start gap-2 md:items-center">
            <p className="text-sm text-neutral-700">{settings.tagline}</p>
            <nav aria-label="Footer links" className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <button
                type="button"
                className="min-h-9 text-sm font-semibold text-ink hover:text-brand hover:underline"
                onClick={() => setPanel('about')}
              >
                About Moto Master
              </button>
              <button
                type="button"
                className="min-h-9 text-sm font-semibold text-ink hover:text-brand hover:underline"
                onClick={() => setPanel('shipping')}
              >
                Shipping &amp; returns
              </button>
              <button
                type="button"
                className="inline-flex min-h-9 items-center text-sm font-semibold text-ink hover:text-brand hover:underline"
                onClick={() => setPanel('track')}
              >
                Track Order
              </button>
            </nav>
          </div>

          <div className="w-full">
            <form
              onSubmit={handleNewsletterSubmit}
              className="flex min-w-0 overflow-hidden rounded-lg border border-neutral-300 bg-white focus-within:border-brand"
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
                className="min-h-11 min-w-0 flex-1 bg-transparent px-3 text-sm text-ink placeholder:text-neutral-500"
              />
              <button
                type="submit"
                disabled={newsletterStatus === 'loading'}
                className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-none bg-ink px-4 text-xs font-bold tracking-wider text-white uppercase transition-colors hover:bg-brand disabled:opacity-50"
              >
                {newsletterStatus === 'loading' ? 'Saving...' : 'Subscribe'}
                <Icon name="arrow" size={14} />
              </button>
            </form>
            {newsletterMessage && (
              <p
                role="status"
                className={`mt-1.5 text-xs font-semibold ${
                  newsletterStatus === 'error' ? 'text-red-700' : 'text-brand'
                }`}
              >
                {newsletterMessage}
              </p>
            )}
          </div>
        </div>

        <div className="border-t border-neutral-200">
          <div
            className={`${SHELL} flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs text-neutral-600`}
          >
            <p>&copy; {new Date().getFullYear()} {settings.storeName}</p>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setPanel('privacy')}
                className="font-semibold hover:text-brand hover:underline"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setPanel('terms')}
                className="font-semibold hover:text-brand hover:underline"
              >
                Terms &amp; Conditions
              </button>
            </div>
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
                    className={`${DARK_BTN} w-full px-3`}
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
                  {shippingCalc.hasNonWeightBasedItems && shippingCalc.nonWeightShippingEnabled ? (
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
                      <li key={line.key} className="flex items-start gap-3.5 rounded-lg bg-white p-3.5">
                        <Link
                          href={`/products/${line.product.slug}`}
                          onClick={() => setPanel(null)}
                          className="shrink-0 rounded-md bg-[#f8fafc] p-1.5"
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
                            <div className="inline-flex items-center rounded-md bg-[#f8fafc]">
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
                    {shippingCalc.hasNonWeightBasedItems && (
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
                      Guest checkout &amp; account checkout supported via Razorpay.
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
            <div className="px-5 py-6 sm:px-7">
              <label htmlFor="product-search" className="mb-2 block text-sm font-semibold">
                Find a product
              </label>
              <input
                id="product-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Try Rupes, Menzerna, or finishing polish"
                className="mb-3 min-h-12 w-full rounded-lg bg-white px-3"
              />
              <p role="status" className="text-sm text-neutral-700">
                {searchResults.length} {searchResults.length === 1 ? 'result' : 'results'}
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
            <nav aria-label="Store navigation" className="px-5 pb-3 pt-0 text-center sm:px-7">
              <div className="space-y-2">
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
                      onClick={() => void handleSignOut()}
                      className={`${MENU_LINK} text-red-700`}
                    >
                      Sign Out
                    </button>
                  )}
                  <button
                    type="button"
                    className={MENU_LINK}
                    onClick={() => setPanel('about')}
                  >
                    About Moto Master
                  </button>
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
                purchase, verify Razorpay payments, and send dispatch notifications via email.
              </p>
              <p>
                <strong>Guest Checkout:</strong> You can complete orders without creating an
                account. Guest contact information is used solely for order fulfillment and order
                tracking.
              </p>
              <p>
                <strong>Payments &amp; Security:</strong> All card, UPI, and netbanking payments
                are processed directly by Razorpay over encrypted connections. We never store raw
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
                <strong>Orders &amp; Cancellations:</strong> Orders are confirmed once Razorpay
                payment verification succeeds. If you need to modify or cancel an unshipped order,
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

      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </>
  )
}

