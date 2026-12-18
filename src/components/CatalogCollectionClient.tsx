'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Brand, Category, Product } from '@/types/store'
import { Icon } from './Icons'
import { ProductCard } from './ProductCard'
import { Photo } from './ProductVisuals'
import {
  matchesFilterCategory,
  SHELL,
  SiteShell,
} from './SiteHeaderFooter'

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
  const [selectedCategory, setSelectedCategory] = useState(initialCategory)
  const [selectedBrand, setSelectedBrand] = useState(initialBrand)
  const [sort, setSort] = useState('featured')
  const [sortOpen, setSortOpen] = useState(false)
  const sortRef = useRef<HTMLDivElement>(null)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [mobileFiltersClosing, setMobileFiltersClosing] = useState(false)
  const [draftCategory, setDraftCategory] = useState(initialCategory)
  const [draftBrand, setDraftBrand] = useState(initialBrand)

  function openMobileFilters() {
    setDraftCategory(selectedCategory)
    setDraftBrand(selectedBrand)
    setMobileFiltersOpen(true)
  }

  function closeMobileFilters() {
    if (mobileFiltersClosing) return
    setMobileFiltersClosing(true)
    window.setTimeout(() => {
      setMobileFiltersOpen(false)
      setMobileFiltersClosing(false)
    }, 220)
  }

  function applyMobileFilters() {
    setSelectedCategory(draftCategory)
    setSelectedBrand(draftBrand)
    closeMobileFilters()
  }

  useEffect(() => {
    if (!sortOpen) return
    function handleOutside(e: MouseEvent) {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false)
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setSortOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [sortOpen])

  const sortOptions = [
    { value: 'featured', label: 'Featured' },
    { value: 'low', label: 'Price: Low to High' },
    { value: 'high', label: 'Price: High to Low' },
  ]
  const activeSortLabel = sortOptions.find((o) => o.value === sort)?.label ?? 'Featured'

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
        <div className="relative z-20 mb-6 flex animate-fade-up flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-6">
          <div>
          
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
          <div className="grid w-full grid-cols-2 gap-2.5 lg:flex lg:w-auto lg:items-center lg:gap-3">
            <button
              type="button"
              onClick={openMobileFilters}
              aria-expanded={mobileFiltersOpen}
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 border border-slate-300 bg-white px-3 text-xs font-bold tracking-wider uppercase lg:hidden"
            >
              <Icon name="filter" size={15} />
              Filters
            </button>
            <div ref={sortRef} className="relative w-full lg:w-auto">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={sortOpen}
                onClick={() => setSortOpen((v) => !v)}
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 border border-slate-200 bg-white px-3 text-xs font-semibold text-ink transition-colors hover:border-brand sm:text-sm lg:w-auto lg:px-3.5"
              >
                <Icon name="filter" size={15} />
                <span className="text-neutral-500">Sort:</span>
                <span className="truncate">{activeSortLabel}</span>
                <span
                  className={`ml-0.5 shrink-0 transition-transform duration-200 ${
                    sortOpen ? 'rotate-180' : ''
                  }`}
                >
                  <Icon name="chevron" size={14} />
                </span>
              </button>
              {sortOpen && (
                <div
                  role="listbox"
                  aria-label="Sort products"
                  className="animate-dropdown-open absolute right-0 top-full z-50 mt-1 w-52 border border-slate-200 bg-white py-1.5 shadow-xl"
                >
                  {sortOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      role="option"
                      aria-selected={sort === option.value}
                      onClick={() => {
                        setSort(option.value)
                        setSortOpen(false)
                      }}
                      className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition-colors hover:bg-slate-50 hover:text-brand ${
                        sort === option.value
                          ? 'bg-slate-50 font-semibold text-brand'
                          : 'font-medium text-ink'
                      }`}
                    >
                      <span>{option.label}</span>
                      {sort === option.value && (
                        <span className="size-1.5 rounded-full bg-brand" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-8">
          {/* Desktop Left Filter Box */}
          <aside
            aria-label="Product filters"
            className="hidden border border-slate-200 bg-[#f8fafc] p-5 lg:sticky lg:top-24 lg:block"
          >
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="flex items-center gap-2 font-display text-sm font-bold tracking-wider uppercase text-ink">
                <Icon name="filter" size={15} /> Filters
              </span>
              {(selectedCategory !== 'All products' ||
                selectedBrand !== 'All brands' ||
                sort !== 'featured') && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All products')
                    setSelectedBrand('All brands')
                    setSort('featured')
                  }}
                  className="text-xs font-bold text-brand hover:underline"
                >
                  Clear all
                </button>
              )}
            </div>

            <div className="space-y-6">
              {/* Categories */}
              <div>
                <p className="mb-2 text-xs font-bold tracking-wider text-neutral-500 uppercase">
                  Category
                </p>
                {showCategoryPills ? (
                  <div className="space-y-1">
                    {categoryTabs.map((item) => (
                      <button
                        key={item}
                        type="button"
                        aria-pressed={selectedCategory === item}
                        onClick={() => setSelectedCategory(item)}
                        className={`flex w-full items-center justify-between px-2.5 py-2 text-left text-sm transition-colors ${
                          selectedCategory === item
                            ? 'bg-brand font-semibold text-white'
                            : 'text-neutral-700 hover:bg-white hover:text-brand'
                        }`}
                      >
                        <span>{item === 'All products' ? 'All Categories' : item}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-1">
                    {categories.map((cat) => (
                      <Link
                        key={cat.id}
                        href={`/category/${cat.slug}`}
                        className={`block px-2.5 py-2 text-sm transition-colors ${
                          cat.name === title
                            ? 'bg-brand font-semibold text-white'
                            : 'text-neutral-700 hover:bg-white hover:text-brand'
                        }`}
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Brands */}
              {showBrandFilter && (
                <div>
                  <p className="mb-2 text-xs font-bold tracking-wider text-neutral-500 uppercase">
                    Brand
                  </p>
                  <div className="max-h-60 space-y-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <button
                      type="button"
                      onClick={() => setSelectedBrand('All brands')}
                      className={`flex w-full items-center justify-between px-2.5 py-2 text-left text-sm transition-colors ${
                        selectedBrand === 'All brands'
                          ? 'bg-ink font-semibold text-white'
                          : 'text-neutral-700 hover:bg-white hover:text-brand'
                      }`}
                    >
                      <span>All brands</span>
                    </button>
                    {brands.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedBrand(item.name)}
                        className={`flex w-full items-center justify-between px-2.5 py-2 text-left text-sm transition-colors ${
                          selectedBrand === item.name
                            ? 'bg-brand font-semibold text-white'
                            : 'text-neutral-700 hover:bg-white hover:text-brand'
                        }`}
                      >
                        <span>{item.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>

          {/* Right Product Grid */}
          <div className="min-w-0">
            {visible.length === 0 ? (
              <div className="border border-slate-200 bg-[#f8fafc] p-8 text-center">
                <p className="text-sm text-neutral-700">No products match these filters.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBrand('All brands')
                    setSelectedCategory('All products')
                    setSort('featured')
                  }}
                  className="mt-3 text-sm font-bold text-brand underline"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
                {visible.map((product, index) => {
                  const badge =
                    badgeMode === 'new'
                      ? 'NEW'
                      : badgeMode === 'rank'
                        ? null
                        : product.packCount && product.packCount > 1
                          ? `${product.packCount} PACK`
                          : product.isNewArrival
                            ? 'NEW'
                            : null

                  return (
                    <ProductCard
                      key={product.id}
                      product={product}
                      badge={badge}
                      className="animate-fade-up"
                      style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
                    />
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Bottom-to-Top Filter Sheet */}
      {mobileFiltersOpen && (
        <div
          className={`fixed inset-0 z-[60] lg:hidden ${
            mobileFiltersClosing ? 'animate-fade-out' : 'animate-fade-in'
          }`}
        >
          <div
            className="absolute inset-0 bg-black/50"
            onClick={closeMobileFilters}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-label="Product filters"
            className={`fixed inset-x-0 bottom-0 flex max-h-[80%] flex-col overflow-hidden rounded-t-2xl border-t border-slate-200 bg-white shadow-2xl ${
              mobileFiltersClosing ? 'animate-sheet-down' : 'animate-sheet-up'
            }`}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <span className="flex items-center gap-2 font-display text-base font-bold uppercase text-ink">
                <Icon name="filter" size={16} /> Filters
              </span>
              <div className="flex items-center gap-3">
                {(draftCategory !== 'All products' || draftBrand !== 'All brands') && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftCategory('All products')
                      setDraftBrand('All brands')
                    }}
                    className="text-xs font-bold text-brand hover:underline"
                  >
                    Clear all
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeMobileFilters}
                  aria-label="Close filters"
                  className="inline-flex size-9 items-center justify-center text-ink hover:bg-neutral-100"
                >
                  <Icon name="close" />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <div>
                <p className="mb-2 text-xs font-bold tracking-wider text-neutral-500 uppercase">
                  Category
                </p>
                {showCategoryPills ? (
                  <div className="space-y-1">
                    {categoryTabs.map((item) => (
                      <button
                        key={item}
                        type="button"
                        aria-pressed={draftCategory === item}
                        onClick={() => setDraftCategory(item)}
                        className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-sm transition-colors ${
                          draftCategory === item
                            ? 'bg-brand font-semibold text-white'
                            : 'bg-[#f8fafc] text-neutral-700 hover:text-brand'
                        }`}
                      >
                        <span>{item === 'All products' ? 'All Categories' : item}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-1">
                    {categories.map((cat) => (
                      <Link
                        key={cat.id}
                        href={`/category/${cat.slug}`}
                        onClick={closeMobileFilters}
                        className={`block px-3 py-2.5 text-sm transition-colors ${
                          cat.name === title
                            ? 'bg-brand font-semibold text-white'
                            : 'bg-[#f8fafc] text-neutral-700 hover:text-brand'
                        }`}
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {showBrandFilter && (
                <div>
                  <p className="mb-2 text-xs font-bold tracking-wider text-neutral-500 uppercase">
                    Brand
                  </p>
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => setDraftBrand('All brands')}
                      className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-sm transition-colors ${
                        draftBrand === 'All brands'
                          ? 'bg-ink font-semibold text-white'
                          : 'bg-[#f8fafc] text-neutral-700 hover:text-brand'
                      }`}
                    >
                      <span>All brands</span>
                    </button>
                    {brands.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setDraftBrand(item.name)}
                        className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-sm transition-colors ${
                          draftBrand === item.name
                            ? 'bg-brand font-semibold text-white'
                            : 'bg-[#f8fafc] text-neutral-700 hover:text-brand'
                        }`}
                      >
                        <span>{item.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="shrink-0 border-t border-slate-200 bg-white p-4">
              <button
                type="button"
                onClick={applyMobileFilters}
                className="flex min-h-11 w-full items-center justify-center bg-ink text-sm font-semibold text-white transition-colors hover:bg-brand"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </SiteShell>
  )
}

