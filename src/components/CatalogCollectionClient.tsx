'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import type { Brand, Category, Product } from '@/types/store'
import { Icon } from './Icons'
import { Photo, ProductPhoto } from './ProductVisuals'
import {
  ICON_BTN,
  matchesFilterCategory,
  SHELL,
  SiteShell,
} from './SiteHeaderFooter'
import { useStore } from './StoreContext'

export function CatalogCollectionClient({
  eyebrow,
  title,
  description,
  products,
  allProducts,
  brands,
  categories,
  initialCategory = 'All products',
  initialBrand = 'All brands',
  showCategoryPills = true,
  showBrandFilter = true,
  brandLogoUrl = null,
  badgeMode = 'default',
}: {
  eyebrow: string
  title: string
  description: string
  products: Product[]
  allProducts: Product[]
  brands: Brand[]
  categories: Category[]
  initialCategory?: string
  initialBrand?: string
  showCategoryPills?: boolean
  showBrandFilter?: boolean
  brandLogoUrl?: string | null
  badgeMode?: 'default' | 'new' | 'rank'
}) {
  const { updateBag, savedIds, toggleSaved, setPanel, money } = useStore()
  const [selectedCategory, setSelectedCategory] = useState(initialCategory)
  const [selectedBrand, setSelectedBrand] = useState(initialBrand)
  const [sort, setSort] = useState('featured')

  const categoryTabs = useMemo(
    () => ['All products', ...categories.map((c) => c.name)],
    [categories]
  )

  const visible = useMemo(() => {
    const list = products.filter(
      (product) =>
        (!showCategoryPills || matchesFilterCategory(product, selectedCategory)) &&
        (selectedBrand === 'All brands' || product.brandName === selectedBrand)
    )
    if (sort === 'low') list.sort((a, b) => a.price - b.price)
    if (sort === 'high') list.sort((a, b) => b.price - a.price)
    return list
  }, [products, showCategoryPills, selectedCategory, selectedBrand, sort])

  return (
    <SiteShell products={allProducts} categories={categories}>
      <div className={`${SHELL} py-7 pb-20 lg:py-11`}>
        <nav
          aria-label="Breadcrumb"
          className="mb-5 flex items-center gap-2 text-xs text-neutral-600 sm:text-sm"
        >
          <Link href="/" className="hover:text-brand hover:underline">
            Home
          </Link>
          <span>/</span>
          <span className="font-semibold text-ink">{title}</span>
        </nav>

        <div className="mb-6 flex animate-fade-up flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-6">
          <div>
            <p className="mb-2 text-xs font-semibold tracking-[.17em] text-brand uppercase">
              {eyebrow}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              {brandLogoUrl && (
                <Photo
                  src={brandLogoUrl}
                  alt={title}
                  className="h-12 w-28 border border-slate-200 bg-white object-contain p-1.5"
                />
              )}
              <h1 className="font-display text-[clamp(2.1rem,4vw,3.5rem)] leading-[1.05] font-bold tracking-[-.04em]">
                {title}
              </h1>
            </div>
            <p className="mt-2 max-w-[52ch] text-sm text-neutral-600 sm:text-base">
              {description}
            </p>
          </div>
          <p aria-live="polite" className="text-sm font-semibold text-neutral-600">
            {visible.length} {visible.length === 1 ? 'product' : 'products'}
          </p>
        </div>

        {/* Filter & Sort Toolbar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-3">
          {showCategoryPills ? (
            <div
              role="group"
              aria-label="Product categories"
              className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] sm:flex-wrap sm:gap-2"
            >
              {categoryTabs.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={selectedCategory === item}
                  onClick={() => setSelectedCategory(item)}
                  className={`min-h-10 shrink-0 px-3 text-xs font-semibold sm:text-sm ${
                    selectedCategory === item
                      ? 'bg-ink text-white'
                      : 'bg-[#f4f6f9] text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  {item === 'All products' ? 'All' : item}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/category/${cat.slug}`}
                  className="border border-slate-200 bg-[#f4f6f9] px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:border-brand hover:text-brand"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {showBrandFilter && (
              <label className="text-sm">
                <span className="sr-only">Filter by brand</span>
                <select
                  value={selectedBrand}
                  onChange={(event) => setSelectedBrand(event.target.value)}
                  className="min-h-10 cursor-pointer border border-slate-300 bg-white px-2.5 text-xs font-semibold sm:text-sm"
                >
                  <option>All brands</option>
                  {brands.map((item) => (
                    <option key={item.id}>{item.name}</option>
                  ))}
                </select>
              </label>
            )}
            <label className="relative flex min-h-10 items-center gap-2 border border-slate-300 bg-white pl-2.5 text-sm">
              <Icon name="filter" size={16} />
              <span className="sr-only">Sort products</span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="min-h-10 cursor-pointer appearance-none bg-transparent pr-7 text-xs font-semibold sm:text-sm"
              >
                <option value="featured">Featured</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
              </select>
              <span className="pointer-events-none absolute right-2">
                <Icon name="chevron" size={14} />
              </span>
            </label>
          </div>
        </div>

        {/* Product Grid */}
        {visible.length === 0 ? (
          <div className="border border-slate-200 bg-[#f8fafc] p-8 text-center">
            <p className="text-sm text-neutral-700">No products match these filters.</p>
            <button
              type="button"
              onClick={() => {
                setSelectedBrand('All brands')
                setSelectedCategory('All products')
              }}
              className="mt-3 text-sm font-bold text-brand underline"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">
            {visible.map((product, index) => {
              const isSaved = savedIds.includes(product.id)
              const badge =
                badgeMode === 'new'
                  ? 'NEW'
                  : badgeMode === 'rank'
                    ? `0${index + 1}`
                    : product.packCount && product.packCount > 1
                      ? `${product.packCount} PACK`
                      : product.isNewArrival
                        ? 'NEW'
                        : null

              return (
                <article
                  key={product.id}
                  style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
                  className="flex min-w-0 animate-fade-up flex-col"
                >
                  <div className="relative">
                    <Link
                      href={`/products/${product.slug}`}
                      aria-label={`View ${product.brandName} ${product.name} details`}
                      className="block overflow-hidden border border-transparent bg-[#f3f4f6] transition-colors duration-200 hover:border-slate-300"
                    >
                      <ProductPhoto
                        product={product}
                        className="aspect-square w-full"
                      />
                    </Link>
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
                        className={`${ICON_BTN} bg-white/90 ${
                          isSaved ? 'text-brand [&_svg]:fill-current' : ''
                        }`}
                      >
                        <Icon name="heart" size={19} />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col pt-3">
                    <p className="text-sm font-medium text-brand">{product.brandName}</p>
                    <h2>
                      <Link
                        href={`/products/${product.slug}`}
                        className="inline-flex min-h-11 items-center text-left text-base leading-tight font-bold tracking-tight hover:text-brand sm:text-lg"
                      >
                        {product.name}
                      </Link>
                    </h2>
                    <p className="line-clamp-2 min-h-[2.45rem] text-sm leading-snug text-neutral-600">
                      {product.subtitle}
                    </p>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                      <div>
                        <span className="text-sm font-bold sm:text-base">
                          {money(product.price)}
                        </span>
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
            })}
          </div>
        )}
      </div>
    </SiteShell>
  )
}

