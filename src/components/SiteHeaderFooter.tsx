'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useMemo, useState, type ReactNode } from 'react'
import type { Category, Product } from '@/types/store'
import { Drawer } from './Drawer'
import { Icon } from './Icons'
import { Logo, ProductPhoto } from './ProductVisuals'
import { useStore } from './StoreContext'

export const SHELL =
  'mx-auto w-[calc(100%-32px)] max-w-[1512px] sm:w-[calc(100%-64px)] lg:w-[calc(100%-112px)]'
export const ICON_BTN =
  'inline-flex size-11 shrink-0 items-center justify-center transition-colors hover:bg-neutral-100'
export const DARK_BTN =
  'inline-flex min-h-12 items-center justify-center gap-3 bg-ink px-5 text-sm font-semibold text-white transition-all duration-200 hover:bg-brand active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50'
export const LIGHT_BTN =
  'inline-flex min-h-12 w-fit items-center gap-5 bg-white px-5 text-sm font-semibold text-ink transition-all duration-200 hover:bg-neutral-200 active:translate-y-px'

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
    bag,
    updateBag,
    savedIds,
    toggleSaved,
    panel,
    setPanel,
    statusMessage,
    money,
    bagCount,
  } = useStore()

  const [query, setQuery] = useState('')
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [newsletterMessage, setNewsletterMessage] = useState('')

  const navCategories = useMemo(
    () => (categories && categories.length > 0 ? categories : storeCategories),
    [categories, storeCategories]
  )

  const bagProducts = useMemo(
    () => products.filter((product) => (bag[product.id] || 0) > 0),
    [products, bag]
  )

  const subtotal = useMemo(
    () => bagProducts.reduce((total, p) => total + p.price * (bag[p.id] || 0), 0),
    [bagProducts, bag]
  )

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products.filter((product) =>
      `${product.brandName} ${product.name} ${product.subtitle} ${product.categoryName} ${product.sku}`
        .toLowerCase()
        .includes(q)
    )
  }, [products, query])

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
    about: 'About Moto Master',
    shipping: 'Shipping & returns',
    privacy: 'Privacy Policy',
    terms: 'Terms & Conditions',
  }

  const freeShippingRemaining = Math.max(0, settings.freeShippingThreshold - subtotal)
  const freeShippingProgress = Math.min(
    100,
    Math.round((subtotal / Math.max(1, settings.freeShippingThreshold)) * 100)
  )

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
      <ul className="divide-y divide-neutral-200">
        {list.map((product) => (
          <li key={product.id}>
            <button
              type="button"
              className="flex w-full items-center gap-4 py-3 text-left hover:text-brand"
              onClick={() => setPanel(product)}
            >
              <ProductPhoto
                product={product}
                className="size-[68px] shrink-0 bg-neutral-100 p-2"
              />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{product.name}</span>
                <span className="block text-sm text-neutral-600">
                  {product.brandName} · {product.subtitle}
                </span>
              </span>
              <span className="text-sm font-bold">{money(product.price)}</span>
            </button>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <>
      {/* Top Announcement Bar */}
      <div className="bg-navy text-white">
        <div
          className={`${SHELL} flex min-h-9 items-center justify-center text-xs font-medium tracking-wide md:justify-between`}
        >
          <span className="hidden text-[11px] font-semibold tracking-[.14em] text-slate-300 uppercase md:inline">
            {settings.headerBadgeText}
          </span>
          <a
            href="/#offers"
            className="inline-flex min-h-9 items-center justify-center gap-2 text-center hover:text-[#c6dfff]"
          >
            <span>{settings.announcementText}</span>
            <Icon name="arrow" size={14} />
          </a>
          <Link
            href="/orders/track"
            className="hidden items-center gap-1.5 text-[11px] font-semibold tracking-[.12em] text-slate-300 uppercase hover:text-white md:inline-flex"
          >
            Track Order
          </Link>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md shadow-[0_1px_8px_rgba(16,27,42,0.05)]">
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

          <form
            role="search"
            aria-label="Store search"
            onSubmit={(event) => {
              event.preventDefault()
              setPanel('search')
            }}
            className="col-span-2 col-start-1 row-start-2 mx-auto flex w-full min-w-0 max-w-[680px] border border-slate-300 bg-[#f8fafc] text-ink transition-colors focus-within:border-brand focus-within:bg-white md:col-span-1 md:col-start-2 md:row-start-1"
          >
            <label htmlFor="header-search" className="sr-only">
              Search Moto Master products
            </label>
            <input
              id="header-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search Rupes, Menzerna, polishes..."
              className="min-w-0 flex-1 bg-transparent px-3.5 text-sm placeholder:text-neutral-500 focus-visible:-outline-offset-4"
            />
            <button
              type="submit"
              aria-label="Search products"
              className="flex min-h-10 min-w-11 shrink-0 items-center justify-center bg-brand text-white transition-colors hover:bg-navy focus-visible:-outline-offset-4 sm:min-h-11 sm:min-w-14"
            >
              <Icon name="search" size={19} />
            </button>
          </form>

          <div className="col-start-2 row-start-1 flex items-center justify-end gap-0.5 sm:gap-1.5 md:col-start-3">
            <Link
              href={user ? (user.role === 'admin' ? '/admin' : '/account') : '/login'}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 px-2 text-sm font-semibold text-ink transition-colors hover:bg-neutral-100"
              aria-label={user ? `Account: ${user.name}` : 'Sign in'}
            >
              <Icon name="user" size={20} />
              <span className="hidden lg:inline">
                {user ? (user.role === 'admin' ? 'Admin' : user.name.split(' ')[0]) : 'Account'}
              </span>
            </Link>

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
              <Icon name="bag" size={20} />
              <span className="hidden lg:inline">Bag</span>
              {bagCount > 0 && (
                <span className="grid min-h-4 min-w-4 place-items-center bg-brand px-1 text-xs text-white">
                  {bagCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Responsive Sub-Navbar (horizontally scrollable on mobile, centered editorial bar on desktop) */}
      <div className="border-b border-slate-200 bg-[#f4f6f9]">
        <nav
          aria-label="Shop categories"
          className={`${SHELL} flex items-center gap-x-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:justify-center md:gap-x-7 lg:gap-x-9`}
        >
          <Link
            href="/shop"
            className={`inline-flex min-h-11 shrink-0 items-center border-b-2 px-2.5 text-xs font-semibold tracking-wide uppercase transition-colors hover:text-brand md:px-1 md:text-[13px] ${
              pathname === '/shop'
                ? 'border-brand text-brand'
                : 'border-transparent text-neutral-700'
            }`}
          >
            Shop All
          </Link>
          {navCategories.map((cat) => {
            const href = `/category/${cat.slug}`
            const isActive =
              pathname === href ||
              (pathname === '/' &&
                activeCategory === cat.name &&
                (!activeBrand || activeBrand === 'All brands'))
            return (
              <Link
                key={cat.id}
                href={href}
                className={`inline-flex min-h-11 shrink-0 items-center border-b-2 px-2.5 text-xs font-semibold tracking-wide uppercase transition-colors hover:text-brand md:px-1 md:text-[13px] ${
                  isActive
                    ? 'border-brand text-brand'
                    : 'border-transparent text-neutral-700'
                }`}
              >
                {cat.name}
              </Link>
            )
          })}
          <Link
            href="/new-arrivals"
            className={`hidden min-h-11 shrink-0 border-b-2 px-1 text-[13px] font-semibold tracking-wide uppercase transition-colors hover:text-brand lg:inline-flex lg:items-center ${
              pathname === '/new-arrivals'
                ? 'border-brand text-brand'
                : 'border-transparent text-neutral-700'
            }`}
          >
            New Arrivals
          </Link>
          <Link
            href="/best-sellers"
            className={`hidden min-h-11 shrink-0 border-b-2 px-1 text-[13px] font-semibold tracking-wide uppercase transition-colors hover:text-brand lg:inline-flex lg:items-center ${
              pathname === '/best-sellers'
                ? 'border-brand text-brand'
                : 'border-transparent text-neutral-700'
            }`}
          >
            Best Sellers
          </Link>
          <Link
            href="/orders/track"
            className="inline-flex min-h-11 shrink-0 items-center border-b-2 border-transparent px-2.5 text-xs font-semibold tracking-wide text-neutral-700 uppercase hover:text-brand md:hidden"
          >
            Track Order
          </Link>
          {user?.role === 'admin' && (
            <Link
              href="/admin"
              className="inline-flex min-h-11 shrink-0 items-center border-b-2 border-transparent px-2.5 text-xs font-bold tracking-wide text-brand uppercase hover:underline md:px-1 md:text-[13px]"
            >
              Admin
            </Link>
          )}
        </nav>
      </div>

      <main className="bg-white">{children}</main>

      <footer
        className={`border-t border-neutral-200 bg-[#f8f8f8] ${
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
              <Link
                href="/orders/track"
                className="inline-flex min-h-9 items-center text-sm font-semibold text-ink hover:text-brand hover:underline"
              >
                Track Order
              </Link>
            </nav>
          </div>

          <div className="w-full">
            <form onSubmit={handleNewsletterSubmit} className="flex min-w-0">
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
                className="min-h-11 min-w-0 flex-1 border border-r-0 border-neutral-300 bg-white px-3 text-sm text-ink placeholder:text-neutral-500 focus:border-brand"
              />
              <button
                type="submit"
                disabled={newsletterStatus === 'loading'}
                className="inline-flex min-h-11 shrink-0 items-center gap-2 bg-ink px-4 text-xs font-bold tracking-wider text-white uppercase transition-colors hover:bg-brand disabled:opacity-50"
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
          close={() => setPanel(null)}
        >
          {detail && (
            <div className="space-y-5 px-5 py-6 sm:px-7">
              <ProductPhoto
                product={detail}
                className="aspect-[1.3] w-full bg-[#f2f3f5] p-6"
              />
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-brand">
                    {detail.brandName} / {detail.categoryName}
                  </p>
                  <span className="text-xs font-medium text-neutral-600">
                    {detail.volumeLabel} · SKU {detail.sku}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-3">
                  <p className="text-2xl font-bold">{money(detail.price)}</p>
                  {detail.compareAtPrice && detail.compareAtPrice > detail.price && (
                    <p className="text-sm text-neutral-500 line-through">
                      {money(detail.compareAtPrice)}
                    </p>
                  )}
                </div>
                <p className="mt-2 leading-relaxed text-neutral-700">{detail.description}</p>
              </div>

              {(detail.cutLevel != null || detail.glossLevel != null) && (
                <div className="grid grid-cols-2 gap-4 border border-neutral-200 bg-[#f8fafc] p-3.5">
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

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={detail.stockQty <= 0}
                  className={`${DARK_BTN} flex-1`}
                  onClick={() => {
                    updateBag(detail, 1)
                    setPanel('bag')
                  }}
                >
                  {detail.stockQty > 0 ? (
                    <>
                      Add to bag <Icon name="arrow" size={17} />
                    </>
                  ) : (
                    'Out of stock'
                  )}
                </button>
                <span className="flex items-center border border-neutral-300">
                  {renderSaveButton(detail)}
                </span>
              </div>

              <Link
                href={`/products/${detail.slug}`}
                onClick={() => setPanel(null)}
                className="flex min-h-11 w-full items-center justify-center border border-neutral-300 text-sm font-semibold hover:border-ink"
              >
                View full product specifications
              </Link>

              <details className="border-y border-neutral-200" open>
                <summary className="flex min-h-11 cursor-pointer items-center justify-between text-sm font-semibold">
                  How to use <Icon name="chevron" size={16} />
                </summary>
                <p className="pb-4 text-sm leading-relaxed text-neutral-700">{detail.howToUse}</p>
              </details>
            </div>
          )}

          {panel === 'bag' && (
            <div className="flex flex-1 flex-col px-5 py-6 sm:px-7">
              {bagCount > 0 ? (
                <>
                  <div className="mb-5 border border-slate-200 bg-[#f8fafc] p-3.5">
                    <p className="text-xs font-semibold text-neutral-700">
                      {freeShippingRemaining === 0
                        ? 'Your bag qualifies for complimentary shipping.'
                        : `Add ${money(freeShippingRemaining)} more for complimentary shipping.`}
                    </p>
                    <div className="mt-2 h-1.5 w-full bg-slate-200">
                      <div
                        className="h-full bg-brand transition-all duration-300"
                        style={{ width: `${freeShippingProgress}%` }}
                      />
                    </div>
                  </div>

                  <ul className="divide-y divide-neutral-200 border-b border-neutral-200">
                    {bagProducts.map((product) => (
                      <li key={product.id} className="flex gap-3 py-4 first:pt-0">
                        <ProductPhoto
                          product={product}
                          className="size-[62px] shrink-0 bg-neutral-100 p-2 sm:size-[76px]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold">{product.name}</p>
                          <p className="text-sm text-neutral-600">{product.brandName}</p>
                          <div className="mt-2 inline-flex items-center border border-neutral-300">
                            <button
                              type="button"
                              className={ICON_BTN}
                              aria-label={`Remove one ${product.name}`}
                              onClick={() => updateBag(product, -1)}
                            >
                              <Icon name="minus" size={16} />
                            </button>
                            <span className="min-w-6 text-center text-sm font-semibold">
                              {bag[product.id]}
                            </span>
                            <button
                              type="button"
                              className={ICON_BTN}
                              aria-label={`Add one ${product.name}`}
                              onClick={() => updateBag(product, 1)}
                            >
                              <Icon name="plus" size={16} />
                            </button>
                          </div>
                        </div>
                        <span className="text-sm font-bold">
                          {money(product.price * (bag[product.id] || 0))}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-5 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-neutral-600">Subtotal</span>
                      <span className="font-bold">{money(subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-600">Estimated Shipping</span>
                      <span className="font-semibold">
                        {freeShippingRemaining === 0 ? 'Complimentary' : money(settings.shippingFee)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-auto space-y-2.5 pt-6">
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
                <div className="space-y-4 py-4">
                  <Icon name="bag" size={30} />
                  <p className="text-neutral-700">Your bag is empty.</p>
                  <Link
                    href="/shop"
                    onClick={() => setPanel(null)}
                    className={DARK_BTN}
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
                className="mb-3 min-h-12 w-full border border-neutral-400 px-3"
              />
              <p role="status" className="text-sm text-neutral-700">
                {searchResults.length} {searchResults.length === 1 ? 'result' : 'results'}
              </p>
              {renderResultList(searchResults, 'No products match your search.')}
            </div>
          )}

          {panel === 'saved' && (
            <div className="px-5 py-6 sm:px-7">
              {renderResultList(
                savedProducts,
                'Nothing saved yet. Tap the heart on a product to save it to your wishlist.'
              )}
            </div>
          )}

          {panel === 'menu' && (
            <nav aria-label="Store navigation" className="space-y-6 px-5 py-5 text-center sm:px-7">
              <div>
                <p className="mb-2 text-xs font-bold tracking-widest text-brand uppercase">
                  Shop by category
                </p>
                <div className="divide-y divide-slate-200 border-y border-slate-200">
                  <Link
                    href="/shop"
                    onClick={() => setPanel(null)}
                    className={MENU_LINK}
                  >
                    Shop All
                  </Link>
                  {navCategories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/category/${cat.slug}`}
                      onClick={() => setPanel(null)}
                      className={MENU_LINK}
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-bold tracking-widest text-brand uppercase">
                  Explore &amp; Account
                </p>
                <div className="divide-y divide-slate-200 border-y border-slate-200">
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
                  <Link
                    href="/orders/track"
                    onClick={() => setPanel(null)}
                    className={MENU_LINK}
                  >
                    Track Order
                  </Link>
                  <Link
                    href={user ? '/account' : '/login'}
                    onClick={() => setPanel(null)}
                    className={MENU_LINK}
                  >
                    {user ? 'My Account' : 'Sign In / Register'}
                  </Link>
                  {user?.role === 'admin' && (
                    <Link
                      href="/admin"
                      onClick={() => setPanel(null)}
                      className={`${MENU_LINK} text-brand`}
                    >
                      Admin Panel
                    </Link>
                  )}
                  <button
                    type="button"
                    className={MENU_LINK}
                    onClick={() => setPanel('about')}
                  >
                    About Moto Master
                  </button>
                </div>
              </div>
            </nav>
          )}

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
              <Link
                href="/orders/track"
                onClick={() => setPanel(null)}
                className={DARK_BTN}
              >
                Track an order <Icon name="arrow" size={17} />
              </Link>
            </div>
          )}

          {panel === 'privacy' && (
            <div className="space-y-4 px-5 py-6 text-sm leading-relaxed text-neutral-700 sm:px-7">
              <p className="font-display text-lg font-bold text-ink">
                How {settings.storeName} Handles Your Data
              </p>
              <p>
                We collect only the contact, shipping, and order details required to process your
                purchase, verify Razorpay payments, and send dispatch notifications via Brevo.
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
    </>
  )
}

