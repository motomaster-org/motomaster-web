'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { parseOfferSlides } from '@/lib/offer-slides'
import type { Brand, Category, Product, StoreSettings } from '@/types/store'
import { Icon } from './Icons'
import { ProductCard } from './ProductCard'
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
  'font-display text-2xl font-medium tracking-tight'

function ShelfHeading({
  id,
  title,
  children,
}: {
  id: string
  index?: string
  title: string
  children: ReactNode
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 sm:mb-7">
      <div>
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

function BrandShelf({ brands }: { brands: Brand[] }) {
  const track = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)

  function slideStep(dir: -1 | 1) {
    const el = track.current
    if (!el) return
    const step = Math.max(200, Math.round(el.clientWidth * 0.6))
    const maxScroll = el.scrollWidth - el.clientWidth
    if (dir === 1 && el.scrollLeft >= maxScroll - 8) {
      el.scrollTo({ left: 0, behavior: 'smooth' })
    } else if (dir === -1 && el.scrollLeft <= 8) {
      el.scrollTo({ left: maxScroll, behavior: 'smooth' })
    } else {
      el.scrollBy({ left: dir * step, behavior: 'smooth' })
    }
  }

  useEffect(() => {
    if (paused || brands.length <= 1) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const timer = window.setInterval(() => {
      if (reducedMotion.matches || document.hidden) return
      slideStep(1)
    }, 3000)
    return () => window.clearInterval(timer)
  }, [paused, brands.length])

  return (
    <section
      aria-labelledby="brands-heading"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="w-full py-7 sm:mx-auto sm:w-[calc(100%-64px)] sm:max-w-7xl lg:w-[calc(100%-112px)] lg:py-9"
    >
      <div className="px-5 sm:px-0">
        <ShelfHeading id="brands-heading" index="Trusted makers" title="Shop by Brand">
          <Link
            href="/brands"
            className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold tracking-wider text-brand uppercase transition-colors hover:underline sm:min-h-10 sm:gap-2 sm:rounded-lg sm:border sm:border-ink sm:bg-white sm:px-4 sm:text-ink sm:no-underline sm:hover:bg-ink sm:hover:text-white sm:hover:no-underline"
          >
            View All Brands
          </Link>
        </ShelfHeading>
      </div>
      <div
        ref={track}
        className="grid auto-cols-[43%] grid-flow-col gap-3 overflow-x-auto overscroll-x-contain px-5 pt-2 pb-3 scroll-px-5 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:auto-cols-[28%] sm:px-0 sm:scroll-px-0 md:auto-cols-[21%] lg:auto-cols-[calc((100%-48px)/5)]"
      >
        {brands.map((item) => (
          <Link
            key={item.id}
            href={`/brand/${item.slug}`}
            className="grid min-h-20 min-w-0 snap-start place-items-center rounded-xl border border-slate-200/80 bg-white px-4 py-3 font-display text-lg font-extrabold tracking-tight text-neutral-700 shadow-xs transition-all hover:-translate-y-0.5 hover:border-brand hover:text-brand hover:shadow-md sm:min-h-24 sm:text-xl"
          >
            {item.logoUrl ? (
              <Photo
                src={item.logoUrl}
                alt={item.name}
                className="h-10 w-28 object-contain sm:h-12 sm:w-36"
              />
            ) : (
              item.name.toUpperCase()
            )}
          </Link>
        ))}
      </div>
    </section>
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

  const slideStep = (direction: -1 | 1) => {
    const row = track.current
    if (!row) return
    const maxScroll = row.scrollWidth - row.clientWidth
    if (maxScroll < 2) return
    const firstCard = row.firstElementChild as HTMLElement | null
    const step = firstCard ? firstCard.offsetWidth + 12 : Math.round(row.clientWidth * 0.25)

    if (direction === 1) {
      if (row.scrollLeft >= maxScroll - 4) {
        row.scrollTo({ left: 0, behavior: 'smooth' })
      } else {
        row.scrollTo({ left: Math.min(maxScroll, row.scrollLeft + step), behavior: 'smooth' })
      }
    } else if (row.scrollLeft <= 4) {
      row.scrollTo({ left: maxScroll, behavior: 'smooth' })
    } else {
      row.scrollTo({ left: Math.max(0, row.scrollLeft - step), behavior: 'smooth' })
    }
  }

  useEffect(() => {
    if (paused) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const timer = window.setInterval(() => {
      if (reducedMotion.matches || document.hidden) return
      slideStep(1)
    }, 2600)
    return () => window.clearInterval(timer)
  }, [paused])

  const shelfCards = useMemo(() => {
    return categories
      .filter((cat) => cat.parentId === null)
      .map((cat) => {
        const matching = products.filter((p) => matchesFilterCategory(p, cat.name))
        const rep = matching[0] || null
        return {
          id: cat.id,
          name: cat.name,
          slug: cat.slug,
          imageUrl: cat.imageUrl?.trim() || null,
          product: rep,
        }
      })
  }, [categories, products])

  return (
    <section
      aria-labelledby="categories-heading"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="w-full sm:mx-auto sm:w-[calc(100%-64px)] sm:max-w-7xl lg:w-[calc(100%-112px)]"
    >
      <div className="px-5 sm:px-0">
        <ShelfHeading id="categories-heading" index="Find your finish" title="Shop by Category">
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous categories"
              onClick={() => slideStep(-1)}
              className="inline-flex size-9 items-center justify-center rounded-full border border-slate-200 bg-white text-ink shadow-xs transition-colors hover:border-brand hover:text-brand"
            >
              <Icon name="arrowLeft" size={15} />
            </button>
            <button
              type="button"
              aria-label="Next categories"
              onClick={() => slideStep(1)}
              className="inline-flex size-9 items-center justify-center rounded-full border border-slate-200 bg-white text-ink shadow-xs transition-colors hover:border-brand hover:text-brand"
            >
              <Icon name="arrow" size={15} />
            </button>
          </div>
        </ShelfHeading>
      </div>
      <div
        ref={track}
        className="grid auto-cols-[43%] grid-flow-col gap-3 overflow-x-auto overscroll-x-contain px-5 pt-2 pb-3 scroll-px-5 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:auto-cols-[28%] sm:px-0 sm:scroll-px-0 md:auto-cols-[21%] lg:auto-cols-[calc((100%-48px)/5)]"
      >
        {shelfCards.map((item) => (
          <Link
            key={item.id}
            href={`/category/${item.slug}`}
            className="group flex min-w-0 snap-start flex-col items-center gap-2.5"
          >
            <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl bg-[#e5e7eb] p-4 shadow-xs transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_14px_30px_rgba(16,27,42,0.12)] sm:p-5">
              {item.imageUrl ? (
                <Photo
                  src={item.imageUrl}
                  alt={item.name}
                  className="size-full object-contain transition-transform duration-300 group-hover:scale-105"
                />
              ) : item.product ? (
                <ProductPhoto
                  product={item.product}
                  className="size-full transition-transform duration-300 group-hover:scale-105"
                />
              ) : null}
            </div>
            <h3 className="line-clamp-2 w-full px-1 text-center font-sans text-[13px] leading-snug font-normal tracking-tight text-ink transition-colors group-hover:text-brand sm:text-sm">
              {item.name}
            </h3>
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
  const { settings, setSettings, updateBag, savedIds, toggleSaved, setPanel, money } = useStore()
  const activeSettings = initialSettings ?? settings

  useEffect(() => {
    if (initialSettings) {
      setSettings(initialSettings)
    }
  }, [initialSettings, setSettings])
  const bestSellersTrack = useRef<HTMLOListElement>(null)

  function scrollBestSellers(direction: -1 | 1) {
    const track = bestSellersTrack.current
    if (!track) return
    const maxScroll = track.scrollWidth - track.clientWidth
    if (maxScroll < 2) return
    const firstCard = track.firstElementChild as HTMLElement | null
    const step = firstCard ? firstCard.offsetWidth + 12 : Math.round(track.clientWidth / 2)

    if (direction === 1) {
      if (track.scrollLeft >= maxScroll - 4) {
        track.scrollTo({ left: 0, behavior: 'smooth' })
      } else {
        track.scrollTo({ left: Math.min(maxScroll, track.scrollLeft + step), behavior: 'smooth' })
      }
    } else if (track.scrollLeft <= 4) {
      track.scrollTo({ left: maxScroll, behavior: 'smooth' })
    } else {
      track.scrollTo({ left: Math.max(0, track.scrollLeft - step), behavior: 'smooth' })
    }
  }

  const heroFeaturedProducts = useMemo(() => {
    return products.slice(0, 6)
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

  const heroSlides = useMemo(() => {
    if (activeSettings.heroBanners && activeSettings.heroBanners.length > 0) {
      return activeSettings.heroBanners
    }
    const desktopUrls = (activeSettings.heroImageUrl || '')
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean)
    const mobileUrls = (activeSettings.heroMobileImageUrl || '')
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean)
    const count = Math.max(1, desktopUrls.length, mobileUrls.length)
    const fallbackDesktop = desktopUrls[0] || activeSettings.heroImageUrl
    return Array.from({ length: count }, (_, idx) => ({
      id: `hero-${idx + 1}`,
      eyebrow: activeSettings.heroEyebrow,
      title: activeSettings.heroTitle,
      subtitle: activeSettings.heroSubtitle,
      desktopImageUrl: desktopUrls[idx] || fallbackDesktop,
      mobileImageUrl: mobileUrls[idx] || null,
      categorySlug: null as string | null,
    }))
  }, [
    activeSettings.heroBanners,
    activeSettings.heroEyebrow,
    activeSettings.heroTitle,
    activeSettings.heroSubtitle,
    activeSettings.heroImageUrl,
    activeSettings.heroMobileImageUrl,
  ])

  const [heroSlideIndex, setHeroSlideIndex] = useState(0)

  const offerSlides = useMemo(
    () => parseOfferSlides(activeSettings),
    [
      activeSettings.offerImageUrl,
      activeSettings.offerMobileImageUrl,
      activeSettings.offerProductSlug,
    ]
  )
  const [offerSlideIndex, setOfferSlideIndex] = useState(0)
  const offerTouchStartXRef = useRef<number | null>(null)

  useEffect(() => {
    if (offerSlideIndex >= offerSlides.length) {
      setOfferSlideIndex(0)
    }
  }, [offerSlideIndex, offerSlides.length])

  useEffect(() => {
    if (offerSlides.length <= 1) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reducedMotion.matches) return
    const timer = window.setInterval(() => {
      if (document.hidden) return
      setOfferSlideIndex((idx) => (idx + 1) % offerSlides.length)
    }, 5500)
    return () => window.clearInterval(timer)
  }, [offerSlides.length])

  function stepOfferSlide(delta: -1 | 1) {
    if (offerSlides.length <= 1) return
    setOfferSlideIndex((idx) => (idx + delta + offerSlides.length) % offerSlides.length)
  }

  useEffect(() => {
    if (heroSlideIndex >= heroSlides.length) {
      setHeroSlideIndex(0)
    }
  }, [heroSlideIndex, heroSlides.length])

  useEffect(() => {
    if (heroSlides.length <= 1) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reducedMotion.matches) return
    const timer = window.setInterval(() => {
      if (document.hidden) return
      setHeroSlideIndex((idx) => (idx + 1) % heroSlides.length)
    }, 4500)
    return () => window.clearInterval(timer)
  }, [heroSlides.length])

  const activeHeroSlide = heroSlides[heroSlideIndex] || heroSlides[0]
  const heroTouchStartX = useRef<number | null>(null)

  function stepHeroSlide(direction: -1 | 1) {
    if (heroSlides.length <= 1) return
    setHeroSlideIndex((idx) => (idx + direction + heroSlides.length) % heroSlides.length)
  }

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

  const catalogProducts = useMemo(() => products.slice(0, 10), [products])

  function jump(id: string) {
    setPanel(null)
    requestAnimationFrame(() => {
      document.getElementById(`${id}-heading`)?.focus({ preventScroll: true })
      document.getElementById(id)?.scrollIntoView()
    })
  }

  function shop() {
    jump('catalog')
  }

  function renderProductCard(product: Product) {
    const badge =
      product.packCount && product.packCount > 1 ? `${product.packCount} PACK` : null

    return <ProductCard key={product.id} product={product} badge={badge} />
  }

  return (
    <SiteShell
      products={products}
      categories={categories}
      activeCategory={initialCategory}
      onSelectCategory={() => shop()}
      onJumpSection={jump}
    >
      {/* Hero */}
      <div className="pt-2 sm:pt-4 lg:pt-6">
      <section
        aria-labelledby="hero-heading"
        onTouchStart={(e) => {
          heroTouchStartX.current = e.touches[0]?.clientX ?? null
        }}
        onTouchEnd={(e) => {
          if (heroTouchStartX.current === null || heroSlides.length <= 1) return
          const endX = e.changedTouches[0]?.clientX ?? heroTouchStartX.current
          const deltaX = endX - heroTouchStartX.current
          heroTouchStartX.current = null
          if (Math.abs(deltaX) > 40) {
            stepHeroSlide(deltaX < 0 ? 1 : -1)
          }
        }}
        className="relative isolate mx-auto flex aspect-[16/10] min-h-[210px] w-[calc(100%-16px)] max-w-7xl touch-pan-y items-end overflow-hidden rounded-lg bg-white text-white sm:aspect-auto sm:min-h-[440px] sm:w-[calc(100%-64px)] sm:items-center sm:bg-[#110708] lg:min-h-[470px] lg:w-[calc(100%-112px)] lg:rounded-3xl"
      >
        <div
          className="absolute inset-0 z-0 flex h-full w-full transition-transform duration-500 ease-out sm:hidden"
          style={{ transform: `translateX(-${heroSlideIndex * 100}%)` }}
        >
          {heroSlides.map((slide, idx) => (
            <Photo
              key={`mobile-hero-${slide.id}-${idx}`}
              src={slide.mobileImageUrl || slide.desktopImageUrl}
              alt={slide.title || ''}
              className="h-full w-full shrink-0 object-cover object-center"
            />
          ))}
        </div>
        <div
          className="absolute inset-0 z-0 hidden h-full w-full transition-transform duration-500 ease-out sm:flex"
          style={{ transform: `translateX(-${heroSlideIndex * 100}%)` }}
        >
          {heroSlides.map((slide, idx) => (
            <Photo
              key={`desktop-hero-${slide.id}-${idx}`}
              src={slide.desktopImageUrl}
              alt={slide.title || ''}
              className="h-full w-full shrink-0 object-cover object-[55%_center]"
            />
          ))}
        </div>
        {heroSlides.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous hero banner"
              onClick={() => stepHeroSlide(-1)}
              className="absolute top-1/2 left-4 z-30 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-transparent text-white transition-all hover:bg-black/55 hover:backdrop-blur-xs sm:inline-flex"
            >
              <span className="inline-flex rotate-90">
                <Icon name="chevron" size={22} />
              </span>
            </button>
            <button
              type="button"
              aria-label="Next hero banner"
              onClick={() => stepHeroSlide(1)}
              className="absolute top-1/2 right-4 z-30 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-transparent text-white transition-all hover:bg-black/55 hover:backdrop-blur-xs sm:inline-flex"
            >
              <span className="inline-flex -rotate-90">
                <Icon name="chevron" size={22} />
              </span>
            </button>
            <div
              role="tablist"
              aria-label="Hero banner slides"
              className="absolute bottom-2.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 sm:bottom-4"
            >
              {heroSlides.map((slide, idx) => (
                <button
                  key={`hero-slide-dot-${slide.id}-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={heroSlideIndex === idx}
                  aria-label={`Show hero banner ${idx + 1}`}
                  onClick={() => setHeroSlideIndex(idx)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    heroSlideIndex === idx ? 'w-5 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/80'
                  }`}
                />
              ))}
            </div>
          </>
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 hidden bg-[linear-gradient(90deg,rgba(0,0,0,0.75)_0%,rgba(0,0,0,0.45)_38%,rgba(0,0,0,0.12)_62%,transparent_82%)] sm:block"
        />
        <div
          key={`hero-copy-${activeHeroSlide.id}-${heroSlideIndex}`}
          className="sr-only sm:not-sr-only relative z-20 w-full px-6 pt-20 pb-8 sm:block sm:px-10 sm:py-12 lg:px-[52px]"
        >
          <p
            style={{ animationDelay: '0ms' }}
            className="hero-slide-in-left mb-3 flex items-center gap-2.5 text-[11px] font-semibold tracking-[.19em] uppercase"
          >
            {activeHeroSlide.eyebrow}
          </p>
          <h1
            id="hero-heading"
            style={{ animationDelay: '140ms' }}
            className="hero-slide-in-left font-display text-[clamp(2rem,3.8vw,3.5rem)] leading-[1.02] font-bold tracking-[-0.03em]"
          >
            {activeHeroSlide.title.split(' ').slice(0, 2).join(' ')}
            <br />
            {activeHeroSlide.title.split(' ').slice(2).join(' ') || ''}
          </h1>
          <p
            style={{ animationDelay: '280ms' }}
            className="hero-slide-in-left mt-3.5 max-w-[34ch] text-sm leading-relaxed text-neutral-200"
          >
            {activeHeroSlide.subtitle}
          </p>
          <Link
            href={
              activeHeroSlide.categorySlug
                ? `/shop?category=${encodeURIComponent(activeHeroSlide.categorySlug)}`
                : '/shop'
            }
            style={{ animationDelay: '420ms' }}
            className={`${LIGHT_BTN} hero-slide-in-left mt-5`}
          >
            Shop the collection <Icon name="arrow" size={17} />
          </Link>
        </div>

        <Link
          href={
            activeHeroSlide.categorySlug
              ? `/shop?category=${encodeURIComponent(activeHeroSlide.categorySlug)}`
              : '/shop'
          }
          className={`absolute left-1/2 z-20 inline-flex h-7 w-fit -translate-x-1/2 items-center justify-center rounded-lg bg-white px-3.5 text-[11px] font-semibold text-ink shadow-md transition-all duration-200 hover:bg-neutral-200 active:translate-y-px sm:hidden ${
            heroSlides.length > 1 ? 'bottom-7' : 'bottom-3'
          }`}
        >
          Shop Now
        </Link>
      </section>
      </div>

      {/* Shop by Brand */}
      <RevealOnScroll>
        <BrandShelf brands={brands} />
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
          <Link
            href="/new-arrivals"
            className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold tracking-wider text-brand uppercase transition-colors hover:underline sm:min-h-10 sm:gap-2 sm:rounded-lg sm:border sm:border-ink sm:bg-white sm:px-4 sm:text-ink sm:no-underline sm:hover:bg-ink sm:hover:text-white sm:hover:no-underline"
          >
            View More <Icon name="arrow" size={14} />
          </Link>
        </ShelfHeading>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:gap-5">
          {arrivals.map((product) => renderProductCard(product))}
        </div>
      </section>
      </RevealOnScroll>

      {/* 02 Best Sellers */}
      <RevealOnScroll>
      <section
        id="best-sellers"
        aria-labelledby="best-sellers-heading"
        className={`${SHELL} scroll-mt-20 py-8 lg:py-10`}
      >
        <ShelfHeading id="best-sellers-heading" index="02 / The edit" title="Best Sellers">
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
        </ShelfHeading>
        <ol
          ref={bestSellersTrack}
          className="grid auto-cols-[calc((100%-12px)/2)] grid-flow-col gap-3 overflow-x-auto overscroll-x-contain snap-x snap-mandatory pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:grid-flow-row md:grid-cols-2 md:overflow-visible md:pb-0 md:snap-none lg:gap-5"
        >
          {bestSellers.map((product) => {
            const isSaved = savedIds.includes(product.id)
            const savingsPercent =
              product.compareAtPrice && product.compareAtPrice > product.price
                ? Math.round(
                    ((product.compareAtPrice - product.price) / product.compareAtPrice) * 100
                  )
                : 0
            return (
              <li
                key={product.id}
                className="flex min-w-0 snap-start flex-col overflow-hidden rounded-xl border border-slate-200 bg-white p-2.5 transition-all duration-300 ease-out hover:scale-[1.02] hover:shadow-md md:grid md:grid-cols-[38%_minmax(0,1fr)] md:p-0"
              >
                <div className="relative">
                  <Link
                    href={`/products/${product.slug}`}
                    aria-label={`View ${product.name} details`}
                    className="group relative block w-full overflow-hidden focus-visible:-outline-offset-2 md:h-full md:min-h-48 lg:min-h-56"
                  >
                    <ProductPhoto
                      product={product}
                      className="aspect-square w-full md:absolute md:inset-0 md:aspect-auto md:h-full"
                    />
                  </Link>
                  {savingsPercent > 0 && (
                    <span className="pointer-events-none absolute top-1.5 left-1.5 z-10 rounded bg-orange-500 px-1.5 py-0.5 text-[9px] leading-tight font-bold tracking-wide text-white uppercase sm:top-2.5 sm:left-2.5 sm:px-2 sm:text-[10px]">
                      SAVE {savingsPercent}%
                    </span>
                  )}
                  <div className="absolute top-1 right-1 z-10 sm:top-2 sm:right-2 md:hidden">
                    <button
                      type="button"
                      aria-label={`Save ${product.name}`}
                      aria-pressed={isSaved}
                      onClick={() => toggleSaved(product)}
                      className={`inline-flex size-8 shrink-0 items-center justify-center transition-colors hover:text-brand ${isSaved ? 'text-brand [&_svg]:fill-current' : ''}`}
                    >
                      <Icon name="heart" size={16} />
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
                      <span className="line-clamp-2 sm:line-clamp-none">{product.name}</span>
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
                      className="inline-flex size-11 shrink-0 items-center justify-center bg-brand text-white transition-colors hover:bg-navy disabled:cursor-not-allowed disabled:opacity-40"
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
      {(() => {
        if (offerSlides.length === 0) return null
        const safeOfferIdx = offerSlideIndex % offerSlides.length
        const activeOfferSlide = offerSlides[safeOfferIdx] || offerSlides[0]
        const offerHref = activeOfferSlide.productSlug
          ? `/products/${activeOfferSlide.productSlug}`
          : '/shop'
        const offerAlt = activeSettings.offerTitle
          ? `${activeSettings.storeName} — ${activeSettings.offerTitle}`
          : `${activeSettings.storeName} promotional offer`
        return (
          <section
            id="offers"
            aria-label="Promotional Offer Banner"
            onTouchStart={(e) => {
              offerTouchStartXRef.current = e.touches[0]?.clientX ?? null
            }}
            onTouchEnd={(e) => {
              if (offerTouchStartXRef.current === null || offerSlides.length <= 1) return
              const endX = e.changedTouches[0]?.clientX ?? offerTouchStartXRef.current
              const deltaX = endX - offerTouchStartXRef.current
              offerTouchStartXRef.current = null
              if (Math.abs(deltaX) > 40) {
                stepOfferSlide(deltaX < 0 ? 1 : -1)
              }
            }}
            className="relative isolate mx-auto my-8 min-h-[330px] w-[calc(100%-24px)] scroll-mt-20 overflow-hidden rounded-xl bg-white sm:my-10 sm:min-h-[300px] sm:w-[calc(100%-64px)] sm:max-w-7xl sm:rounded-2xl lg:my-14 lg:w-[calc(100%-112px)]"
          >
            <div
              className="flex h-[330px] w-full transition-transform duration-500 ease-out sm:hidden"
              style={{ transform: `translateX(-${safeOfferIdx * 100}%)` }}
            >
              {offerSlides.map((slide, idx) => (
                <Link
                  key={`offer-mobile-${idx}-${slide.desktopImageUrl}`}
                  href={slide.productSlug ? `/products/${slide.productSlug}` : '/shop'}
                  className="block h-full w-full shrink-0"
                  aria-label="Shop promotional offer"
                >
                  <Photo
                    src={slide.mobileImageUrl || slide.desktopImageUrl}
                    alt={offerAlt}
                    className="h-full w-full object-cover object-center"
                  />
                </Link>
              ))}
            </div>
            <div
              className="hidden h-[300px] w-full transition-transform duration-500 ease-out sm:flex"
              style={{ transform: `translateX(-${safeOfferIdx * 100}%)` }}
            >
              {offerSlides.map((slide, idx) => (
                <Link
                  key={`offer-desktop-${idx}-${slide.desktopImageUrl}`}
                  href={slide.productSlug ? `/products/${slide.productSlug}` : '/shop'}
                  className="block h-full w-full shrink-0"
                  aria-label="Shop promotional offer"
                >
                  <Photo
                    src={slide.desktopImageUrl}
                    alt={offerAlt}
                    className="h-full w-full object-cover object-center"
                  />
                </Link>
              ))}
            </div>
            {offerSlides.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous offer banner"
                  onClick={() => stepOfferSlide(-1)}
                  className="absolute top-1/2 left-4 z-30 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white transition-all hover:bg-black/55 sm:inline-flex"
                >
                  <span className="inline-flex rotate-90">
                    <Icon name="chevron" size={20} />
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="Next offer banner"
                  onClick={() => stepOfferSlide(1)}
                  className="absolute top-1/2 right-4 z-30 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white transition-all hover:bg-black/55 sm:inline-flex"
                >
                  <span className="inline-flex -rotate-90">
                    <Icon name="chevron" size={20} />
                  </span>
                </button>
                <div
                  role="tablist"
                  aria-label="Offer banner slides"
                  className="absolute bottom-2.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 sm:bottom-4"
                >
                  {offerSlides.map((_, idx) => (
                    <button
                      key={`offer-dot-${idx}`}
                      type="button"
                      role="tab"
                      aria-selected={safeOfferIdx === idx}
                      aria-label={`Show offer banner ${idx + 1}`}
                      onClick={() => setOfferSlideIndex(idx)}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        safeOfferIdx === idx
                          ? 'w-5 bg-white'
                          : 'w-1.5 bg-white/55 hover:bg-white/80'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
            <Link
              href={offerHref}
              className="absolute bottom-3 left-1/2 z-20 inline-flex h-7 w-fit -translate-x-1/2 items-center justify-center rounded-lg bg-white px-3.5 text-[11px] font-semibold text-ink shadow-md transition-all duration-200 hover:bg-neutral-200 active:translate-y-px sm:right-6 sm:bottom-6 sm:left-auto sm:h-9 sm:translate-x-0 sm:px-5 sm:text-xs"
            >
              Shop Now
            </Link>
          </section>
        )
      })()}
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
            {catalogProducts.length} {catalogProducts.length === 1 ? 'product' : 'products'}
          </p>
        </ShelfHeading>

        <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-5">
          {catalogProducts.map((product) => renderProductCard(product))}
        </div>

        <div className="mt-8 flex justify-center">
          <Link
            href="/shop"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-ink bg-white px-6 text-xs font-bold tracking-wider text-ink uppercase transition-colors hover:bg-ink hover:text-white"
          >
            View All <Icon name="arrow" size={14} />
          </Link>
        </div>
      </section>
      </RevealOnScroll>
    </SiteShell>
  )
}

