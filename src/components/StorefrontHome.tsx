'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Brand, Category, Product, StoreSettings } from '@/types/store'
import { Icon } from './Icons'
import { Photo, ProductPhoto } from './ProductVisuals'
import { RevealOnScroll } from './RevealOnScroll'
import {
  ICON_BTN,
  LIGHT_BTN,
  matchesFilterCategory,
  SHELL,
  SiteShell,
} from './SiteHeaderFooter'
import { useStore } from './StoreContext'

const SECTION_TITLE =
  'font-display text-[clamp(2.1rem,4.2vw,3.75rem)] leading-[1.05] font-bold tracking-[-.045em]'

function ShelfHeading({
  id,
  index,
  title,
  children,
}: {
  id: string
  index: string
  title: string
  children: ReactNode
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 sm:mb-7">
      <div>
        <p className="mb-2 text-xs font-semibold tracking-[.17em] text-brand uppercase">{index}</p>
        <h2 id={id} tabIndex={-1} className={SECTION_TITLE}>
          {title}
        </h2>
      </div>
      {children}
    </div>
  )
}

function CardImage({
  product,
  label,
  onClick,
  href,
}: {
  product: Product
  label: string
  onClick?: () => void
  href?: string
  compact?: boolean
}) {
  const imageClass = 'aspect-square w-full'
  const wrapperClass =
    'group block w-full overflow-hidden border border-slate-200 bg-white transition-colors duration-200 hover:border-brand focus-visible:-outline-offset-2'

  if (href) {
    return (
      <Link href={href} className={wrapperClass} aria-label={label}>
        <ProductPhoto product={product} className={imageClass} />
      </Link>
    )
  }

  return (
    <button type="button" className={wrapperClass} aria-label={label} onClick={onClick}>
      <ProductPhoto product={product} className={imageClass} />
    </button>
  )
}

function CategoryShelf({
  products,
  categories,
}: {
  products: Product[]
  categories: Category[]
}) {
  const track = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return
    const mobile = window.matchMedia('(width < 48rem)')
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const timer = window.setInterval(() => {
      const row = track.current
      if (!row || !mobile.matches || reducedMotion.matches || document.hidden) return
      const bounds = row.getBoundingClientRect()
      if (bounds.top < 0 || bounds.bottom > window.innerHeight) return
      const last = row.scrollWidth - row.clientWidth
      if (last < 2) return
      window.clearInterval(timer)
      if (row.scrollLeft < last - 2) row.scrollTo({ left: last, behavior: 'smooth' })
    }, 2400)
    return () => window.clearInterval(timer)
  }, [paused])

  const shelfCards = useMemo(() => {
    return categories.map((cat) => {
      const matching = products.filter((p) => matchesFilterCategory(p, cat.name))
      const rep = matching[0] || null
      return {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description || '',
        imageUrl: cat.imageUrl?.trim() || null,
        quantity: matching.length,
        product: rep,
      }
    })
  }, [categories, products])

  function scrollTrack(direction: -1 | 1) {
    setPaused(true)
    const row = track.current
    if (!row) return
    const step = Math.round(row.clientWidth * 0.75)
    row.scrollBy({ left: direction * step, behavior: 'smooth' })
  }

  return (
    <section aria-labelledby="categories-heading" className={`${SHELL} pt-7 lg:pt-10`}>
      <ShelfHeading id="categories-heading" index="Find your finish" title="Shop by Category">
        <div className="flex w-full items-center justify-between gap-4 sm:w-auto">
          <p className="text-sm text-neutral-700">
            Choose the right product for each step of paint correction.
          </p>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous categories"
              onClick={() => scrollTrack(-1)}
              className="inline-flex size-9 items-center justify-center border border-slate-300 bg-white text-ink transition-colors hover:border-brand"
            >
              <Icon name="arrowLeft" size={15} />
            </button>
            <button
              type="button"
              aria-label="Next categories"
              onClick={() => scrollTrack(1)}
              className="inline-flex size-9 items-center justify-center border border-slate-300 bg-white text-ink transition-colors hover:border-brand"
            >
              <Icon name="arrow" size={15} />
            </button>
          </div>
        </div>
      </ShelfHeading>
      <div
        ref={track}
        onPointerDown={() => setPaused(true)}
        onFocusCapture={() => setPaused(true)}
        className="grid auto-cols-[58%] grid-flow-col gap-3 overflow-x-auto overscroll-x-contain snap-x snap-mandatory pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:auto-cols-[36%] md:auto-cols-[26%] lg:auto-cols-[22%]"
      >
        {shelfCards.map((item) => (
          <Link
            key={item.id}
            href={`/category/${item.slug}`}
            className="group flex min-w-0 snap-start flex-col border border-slate-200 bg-[#f4f6f9] text-left transition-colors hover:border-brand hover:bg-white"
          >
            {(item.imageUrl || item.product) && (
              <div className="aspect-[1.45] w-full overflow-hidden border-b border-slate-200 bg-white p-3 sm:p-4">
                {item.imageUrl ? (
                  <Photo
                    src={item.imageUrl}
                    alt={item.name}
                    className="size-full object-contain"
                  />
                ) : (
                  <ProductPhoto
                    product={item.product!}
                    className="size-full"
                  />
                )}
              </div>
            )}
            <div className="flex flex-1 items-center justify-between gap-2 p-3 sm:p-3.5">
              <div className="min-w-0">
                <p className="text-[11px] font-bold tracking-wider text-brand uppercase">
                  {item.quantity} {item.quantity === 1 ? 'item' : 'items'}
                </p>
                <h3 className="truncate font-display text-sm font-bold tracking-tight text-ink group-hover:text-brand sm:text-base">
                  {item.name}
                </h3>
                {item.description && (
                  <p className="mt-0.5 truncate text-xs text-neutral-600">{item.description}</p>
                )}
              </div>
              <span className="shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand">
                <Icon name="arrow" size={16} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

export function StorefrontHome({
  products,
  brands,
  categories,
  initialSettings,
  initialCategory = 'All products',
}: {
  products: Product[]
  brands: Brand[]
  categories: Category[]
  initialSettings?: StoreSettings
  initialCategory?: string
}) {
  const { settings, setSettings, updateBag, savedIds, toggleSaved, setPanel, money, bagCount } = useStore()
  const activeSettings = initialSettings ?? settings

  useEffect(() => {
    if (initialSettings) {
      setSettings(initialSettings)
    }
  }, [initialSettings, setSettings])
  const [category, setCategory] = useState<string>(initialCategory)
  const [brand, setBrand] = useState<string>('All brands')
  const [sort, setSort] = useState('featured')
  const bestSellersTrack = useRef<HTMLOListElement>(null)

  function scrollBestSellers(direction: -1 | 1) {
    const track = bestSellersTrack.current
    if (!track) return
    const step = Math.round(track.clientWidth * 0.85)
    track.scrollBy({ left: direction * step, behavior: 'smooth' })
  }

  const heroFeaturedProducts = useMemo(() => {
    const featured = products.filter((p) => p.isFeatured)
    const rest = products.filter((p) => !p.isFeatured)
    return [...featured, ...rest].slice(0, Math.max(6, featured.length))
  }, [products])

  const [featuredIndex, setFeaturedIndex] = useState(0)
  const [featuredPaused, setFeaturedPaused] = useState(false)

  useEffect(() => {
    if (featuredIndex >= heroFeaturedProducts.length) {
      setFeaturedIndex(0)
    }
  }, [featuredIndex, heroFeaturedProducts.length])

  useEffect(() => {
    if (featuredPaused || heroFeaturedProducts.length <= 1) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reducedMotion.matches) return
    const timer = window.setInterval(() => {
      if (document.hidden) return
      setFeaturedIndex((idx) => (idx + 1) % heroFeaturedProducts.length)
    }, 3600)
    return () => window.clearInterval(timer)
  }, [featuredPaused, heroFeaturedProducts.length])

  const featuredProduct = heroFeaturedProducts[featuredIndex] || products[0]

  const arrivals = useMemo(() => {
    const flagged = products.filter((p) => p.isNewArrival)
    const rest = products.filter((p) => !p.isNewArrival)
    return (flagged.length >= 8 ? flagged : [...flagged, ...rest]).slice(0, 8)
  }, [products])

  const bestSellers = useMemo(() => {
    const flagged = products
      .filter((p) => p.isBestSeller)
      .sort((a, b) => (a.bestSellerRank ?? 99) - (b.bestSellerRank ?? 99))
    return (flagged.length >= 4 ? flagged : products).slice(0, 4)
  }, [products])

  const visible = useMemo(() => {
    const list = products.filter(
      (product) =>
        matchesFilterCategory(product, category) &&
        (brand === 'All brands' || product.brandName === brand)
    )
    if (sort === 'low') list.sort((a, b) => a.price - b.price)
    if (sort === 'high') list.sort((a, b) => b.price - a.price)
    return list
  }, [products, category, brand, sort])

  const categoryTabs = useMemo(
    () => ['All products', ...categories.map((c) => c.name)],
    [categories]
  )

  function jump(id: string) {
    setPanel(null)
    requestAnimationFrame(() => {
      document.getElementById(`${id}-heading`)?.focus({ preventScroll: true })
      document.getElementById(id)?.scrollIntoView()
    })
  }

  function shop(next = 'All products', nextBrand = 'All brands') {
    setCategory(next)
    setBrand(nextBrand)
    jump('catalog')
  }

  function renderProductCard(product: Product, isArrival = false) {
    const badge = isArrival
      ? 'NEW'
      : product.packCount && product.packCount > 1
        ? `${product.packCount} PACK`
        : null
    const isSaved = savedIds.includes(product.id)

    return (
      <article key={product.id} className="flex min-w-0 flex-col">
        <div className="relative">
          <CardImage
            product={product}
            label={`View ${product.brandName} ${product.name} details`}
            href={`/products/${product.slug}`}
          />
          {badge && (
            <span className="pointer-events-none absolute bottom-2 left-2 bg-white px-2 py-1 text-xs font-semibold tracking-wide text-brand sm:top-3 sm:bottom-auto">
              {badge}
            </span>
          )}
          <div className="absolute top-1 right-1 sm:top-2 sm:right-2">
            <button
              type="button"
              aria-label={`Save ${product.name}`}
              aria-pressed={isSaved}
              onClick={() => toggleSaved(product)}
              className={`${ICON_BTN} bg-white/90 ${isSaved ? 'text-brand [&_svg]:fill-current' : ''}`}
            >
              <Icon name="heart" size={19} />
            </button>
          </div>
        </div>
        <div className="flex flex-1 flex-col pt-3">
          <p className="text-sm font-medium text-brand">{product.brandName}</p>
          <h3>
            <Link
              href={`/products/${product.slug}`}
              className="inline-flex min-h-11 items-center text-left text-base leading-tight font-bold tracking-tight hover:text-brand sm:text-lg"
            >
              {product.name}
            </Link>
          </h3>
          <p className="line-clamp-2 min-h-[2.45rem] text-sm leading-snug text-neutral-600">
            {product.subtitle}
          </p>
          <div className="mt-auto flex items-center justify-between gap-2 pt-3">
            <div>
              <span className="text-sm font-bold sm:text-base">{money(product.price)}</span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <span className="ml-1.5 text-xs text-neutral-500 line-through">
                  {money(product.compareAtPrice)}
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={product.stockQty <= 0}
              className={`${ICON_BTN} border border-neutral-300 hover:border-brand disabled:opacity-40`}
              aria-label={`Add ${product.name} to bag`}
              onClick={() => {
                updateBag(product, 1)
                setPanel('bag')
              }}
            >
              <Icon name="plus" size={18} />
            </button>
          </div>
        </div>
      </article>
    )
  }

  return (
    <SiteShell
      products={products}
      categories={categories}
      activeCategory={category}
      activeBrand={brand}
      onSelectCategory={(next) => shop(next)}
      onJumpSection={jump}
    >
      {/* Hero */}
      <section
        aria-labelledby="hero-heading"
        className={`${SHELL} relative isolate mt-4 flex min-h-[460px] items-end overflow-hidden bg-[#110708] text-white sm:min-h-[420px] sm:items-center lg:mt-6 lg:min-h-[438px]`}
      >
        <Photo
          key={activeSettings.heroImageUrl}
          src={activeSettings.heroImageUrl}
          alt=""
          className="absolute inset-0 z-0 h-full w-full object-cover object-[65%_center] sm:object-[55%_center]"
        />
        <div className="pointer-events-none absolute inset-0 z-10 bg-linear-to-t from-black via-black/50 to-transparent sm:bg-linear-to-r sm:from-black sm:via-black/45 sm:to-transparent" />
        <div className="relative z-20 w-full px-6 pt-20 pb-8 sm:px-10 sm:py-12 lg:px-[52px]">
          <p className="mb-4 flex animate-fade-up items-center gap-2.5 text-xs font-semibold tracking-[.19em] uppercase">
            <span className="size-2 bg-[#d44150]" /> {activeSettings.heroEyebrow}
          </p>
          <h1
            id="hero-heading"
            style={{ animationDelay: '70ms' }}
            className="animate-fade-up font-display text-[clamp(2.9rem,6.2vw,6.25rem)] leading-[.93] font-bold tracking-[-.05em]"
          >
            {activeSettings.heroTitle.split(' ').slice(0, 2).join(' ')}
            <br />
            {activeSettings.heroTitle.split(' ').slice(2).join(' ') || ''}
          </h1>
          <p
            style={{ animationDelay: '140ms' }}
            className="mt-5 max-w-[33ch] animate-fade-up text-sm leading-relaxed text-neutral-200 sm:text-base"
          >
            {activeSettings.heroSubtitle}
          </p>
          <button
            type="button"
            style={{ animationDelay: '200ms' }}
            onClick={() => shop()}
            className={`${LIGHT_BTN} mt-6 animate-fade-up`}
          >
            Shop the collection <Icon name="arrow" size={17} />
          </button>
        </div>

        {featuredProduct && (
          <div
            onMouseEnter={() => setFeaturedPaused(true)}
            onMouseLeave={() => setFeaturedPaused(false)}
            onFocus={() => setFeaturedPaused(true)}
            onBlur={() => setFeaturedPaused(false)}
            style={{ animationDelay: '240ms' }}
            className="animate-fade-up absolute right-5 bottom-5 z-30 hidden w-[320px] flex-col bg-white shadow-[0_8px_24px_rgba(16,27,42,0.22)] lg:flex"
          >
            <button
              type="button"
              onClick={() => setPanel(featuredProduct)}
              className="flex min-h-[68px] w-full items-center gap-3 p-2 pr-4 text-left text-ink transition-colors hover:bg-neutral-100"
            >
              <span
                key={featuredProduct.id}
                className="animate-featured-swap flex min-w-0 flex-1 items-center gap-3"
              >
                <ProductPhoto
                  product={featuredProduct}
                  className="size-[54px] shrink-0 bg-[#f2f3f5] p-1.5"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2 text-xs font-semibold tracking-[.12em] text-brand uppercase">
                    <span>Featured</span>
                    <span className="text-[11px] font-bold text-ink">
                      {money(featuredProduct.price)}
                    </span>
                  </span>
                  <span className="mt-0.5 block truncate text-sm font-semibold">
                    {featuredProduct.brandName} {featuredProduct.name}
                  </span>
                </span>
              </span>
              <Icon name="arrow" size={16} />
            </button>
            {heroFeaturedProducts.length > 1 && (
              <div className="flex items-center gap-1 border-t border-slate-100 bg-[#f8fafc] px-2.5 py-1.5">
                {heroFeaturedProducts.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`Show featured product ${idx + 1}: ${item.name}`}
                    onClick={() => setFeaturedIndex(idx)}
                    className={`h-1 flex-1 transition-all duration-300 ${
                      idx === featuredIndex ? 'bg-brand' : 'bg-slate-300 hover:bg-slate-400'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Shop by Brand */}
      <RevealOnScroll>
        <section aria-labelledby="brands-heading" className={`${SHELL} py-7 lg:py-9`}>
        <div className="mb-3">
          <h2 id="brands-heading" className="font-display text-2xl font-extrabold tracking-tight">
            Shop by Brand
          </h2>
        </div>
        <div
          aria-hidden="true"
          className="group overflow-hidden border-y border-slate-200 bg-[#fafafa]"
        >
          <div className="flex w-max motion-safe:animate-brand-slide group-hover:[animation-play-state:paused]">
            {Array.from({ length: 6 }, (_, index) =>
              brands.map((item) => (
                <Link
                  key={`${index}-${item.id}`}
                  href={`/brand/${item.slug}`}
                  className="grid min-h-20 w-40 shrink-0 place-items-center border-r border-slate-200 px-4 font-display text-xl font-extrabold tracking-tight text-neutral-700 transition-colors hover:bg-white hover:text-brand sm:w-[clamp(12rem,17vw,19rem)] sm:text-2xl"
                >
                  {item.logoUrl ? (
                    <Photo
                      src={item.logoUrl}
                      alt={item.name}
                      className="h-11 w-28 object-contain sm:h-12 sm:w-36"
                    />
                  ) : (
                    item.name.toUpperCase()
                  )}
                </Link>
              ))
            )}
          </div>
        </div>
      </section>
      </RevealOnScroll>

      {/* Shop by Category */}
      <RevealOnScroll>
        <CategoryShelf products={products} categories={categories} />
      </RevealOnScroll>

      {/* 01 New Arrivals */}
      <RevealOnScroll>
      <section
        id="new-arrivals"
        aria-labelledby="new-arrivals-heading"
        className={`${SHELL} scroll-mt-20 py-10 lg:py-14`}
      >
        <ShelfHeading id="new-arrivals-heading" index="01 / Just in" title="New Arrivals">
          <div className="flex flex-wrap items-center gap-4">
            <p className="max-w-[34ch] text-sm text-neutral-700">
              Finishing polishes and multipacks for your next detail.
            </p>
            <Link
              href="/new-arrivals"
              className="inline-flex min-h-10 shrink-0 items-center gap-2 border border-ink bg-white px-4 text-xs font-bold tracking-wider text-ink uppercase transition-colors hover:bg-ink hover:text-white"
            >
              View More <Icon name="arrow" size={14} />
            </Link>
          </div>
        </ShelfHeading>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:gap-5">
          {arrivals.map((product) => renderProductCard(product, true))}
        </div>
      </section>
      </RevealOnScroll>

      {/* 02 Best Sellers */}
      <RevealOnScroll>
      <section
        id="best-sellers"
        aria-labelledby="best-sellers-heading"
        className={`${SHELL} scroll-mt-20 bg-[#f1f4f8] px-4 py-8 sm:px-8 lg:px-10 lg:py-10`}
      >
        <ShelfHeading id="best-sellers-heading" index="02 / The edit" title="Best Sellers">
          <div className="flex w-full items-center justify-between gap-4 sm:w-auto">
            <p className="max-w-[35ch] text-sm text-neutral-700">
              Four detailing essentials, from the first cut to the final polish.
            </p>
            <div className="flex shrink-0 items-center gap-1.5 md:hidden">
              <button
                type="button"
                aria-label="Previous best seller"
                onClick={() => scrollBestSellers(-1)}
                className="inline-flex size-10 items-center justify-center border border-slate-300 bg-white text-ink transition-colors hover:border-brand"
              >
                <Icon name="arrowLeft" size={16} />
              </button>
              <button
                type="button"
                aria-label="Next best seller"
                onClick={() => scrollBestSellers(1)}
                className="inline-flex size-10 items-center justify-center border border-slate-300 bg-white text-ink transition-colors hover:border-brand"
              >
                <Icon name="arrow" size={16} />
              </button>
            </div>
          </div>
        </ShelfHeading>
        <ol
          ref={bestSellersTrack}
          className="grid auto-cols-[56%] grid-flow-col gap-3 overflow-x-auto overscroll-x-contain snap-x snap-mandatory pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:auto-cols-[38%] md:grid-flow-row md:grid-cols-2 md:overflow-visible md:pb-0 md:snap-none lg:gap-5"
        >
          {bestSellers.map((product, index) => {
            const isSaved = savedIds.includes(product.id)
            return (
              <li
                key={product.id}
                className="flex min-w-0 snap-start flex-col md:grid md:grid-cols-[38%_minmax(0,1fr)] md:border md:border-slate-200 md:bg-white"
              >
                <div className="relative">
                  <Link
                    href={`/products/${product.slug}`}
                    aria-label={`View ${product.name} details`}
                    className="group relative block w-full overflow-hidden border border-slate-200 bg-white focus-visible:-outline-offset-2 md:h-full md:min-h-48 md:border-0 md:border-r md:border-slate-100 md:bg-white lg:min-h-56"
                  >
                    <span className="pointer-events-none absolute bottom-2 left-2 z-10 bg-[#f1f4f8] px-2 py-1 text-xs font-semibold tracking-wide text-brand sm:top-3 sm:bottom-auto md:bg-white md:px-1.5 md:font-bold">
                      0{index + 1}
                    </span>
                    <ProductPhoto
                      product={product}
                      className="aspect-square w-full md:absolute md:inset-0 md:aspect-auto md:h-full"
                    />
                  </Link>
                  <div className="absolute top-1 right-1 z-10 sm:top-2 sm:right-2 md:hidden">
                    <button
                      type="button"
                      aria-label={`Save ${product.name}`}
                      aria-pressed={isSaved}
                      onClick={() => toggleSaved(product)}
                      className={`${ICON_BTN} bg-white/90 ${isSaved ? 'text-brand [&_svg]:fill-current' : ''}`}
                    >
                      <Icon name="heart" size={19} />
                    </button>
                  </div>
                </div>

                <div className="flex min-w-0 flex-1 flex-col pt-3 md:justify-center md:p-4 lg:p-6">
                  <p className="text-sm font-medium text-brand">{product.brandName}</p>
                  <h3>
                    <Link
                      href={`/products/${product.slug}`}
                      className="inline-flex min-h-11 items-center text-left text-base leading-tight font-bold tracking-tight hover:text-brand sm:text-lg md:font-display md:font-extrabold lg:text-xl"
                    >
                      {product.name}
                    </Link>
                  </h3>
                  <p className="line-clamp-2 min-h-[2.45rem] text-sm leading-snug text-neutral-600">
            {product.subtitle}
          </p>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                    <div>
                      <span className="text-sm font-bold sm:text-base">{money(product.price)}</span>
                      {product.compareAtPrice && product.compareAtPrice > product.price && (
                        <span className="ml-1.5 text-xs text-neutral-500 line-through">
                          {money(product.compareAtPrice)}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={product.stockQty <= 0}
                      className={`${ICON_BTN} border border-neutral-300 bg-white hover:border-brand disabled:opacity-40 md:border-slate-200`}
                      aria-label={`Add ${product.name} to bag`}
                      onClick={() => {
                        updateBag(product, 1)
                        setPanel('bag')
                      }}
                    >
                      <Icon name="plus" size={18} />
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      </section>
      </RevealOnScroll>

      {/* 03 Offers */}
      <RevealOnScroll>
      <section
        id="offers"
        aria-labelledby="offers-heading"
        className={`${SHELL} relative isolate my-10 flex min-h-[330px] scroll-mt-20 items-end overflow-hidden bg-navy text-white sm:min-h-[300px] sm:items-center lg:my-14`}
      >
        <Photo
          key={activeSettings.offerImageUrl}
          src={activeSettings.offerImageUrl}
          alt=""
          className="absolute inset-0 z-0 h-full w-full object-cover object-[66%_center]"
        />
        <div className="pointer-events-none absolute inset-0 z-10 bg-linear-to-t from-black via-black/60 to-transparent sm:bg-linear-to-r sm:from-black sm:via-black/60 sm:to-transparent" />
        <div className="relative z-20 px-6 py-8 sm:px-10 lg:px-[52px]">
          <p className="mb-3 text-xs font-semibold tracking-[.17em] text-[#c6dfff] uppercase">
            {activeSettings.offerEyebrow}
          </p>
          <h2 id="offers-heading" tabIndex={-1} className={`${SECTION_TITLE} max-w-[16ch]`}>
            {activeSettings.offerTitle}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-neutral-200 sm:text-base">
            {activeSettings.offerSubtitle}
          </p>
          <button
            type="button"
            onClick={() => shop()}
            className={`${LIGHT_BTN} mt-5`}
          >
            Shop all products <Icon name="arrow" size={17} />
          </button>
        </div>
      </section>
      </RevealOnScroll>

      {/* 04 Full Range Catalog */}
      <RevealOnScroll>
      <section
        id="catalog"
        aria-labelledby="catalog-heading"
        className={`${SHELL} scroll-mt-20 pb-14 lg:pb-20`}
      >
        <ShelfHeading id="catalog-heading" index="04 / The full range" title="All Products">
          <p aria-live="polite" className="pb-1 text-sm text-neutral-600">
            {visible.length} {visible.length === 1 ? 'product' : 'products'}
          </p>
        </ShelfHeading>

        <div className="mt-5 mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-y border-neutral-200 py-1 sm:mt-6">
          <div
            role="group"
            aria-label="Product categories"
            className="flex items-center gap-x-1 overflow-x-auto [scrollbar-width:none] sm:flex-wrap sm:gap-x-2"
          >
            {categoryTabs.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={category === item}
                onClick={() => setCategory(item)}
                className={`min-h-11 shrink-0 px-3 text-sm font-medium transition-colors sm:px-3.5 ${
                  category === item ? 'bg-ink text-white' : 'text-neutral-700 hover:bg-neutral-100'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-x-3">
            <label className="text-sm">
              <span className="sr-only">Filter by brand</span>
              <select
                value={brand}
                onChange={(event) => setBrand(event.target.value)}
                className="min-h-11 cursor-pointer bg-white px-2 font-medium"
              >
                <option>All brands</option>
                {brands.map((item) => (
                  <option key={item.id}>{item.name}</option>
                ))}
              </select>
            </label>
            <label className="relative flex min-h-11 items-center gap-2 pl-2 text-sm">
              <Icon name="filter" size={17} />
              <span className="sr-only">Sort products</span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="min-h-11 cursor-pointer appearance-none bg-transparent pr-6 font-medium"
              >
                <option value="featured">Featured</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
              </select>
              <span className="pointer-events-none absolute right-1">
                <Icon name="chevron" size={15} />
              </span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-5">
          {visible.map((product) => renderProductCard(product))}
        </div>

        {!visible.length && (
          <div className="py-8">
            <p className="text-sm text-neutral-700">No products match these filters.</p>
            <button
              type="button"
              onClick={() => {
                setBrand('All brands')
                setCategory('All products')
              }}
              className="min-h-11 text-sm font-bold text-brand underline"
            >
              Clear filters
            </button>
          </div>
        )}
      </section>
      </RevealOnScroll>

      {/* Mobile Sticky Bag Bar */}
      {bagCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 px-4 py-2.5 backdrop-blur md:hidden">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setPanel('bag')}
              className="text-left text-xs font-semibold text-neutral-700"
            >
              <span className="block text-sm font-bold text-ink">
                {bagCount} {bagCount === 1 ? 'item' : 'items'} in bag
              </span>
              Tap to review items
            </button>
            <Link
              href="/checkout"
              className="inline-flex min-h-11 items-center gap-2 bg-brand px-4 text-sm font-semibold text-white"
            >
              Checkout <Icon name="arrow" size={16} />
            </Link>
          </div>
        </div>
      )}
    </SiteShell>
  )
}

