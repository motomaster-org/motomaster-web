'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { Category, Product, ProductSizeVariant } from '@/types/store'
import { toOptimizedProductWebpUrl } from '@/lib/media-url'
import { Icon } from './Icons'
import { ProductCard } from './ProductCard'
import { Photo, ProductPhoto } from './ProductVisuals'
import { RevealOnScroll } from './RevealOnScroll'
import { DARK_BTN, ICON_BTN, SHELL, SiteShell } from './SiteHeaderFooter'
import { useStore } from './StoreContext'

type DetailTab = 'specs' | 'usage' | 'shipping'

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
  const [activeIndex, setActiveIndex] = useState(0)
  const [dragOffsetX, setDragOffsetX] = useState(0)
  const [touchStartX, setTouchStartX] = useState<number | null>(null)
  const [activeTab, setActiveTab] = useState<DetailTab>('specs')
  const sizeVariants = product.sizeVariants ?? []
  const [selectedVariantId, setSelectedVariantId] = useState<string>(sizeVariants[0]?.id ?? '')
  const activeVariant: ProductSizeVariant | null =
    sizeVariants.find((v) => v.id === selectedVariantId) ?? sizeVariants[0] ?? null

  const activePrice = activeVariant ? activeVariant.price : product.price
  const activeCompareAtPrice = activeVariant ? activeVariant.compareAtPrice : product.compareAtPrice
  const activeSku = activeVariant?.sku || product.sku
  const activeStockQty = activeVariant ? activeVariant.stockQty : product.stockQty
  const activeVolumeLabel = activeVariant?.sizeLabel || product.volumeLabel

  const isSaved = savedIds.includes(product.id)
  const gallery =
    product.galleryUrls.length > 0 ? product.galleryUrls : [product.primaryImageUrl]
  const safeIndex = Math.min(activeIndex, gallery.length - 1)

  function handleTouchStart(e: React.TouchEvent) {
    if (gallery.length <= 1) return
    setTouchStartX(e.touches[0].clientX)
    setDragOffsetX(0)
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (touchStartX === null) return
    setDragOffsetX(e.touches[0].clientX - touchStartX)
  }

  function handleTouchEnd() {
    if (touchStartX === null) return
    if (dragOffsetX < -40 && safeIndex < gallery.length - 1) {
      setActiveIndex(safeIndex + 1)
    } else if (dragOffsetX > 40 && safeIndex > 0) {
      setActiveIndex(safeIndex - 1)
    }
    setTouchStartX(null)
    setDragOffsetX(0)
  }

  const lineTotal = activePrice * qty
  const qualifiesFreeShipping =
    product.shippingType === 'non_weight_based' &&
    (!settings.nonWeightShippingEnabled || lineTotal >= settings.nonWeightFreeShippingThreshold)
  const savingsPercent =
    activeCompareAtPrice && activeCompareAtPrice > activePrice
      ? Math.round(((activeCompareAtPrice - activePrice) / activeCompareAtPrice) * 100)
      : 0

  function handleBuyNow() {
    updateBag(product, qty, activeVariant)
    router.push('/checkout')
  }

  return (
    <SiteShell products={allProducts} categories={categories}>
      <div className={`${SHELL} pt-0 pb-24 sm:py-6 md:pb-12 lg:py-10`}>
        <div className="grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-2 lg:gap-12">
          {/* Left: Product Gallery (thumbnails left on desktop, bottom on mobile) */}
          <div className="animate-fade-up min-w-0">
            <div className="flex flex-col gap-3 md:flex-row md:items-start">
              {/* Main Image (full width on mobile, swipeable with smooth slide animation) */}
              <div
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                className="relative -mx-4 aspect-square w-[calc(100%+32px)] flex-1 touch-pan-y overflow-hidden border-y border-slate-200 sm:mx-0 sm:w-full sm:rounded-xl sm:border"
              >
                {product.packCount && product.packCount > 1 ? (
                  <div className="size-full p-4 sm:p-6">
                    <ProductPhoto product={product} className="size-full" />
                  </div>
                ) : (
                  <div
                    className={`flex size-full ${
                      touchStartX === null ? 'transition-transform duration-350 ease-out' : ''
                    }`}
                    style={{
                      transform: `translateX(calc(-${safeIndex * 100}% + ${dragOffsetX}px))`,
                    }}
                  >
                    {gallery.map((url, idx) => (
                      <div key={`${url}-${idx}`} className="size-full shrink-0 p-4 sm:p-6">
                        <Photo
                          src={toOptimizedProductWebpUrl(url, 1200)}
                          alt={`${product.brandName} ${product.name}`}
                          className="size-full object-contain select-none"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 sm:top-4 sm:left-4">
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
                  className={`inline-flex size-9 items-center justify-center absolute top-3 right-3 sm:top-4 sm:right-4 transition-colors hover:text-brand ${
                    isSaved ? 'text-brand [&_svg]:fill-current' : ''
                  }`}
                >
                  <Icon name="heart" size={18} />
                </button>
              </div>

              {/* Secondary Thumbnails: bottom on mobile, left on desktop */}
              {gallery.length > 1 && !product.packCount && (
                <div className="grid grid-cols-4 gap-2 md:order-first md:w-20 md:shrink-0 md:grid-cols-1">
                  {gallery.map((url, idx) => (
                    <button
                      key={`${url}-${idx}`}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`rounded-lg p-1 transition-all ${
                        safeIndex === idx
                          ? 'ring-2 ring-brand'
                          : 'opacity-75 hover:opacity-100'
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
            </div>
          </div>

          {/* Right: Purchase & Spec Column */}
          <div
            style={{ animationDelay: '80ms' }}
            className="animate-fade-up flex min-w-0 flex-col"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold tracking-[.17em] text-brand uppercase">
                {product.brandName} · {product.categoryName}
              </p>
              <span className="font-mono text-xs text-neutral-500">SKU: {activeSku}</span>
            </div>

            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
              {product.name}
            </h1>
            <p className="mt-1 text-base text-neutral-600">{product.subtitle}</p>

            {/* Price & Stock */}
            <div className="mt-4 flex flex-wrap items-baseline gap-3 py-2">
              <span className="font-display text-3xl font-bold">{money(activePrice)}</span>
              {activeCompareAtPrice && activeCompareAtPrice > activePrice && (
                <span className="text-base text-neutral-500 line-through">
                  {money(activeCompareAtPrice)}
                </span>
              )}
              <span
                className={`ml-auto px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${
                  activeStockQty > 0
                    ? activeStockQty <= 5
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-emerald-50 text-emerald-800'
                    : 'bg-red-100 text-red-800'
                }`}
              >
                {activeStockQty > 0
                  ? activeStockQty <= 5
                    ? `Only ${activeStockQty} left`
                    : 'In stock · Ready to ship'
                  : 'Out of stock'}
              </span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-neutral-700 sm:text-base">
              {product.description}
            </p>

            {/* ml / Litre Sub-Variants */}
            {sizeVariants.length > 0 && (
              <div className="mt-5">
                <p className="mb-2 text-xs font-bold tracking-widest text-neutral-600 uppercase">
                  Select Size (ml / Litre)
                </p>
                <div className="flex flex-wrap gap-2">
                  {sizeVariants.map((sv) => {
                    const isSelected = activeVariant?.id === sv.id
                    return (
                      <button
                        key={sv.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariantId(sv.id)
                          setQty(1)
                        }}
                        className={`min-w-[104px] border px-3.5 py-2 text-left transition-colors ${
                          isSelected
                            ? 'border-brand bg-brand text-white'
                            : 'border-slate-300 bg-white text-ink hover:border-brand'
                        }`}
                      >
                        <span className="block text-xs font-bold">{sv.sizeLabel}</span>
                        <span
                          className={`mt-0.5 block text-xs ${
                            isSelected ? 'text-blue-100' : 'text-neutral-600'
                          }`}
                        >
                          {money(sv.price)}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Pack / Variant Switcher */}
            {variants.length > 1 && (
              <div className="mt-5">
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

            {/* Shipping Qualification Indicator */}
            <div className="mt-5 flex items-center gap-2.5 rounded-lg bg-[#f4f6f9] px-3.5 py-2.5 text-xs text-neutral-700">
              <span className="text-brand">
                <Icon name="box" size={16} />
              </span>
              <span>
                {product.shippingType === 'weight_based' ? (
                  <span>Shipping calculated by order weight at checkout. Dispatches in 24–48 hrs.</span>
                ) : qualifiesFreeShipping ? (
                  <strong className="text-ink">Qualifies for FREE standard shipping.</strong>
                ) : (
                  <>
                    Add{' '}
                    <strong className="text-ink">
                      {money(Math.max(0, settings.nonWeightFreeShippingThreshold - lineTotal))}
                    </strong>{' '}
                    more for FREE standard shipping.
                  </>
                )}
              </span>
            </div>

            {/* Quantity & Action Buttons (same line) */}
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="inline-flex w-fit items-center rounded-lg bg-[#f4f6f9]">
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
                  onClick={() => setQty((q) => Math.min(Math.max(1, activeStockQty), q + 1))}
                  className={ICON_BTN}
                >
                  <Icon name="plus" size={16} />
                </button>
              </div>

              <div className="grid flex-1 grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={activeStockQty <= 0}
                  onClick={() => {
                    updateBag(product, qty, activeVariant)
                    setPanel('bag')
                  }}
                  className={`${DARK_BTN} w-full px-3`}
                >
                  {activeStockQty > 0 ? 'Add to Cart' : 'Out of stock'}
                </button>

                {activeStockQty > 0 && (
                  <button
                    type="button"
                    onClick={handleBuyNow}
                    className="flex min-h-12 w-full items-center justify-center gap-2 border border-brand bg-brand px-3 text-sm font-semibold text-white transition-colors hover:bg-navy"
                  >
                    <Icon name="shield" size={16} /> Buy Now
                  </button>
                )}
              </div>
            </div>

            {/* Technical Tabs */}
            <div className="mt-7 pt-2">
              <div role="tablist" aria-label="Product specifications" className="flex gap-1">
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
                  <div className="bg-[#f8fafc] p-3">
                    <dt className="text-xs text-neutral-500 uppercase">Brand</dt>
                    <dd className="font-semibold">{product.brandName}</dd>
                  </div>
                  <div className="bg-[#f8fafc] p-3">
                    <dt className="text-xs text-neutral-500 uppercase">Volume / Pack</dt>
                    <dd className="font-semibold">{activeVolumeLabel}</dd>
                  </div>
                  <div className="bg-[#f8fafc] p-3">
                    <dt className="text-xs text-neutral-500 uppercase">Category</dt>
                    <dd className="font-semibold">{product.categoryName}</dd>
                  </div>
                  <div className="bg-[#f8fafc] p-3">
                    <dt className="text-xs text-neutral-500 uppercase">SKU</dt>
                    <dd className="font-mono text-xs font-semibold">{activeSku}</dd>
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
                  {product.shippingType === 'weight_based' ? (
                    <p>
                      Shipping for this item is calculated at checkout based on total order weight.
                    </p>
                  ) : (
                    <p>
                      {settings.nonWeightShippingEnabled ? (
                        <>
                          Complimentary shipping applies automatically on orders of{' '}
                          <strong>{money(settings.nonWeightFreeShippingThreshold)}+</strong>;
                          standard shipping is {money(settings.nonWeightFixedCharge)} below that
                          threshold.
                        </>
                      ) : (
                        'Complimentary standard shipping applies to this product.'
                      )}
                    </p>
                  )}
                  <p>
                    Both <strong>Guest Checkout</strong> and <strong>Registered Accounts</strong>{' '}
                    receive live order tracking links via email.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <RevealOnScroll>
          <section className="mt-14 pt-6">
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
              {related.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  badge={
                    item.packCount && item.packCount > 1 ? `${item.packCount} PACK` : null
                  }
                />
              ))}
            </div>
          </section>
          </RevealOnScroll>
        )}
      </div>

      {/* Mobile Sticky Bottom Add-to-Bag & Buy Now Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white px-4 py-2.5 md:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={activeStockQty <= 0}
            onClick={() => {
              updateBag(product, qty, activeVariant)
              setPanel('bag')
            }}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 border border-ink bg-white px-3 text-sm font-semibold text-ink hover:bg-neutral-100 disabled:opacity-50"
          >
            {activeStockQty > 0 ? 'Add to Bag' : 'Out of Stock'}
          </button>
          {activeStockQty > 0 && (
            <button
              type="button"
              onClick={handleBuyNow}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 bg-brand px-3 text-sm font-semibold text-white hover:bg-navy"
            >
              Buy Now <Icon name="arrow" size={15} />
            </button>
          )}
        </div>
      </div>
    </SiteShell>
  )
}
