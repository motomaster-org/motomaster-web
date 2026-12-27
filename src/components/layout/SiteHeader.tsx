'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useDismissableLayer } from '@/hooks/useDismissableLayer'
import { searchProducts } from '@/lib/search'
import type { Category, Product } from '@/types/store'
import { Icon } from '../Icons'
import { Logo, ProductPhoto } from '../ProductVisuals'
import { useStore } from '../StoreContext'
import { SHELL } from './layoutStyles'

export function SiteHeader({
  products,
  navCategories,
  pathname,
  query,
  setQuery,
  onOpenSignOutConfirm,
}: {
  products: Product[]
  navCategories: Category[]
  pathname: string
  query: string
  setQuery: (q: string) => void
  onOpenSignOutConfirm: () => void
}) {
  const {
    settings,
    brands: storeBrands,
    user,
    savedIds,
    panel,
    setPanel,
    setLoginOpen,
    money,
    bagCount,
  } = useStore()

  const [placeholderIndex, setPlaceholderIndex] = useState(0)
  const [searchFocused, setSearchFocused] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const mobileSearchInputRef = useRef<HTMLInputElement>(null)
  const searchBoxRef = useRef<HTMLDivElement>(null)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const profileMenuRef = useRef<HTMLDivElement>(null)
  const [openNavDropdown, setOpenNavDropdown] = useState<'category' | 'brand' | null>(null)
  const navDropdownRef = useRef<HTMLDivElement | null>(null)
  const [mobileHeaderVisible, setMobileHeaderVisible] = useState(true)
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

  useDismissableLayer(
    [
      { open: profileMenuOpen, ref: profileMenuRef, onDismiss: () => setProfileMenuOpen(false) },
      { open: searchFocused, ref: searchBoxRef, onDismiss: () => setSearchFocused(false) },
      { open: Boolean(openNavDropdown), ref: navDropdownRef, onDismiss: () => setOpenNavDropdown(null) },
    ],
    () => setMobileSearchOpen(false)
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
                className="flex min-h-11 min-w-11 shrink-0 items-center justify-center bg-navy text-white transition-colors hover:bg-ink focus-visible:-outline-offset-4 sm:min-h-11 sm:min-w-13"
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
                        onOpenSignOutConfirm()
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
              className="relative hidden size-10 shrink-0 items-center justify-center rounded-md text-white transition-colors hover:bg-white/15 md:inline-flex"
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
          className="relative z-30 hidden border-b border-slate-200/70 bg-white md:block"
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
                        className={`group flex min-h-[124px] flex-col items-center justify-between rounded-xl border p-4 text-center transition-all hover:border-brand/40 hover:bg-white hover:shadow-[0_6px_20px_rgba(16,27,42,0.08)] ${
                          isActive
                            ? 'border-brand bg-brand/5 ring-1 ring-brand'
                            : 'border-slate-200/80 bg-white'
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
                              className={`group flex items-center justify-between gap-2.5 rounded-xl border px-3.5 py-3 font-display text-sm font-bold tracking-tight transition-colors hover:border-brand/40 hover:bg-white hover:text-brand ${
                                isActive
                                  ? 'border-brand bg-brand/5 text-brand'
                                  : 'border-slate-200/80 bg-white text-ink'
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
                                            : 'font-normal text-black'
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
    </>
  )
}

