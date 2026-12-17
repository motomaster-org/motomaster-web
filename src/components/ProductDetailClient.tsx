'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { Category, Product } from '@/types/store'
import { toOptimizedProductWebpUrl } from '@/lib/media-url'
import { Icon } from './Icons'
import { Photo, ProductPhoto } from './ProductVisuals'
import { RevealOnScroll } from './RevealOnScroll'
import { DARK_BTN, ICON_BTN, SHELL, SiteShell } from './SiteHeaderFooter'
import { useStore } from './StoreContext'

type DetailTab = 'specs' | 'usage' | 'shipping'

function getCorrectionStage(cutLevel: number | null, categoryName: string): string {
  if (cutLevel != null) {
    if (cutLevel >= 8) return 'Stage 1 — Heavy Cut Correction'
    if (cutLevel >= 4) return 'Stage 2 — Defect Refinement'
    return 'Stage 3 — Ultra-Finishing & Gloss'
  }
  return categoryName === 'Compounds'
    ? 'Paint Correction Compound'
    : 'Surface Finishing Polish'
}

function getPadGuidance(cutLevel: number | null, categoryName: string): string {
  if (cutLevel != null && cutLevel >= 8) {
    return 'Coarse Blue Foam, Wool, or Microfiber Cutting Pad (Dual-Action or Rotary)'
  }
  if (cutLevel != null && cutLevel >= 4) {
    return 'Fine Yellow Foam or Medium Polishing Pad (Dual-Action)'
  }
  if (categoryName === 'Polishes' || (cutLevel != null && cutLevel <= 3)) {
    return 'Ultra-Soft White or Black Finishing Foam Pad'
  }
  return 'Compatible Dual-Action Foam or Microfiber Pad'
}

export function ProductDetailClient({
  product,
  variants,
  related,
  allProducts,
  categories,
}: {
  product: Product
  variants: Product[]
  related: Product[]
  allProducts: Product[]
  categories: Category[]
}) {
  const router = useRouter()
  const { settings, updateBag, savedIds, toggleSaved, setPanel, money } = useStore()
  const [qty, setQty] = useState(1)
  const [activeImage, setActiveImage] = useState(product.primaryImageUrl)
  const [activeTab, setActiveTab] = useState<DetailTab>('specs')

  const isSaved = savedIds.includes(product.id)
  const gallery =
    product.galleryUrls.length > 0 ? product.galleryUrls : [product.primaryImageUrl]

  const lineTotal = product.price * qty
  const qualifiesFreeShipping = lineTotal >= settings.freeShippingThreshold
  const savingsPercent =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0

  const stageLabel = getCorrectionStage(product.cutLevel, product.categoryName)
  const padGuidance = getPadGuidance(product.cutLevel, product.categoryName)

  function handleBuyNow() {
    updateBag(product, qty)
    router.push('/checkout')
  }

  return (
    <SiteShell products={allProducts} categories={categories}>
      <div className={`${SHELL} py-5 pb-24 md:pb-12 lg:py-10`}>
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-5 flex flex-wrap items-center gap-2 text-xs text-neutral-600 sm:mb-7 sm:text-sm"
        >
          <Link href="/" className="hover:text-brand hover:underline">
            Home
          </Link>
          <span>/</span>
          <Link
            href={`/?category=${encodeURIComponent(product.categoryName)}#catalog`}
            className="hover:text-brand hover:underline"
          >
            {product.categoryName}
          </Link>
          <span>/</span>
          <span className="font-semibold text-ink">{product.name}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left: Product Gallery */}
          <div className="animate-fade-up space-y-3 lg:col-span-6 xl:col-span-7">
            <div
              className={`relative overflow-hidden border border-slate-200 bg-[#f3f4f6] ${
                activeImage.startsWith('/assets/') || (product.packCount && product.packCount > 1)
                  ? 'p-8 sm:p-12 lg:p-16'
                  : ''
              }`}
            >
              {product.packCount && product.packCount > 1 ? (
                <ProductPhoto product={product} className="aspect-square w-full" />
              ) : (
                <Photo
                  src={toOptimizedProductWebpUrl(activeImage, 1200)}
                  alt={`${product.brandName} ${product.name}`}
                  className={`aspect-square w-full ${
                    activeImage.startsWith('/assets/') ? 'object-contain' : 'object-cover'
                  }`}
                />
              )}

              <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 sm:top-4 sm:left-4">
                {product.isNewArrival && (
                  <span className="bg-white px-2.5 py-1 text-xs font-bold tracking-wider text-brand uppercase shadow-xs">
                    NEW
                  </span>
                )}
                {product.packCount && product.packCount > 1 && (
                  <span className="bg-ink px-2.5 py-1 text-xs font-bold tracking-wider text-white uppercase">
                    {product.packCount} PACK
                  </span>
                )}
                {savingsPercent > 0 && (
                  <span className="bg-brand px-2.5 py-1 text-xs font-bold tracking-wider text-white uppercase">
                    SAVE {savingsPercent}%
                  </span>
                )}
              </div>

              <button
                type="button"
                aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                aria-pressed={isSaved}
                onClick={() => toggleSaved(product)}
                className={`${ICON_BTN} absolute top-3 right-3 border border-slate-200 bg-white/95 sm:top-4 sm:right-4 ${
                  isSaved ? 'text-brand [&_svg]:fill-current' : ''
                }`}
              >
                <Icon name="heart" size={19} />
              </button>
            </div>

            {gallery.length > 1 && !product.packCount && (
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                {gallery.map((url, idx) => (
                  <button
                    key={`${url}-${idx}`}
                    type="button"
                    onClick={() => setActiveImage(url)}
                    className={`border bg-[#f3f4f6] p-2 transition-colors ${
                      activeImage === url ? 'border-brand' : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <Photo
                      src={toOptimizedProductWebpUrl(url, 400)}
                      alt=""
                      className="aspect-square w-full object-contain"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Quick Value Bar below image on Desktop */}
            <div className="hidden grid-cols-3 gap-2 border border-slate-200 bg-[#f8fafc] p-4 text-xs sm:grid">
              <div>
                <p className="font-bold text-ink uppercase">Stage</p>
                <p className="mt-0.5 text-neutral-600">{stageLabel}</p>
              </div>
              <div>
                <p className="font-bold text-ink uppercase">Volume</p>
                <p className="mt-0.5 text-neutral-600">{product.volumeLabel}</p>
              </div>
              <div>
                <p className="font-bold text-ink uppercase">Dispatch</p>
                <p className="mt-0.5 text-neutral-600">Ships within 24–48 hrs</p>
              </div>
            </div>
          </div>

          {/* Right: Purchase & Spec Column */}
          <div
            style={{ animationDelay: '80ms' }}
            className="animate-fade-up flex flex-col lg:col-span-6 xl:col-span-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold tracking-[.17em] text-brand uppercase">
                {product.brandName} · {product.categoryName}
              </p>
              <span className="font-mono text-xs text-neutral-500">SKU: {product.sku}</span>
            </div>

            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              {product.name}
            </h1>
            <p className="mt-1 text-base text-neutral-600">{product.subtitle}</p>

            {/* Price & Stock */}
            <div className="mt-5 flex flex-wrap items-baseline gap-3 border-y border-slate-200 py-4">
              <span className="font-display text-3xl font-bold">{money(product.price)}</span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <span className="text-base text-neutral-500 line-through">
                  {money(product.compareAtPrice)}
                </span>
              )}
              <span
                className={`ml-auto px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${
                  product.stockQty > 0
                    ? product.stockQty <= 5
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-emerald-50 text-emerald-800'
                    : 'bg-red-100 text-red-800'
                }`}
              >
                {product.stockQty > 0
                  ? product.stockQty <= 5
                    ? `Only ${product.stockQty} left`
                    : 'In stock · Ready to ship'
                  : 'Out of stock'}
              </span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-neutral-700 sm:text-base">
              {product.description}
            </p>

            {/* Pack / Variant Switcher */}
            {variants.length > 1 && (
              <div className="mt-6">
                <p className="mb-2 text-xs font-bold tracking-widest text-neutral-600 uppercase">
                  Select Pack Size
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {variants.map((variant) => {
                    const isCurrent = variant.id === product.id
                    const label = variant.packCount
                      ? `${variant.packCount === 2 ? 'Duo' : 'Trio'} (${variant.packCount}×)`
                      : 'Single (1×)'
                    return (
                      <Link
                        key={variant.id}
                        href={`/products/${variant.slug}`}
                        className={`border p-2.5 text-left transition-colors ${
                          isCurrent
                            ? 'border-ink bg-ink text-white'
                            : 'border-slate-300 bg-white text-ink hover:border-brand'
                        }`}
                      >
                        <span className="block text-xs font-bold">{label}</span>
                        <span
                          className={`mt-0.5 block text-xs ${
                            isCurrent ? 'text-slate-200' : 'text-neutral-600'
                          }`}
                        >
                          {money(variant.price)}
                        </span>
                      </Link>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Cut & Gloss Performance Bars */}
            {(product.cutLevel != null || product.glossLevel != null) && (
              <div className="mt-6 space-y-3 border border-slate-200 bg-[#f8fafc] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-wider text-ink uppercase">
                    Correction Performance
                  </span>
                  <span className="text-xs font-semibold text-brand">{stageLabel}</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {product.cutLevel != null && (
                    <div>
                      <div className="mb-1.5 flex justify-between text-xs font-semibold">
                        <span>Cut Power</span>
                        <span>{product.cutLevel}/10</span>
                      </div>
                      <div className="grid grid-cols-10 gap-0.5">
                        {Array.from({ length: 10 }, (_, idx) => (
                          <span
                            key={idx}
                            className={`h-2 ${
                              idx < product.cutLevel! ? 'bg-brand' : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                  {product.glossLevel != null && (
                    <div>
                      <div className="mb-1.5 flex justify-between text-xs font-semibold">
                        <span>Gloss Clarity</span>
                        <span>{product.glossLevel}/10</span>
                      </div>
                      <div className="grid grid-cols-10 gap-0.5">
                        {Array.from({ length: 10 }, (_, idx) => (
                          <span
                            key={idx}
                            className={`h-2 ${
                              idx < product.glossLevel! ? 'bg-ink' : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Shipping Qualification Indicator */}
            <div className="mt-5 flex items-center gap-2.5 border border-slate-200 bg-[#f4f6f9] px-3.5 py-2.5 text-xs text-neutral-700">
              <span className="text-brand">
                <Icon name="box" size={16} />
              </span>
              <span>
                {qualifiesFreeShipping ? (
                  <strong className="text-ink">Qualifies for complimentary shipping.</strong>
                ) : (
                  <>
                    Add{' '}
                    <strong className="text-ink">
                      {money(settings.freeShippingThreshold - lineTotal)}
                    </strong>{' '}
                    more for complimentary shipping.
                  </>
                )}
              </span>
            </div>

            {/* Quantity & Action Buttons */}
            <div className="mt-5 space-y-2.5">
              <div className="flex gap-2">
                <div className="inline-flex items-center border border-neutral-300 bg-white">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className={ICON_BTN}
                  >
                    <Icon name="minus" size={16} />
                  </button>
                  <span className="min-w-9 text-center text-sm font-bold">{qty}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQty((q) => Math.min(Math.max(1, product.stockQty), q + 1))}
                    className={ICON_BTN}
                  >
                    <Icon name="plus" size={16} />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={product.stockQty <= 0}
                  onClick={() => {
                    updateBag(product, qty)
                    setPanel('bag')
                  }}
                  className={`${DARK_BTN} flex-1`}
                >
                  {product.stockQty > 0 ? (
                    <>
                      Add to bag · {money(lineTotal)} <Icon name="arrow" size={17} />
                    </>
                  ) : (
                    'Out of stock'
                  )}
                </button>
              </div>

              {product.stockQty > 0 && (
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="flex min-h-12 w-full items-center justify-center gap-2 border border-brand bg-brand text-sm font-semibold text-white transition-colors hover:bg-navy"
                >
                  <Icon name="shield" size={16} /> Buy Now — Guest or Account Checkout
                </button>
              )}
            </div>

            {/* Technical Tabs */}
            <div className="mt-7 border-t border-slate-200 pt-5">
              <div role="tablist" aria-label="Product specifications" className="flex border-b border-slate-200">
                {(
                  [
                    ['specs', 'Specifications'],
                    ['usage', 'How to Use'],
                    ['shipping', 'Shipping'],
                  ] as Array<[DetailTab, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === key}
                    onClick={() => setActiveTab(key)}
                    className={`min-h-11 border-b-2 px-3.5 text-xs font-bold tracking-wider uppercase transition-colors ${
                      activeTab === key
                        ? 'border-brand text-brand'
                        : 'border-transparent text-neutral-600 hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {activeTab === 'specs' && (
                <dl key="specs" className="grid animate-fade-in grid-cols-1 gap-3 pt-4 text-sm sm:grid-cols-2">
                  <div className="border border-slate-200 bg-[#f8fafc] p-3">
                    <dt className="text-xs text-neutral-500 uppercase">Brand</dt>
                    <dd className="font-semibold">{product.brandName}</dd>
                  </div>
                  <div className="border border-slate-200 bg-[#f8fafc] p-3">
                    <dt className="text-xs text-neutral-500 uppercase">Volume / Pack</dt>
                    <dd className="font-semibold">{product.volumeLabel}</dd>
                  </div>
                  <div className="border border-slate-200 bg-[#f8fafc] p-3 sm:col-span-2">
                    <dt className="text-xs text-neutral-500 uppercase">Recommended Pad</dt>
                    <dd className="font-semibold">{padGuidance}</dd>
                  </div>
                  <div className="border border-slate-200 bg-[#f8fafc] p-3">
                    <dt className="text-xs text-neutral-500 uppercase">Correction Stage</dt>
                    <dd className="font-semibold">{stageLabel}</dd>
                  </div>
                  <div className="border border-slate-200 bg-[#f8fafc] p-3">
                    <dt className="text-xs text-neutral-500 uppercase">SKU</dt>
                    <dd className="font-mono text-xs font-semibold">{product.sku}</dd>
                  </div>
                </dl>
              )}

              {activeTab === 'usage' && (
                <div key="usage" className="animate-fade-in space-y-3 pt-4 text-sm leading-relaxed text-neutral-700">
                  <p>{product.howToUse}</p>
                  <p className="border-l-2 border-brand bg-[#f8fafc] p-3 text-xs text-neutral-700">
                    <strong>Studio tip:</strong> Always work on a cool, decontaminated panel away
                    from direct sunlight. Clean pad faces with compressed air or a pad brush after
                    every 1–2 sections.
                  </p>
                </div>
              )}

              {activeTab === 'shipping' && (
                <div key="shipping" className="animate-fade-in space-y-2.5 pt-4 text-sm leading-relaxed text-neutral-700">
                  <p>
                    Orders are packed securely to prevent leakage and dispatched within 24–48
                    business hours.
                  </p>
                  <p>
                    Complimentary shipping applies automatically on orders of{' '}
                    <strong>{money(settings.freeShippingThreshold)}+</strong>; standard shipping is{' '}
                    {money(settings.shippingFee)} below that threshold.
                  </p>
                  <p>
                    Both <strong>Guest Checkout</strong> and <strong>Registered Accounts</strong>{' '}
                    receive live order tracking links via Brevo email.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <RevealOnScroll>
          <section className="mt-14 border-t border-slate-200 pt-10">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="mb-1 text-xs font-semibold tracking-[.17em] text-brand uppercase">
                  Complete the system
                </p>
                <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                  Pair With Your Correction Workflow
                </h2>
              </div>
              <Link href="/#catalog" className="text-sm font-semibold text-brand hover:underline">
                View full catalog →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:gap-5">
              {related.map((item) => {
                const itemSaved = savedIds.includes(item.id)
                return (
                  <article key={item.id} className="flex min-w-0 flex-col">
                    <div className="relative">
                      <Link
                        href={`/products/${item.slug}`}
                        className="block overflow-hidden border border-transparent bg-[#f3f4f6] transition-colors duration-200 hover:border-slate-300"
                      >
                        <ProductPhoto
                          product={item}
                          className="aspect-square w-full"
                        />
                      </Link>
                      <button
                        type="button"
                        aria-label={`Save ${item.name}`}
                        aria-pressed={itemSaved}
                        onClick={() => toggleSaved(item)}
                        className={`${ICON_BTN} absolute top-1 right-1 bg-white/90 sm:top-2 sm:right-2 ${
                          itemSaved ? 'text-brand [&_svg]:fill-current' : ''
                        }`}
                      >
                        <Icon name="heart" size={19} />
                      </button>
                    </div>
                    <div className="flex flex-1 flex-col pt-3">
                      <p className="text-sm font-medium text-brand">{item.brandName}</p>
                      <h3>
                        <Link
                          href={`/products/${item.slug}`}
                          className="inline-flex min-h-11 items-center text-base leading-tight font-bold tracking-tight hover:text-brand sm:text-lg"
                        >
                          {item.name}
                        </Link>
                      </h3>
                      <p className="line-clamp-2 min-h-[2.45rem] text-sm leading-snug text-neutral-600">
                        {item.subtitle}
                      </p>
                      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                        <span className="text-sm font-bold sm:text-base">{money(item.price)}</span>
                        <button
                          type="button"
                          disabled={item.stockQty <= 0}
                          className={`${ICON_BTN} border border-neutral-300 hover:border-brand disabled:opacity-40`}
                          aria-label={`Add ${item.name} to bag`}
                          onClick={() => {
                            updateBag(item, 1)
                            setPanel('bag')
                          }}
                        >
                          <Icon name="plus" size={18} />
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
          </RevealOnScroll>
        )}
      </div>

      {/* Mobile Sticky Bottom Add-to-Bag Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur md:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-neutral-600">{product.brandName}</p>
            <p className="font-display text-base font-bold text-ink">{money(lineTotal)}</p>
          </div>
          <button
            type="button"
            disabled={product.stockQty <= 0}
            onClick={() => {
              updateBag(product, qty)
              setPanel('bag')
            }}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 bg-ink px-4 text-sm font-semibold text-white hover:bg-brand disabled:opacity-50"
          >
            {product.stockQty > 0 ? (
              <>
                Add to Bag ({qty}) <Icon name="arrow" size={16} />
              </>
            ) : (
              'Out of Stock'
            )}
          </button>
        </div>
      </div>
    </SiteShell>
  )
}
