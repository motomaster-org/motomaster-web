'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Brand, Category, Product } from '@/types/store'
import { Icon } from './Icons'
import { ProductCard } from './ProductCard'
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

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [])
  const [sortOpen, setSortOpen] = useState(false)
  const sortRef = useRef<HTMLDivElement>(null)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [mobileFiltersClosing, setMobileFiltersClosing] = useState(false)
  const [mobileSortOpen, setMobileSortOpen] = useState(false)
  const [mobileSortClosing, setMobileSortClosing] = useState(false)
  const [draftCategory, setDraftCategory] = useState(initialCategory)
  const [draftBrand, setDraftBrand] = useState(initialBrand)
  const [expandedMainIds, setExpandedMainIds] = useState<Record<number, boolean>>(() => {
    const initial: Record<number, boolean> = {}
    const activeCat = categories.find(
      (c) => c.slug === initialCategory || c.name === initialCategory || c.name === title
    )
    if (activeCat?.parentId) {
      initial[activeCat.parentId] = true
    } else if (activeCat && activeCat.parentId === null) {
      initial[activeCat.id] = true
    }
    return initial
  })

  function toggleMainAccordion(mainId: number) {
    setExpandedMainIds((prev) => ({ ...prev, [mainId]: !prev[mainId] }))
  }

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

  function openMobileSort() {
    setMobileSortOpen(true)
  }

  function closeMobileSort() {
    if (mobileSortClosing) return
    setMobileSortClosing(true)
    window.setTimeout(() => {
      setMobileSortOpen(false)
      setMobileSortClosing(false)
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

  const PAGE_SIZE = 16
  const [currentPage, setCurrentPage] = useState(1)

  const visible = useMemo(() => {
    const selectedCatObj =
      selectedCategory !== 'All products'
        ? categories.find((c) => c.slug === selectedCategory || c.name === selectedCategory) ?? null
        : null
    const subIds =
      selectedCatObj && selectedCatObj.parentId === null
        ? new Set(categories.filter((c) => c.parentId === selectedCatObj.id).map((c) => c.id))
        : null

    const list = products.filter((product) => {
      const matchesCat =
        !showCategoryPills ||
        selectedCategory === 'All products' ||
        (selectedCatObj
          ? product.categoryId === selectedCatObj.id ||
            (subIds !== null && product.categoryId !== null && subIds.has(product.categoryId))
          : matchesFilterCategory(product, selectedCategory))
      return matchesCat && (selectedBrand === 'All brands' || product.brandName === selectedBrand)
    })
    if (sort === 'low') list.sort((a, b) => a.price - b.price)
    if (sort === 'high') list.sort((a, b) => b.price - a.price)
    return list
  }, [products, categories, showCategoryPills, selectedCategory, selectedBrand, sort])

  useEffect(() => {
    setCurrentPage(1)
  }, [selectedCategory, selectedBrand, sort])

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const paginated = useMemo(
    () => visible.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [visible, safePage]
  )

  function goToPage(page: number) {
    const next = Math.max(1, Math.min(totalPages, page))
    setCurrentPage(next)
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1)
    }
    const items: Array<number | 'ellipsis'> = [1]
    const start = Math.max(2, safePage - 1)
    const end = Math.min(totalPages - 1, safePage + 1)
    if (start > 2) items.push('ellipsis')
    for (let p = start; p <= end; p++) items.push(p)
    if (end < totalPages - 1) items.push('ellipsis')
    items.push(totalPages)
    return items
  }, [totalPages, safePage])

  return (
    <SiteShell products={allProducts} categories={categories}>
      <div className={`${SHELL} py-6 pb-40 lg:py-11 lg:pb-16`}>
        <div className="relative z-20 mb-6 flex animate-fade-up flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-6">
          <div>
          
            <h1
              className={`font-display text-[clamp(2.1rem,4vw,3.5rem)] leading-[1.05] font-normal tracking-[-.04em] ${
                initialBrand !== 'All brands' || eyebrow === 'Shop by Brand' ? 'uppercase' : ''
              }`}
            >
              {title}
            </h1>
            <p className="mt-2 max-w-[52ch] text-xs text-neutral-600 sm:text-sm">
              {description}
            </p>
          </div>
          <div className="hidden lg:flex lg:w-auto lg:items-center lg:gap-3">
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
            className="no-scrollbar hidden border border-slate-200 bg-[#f8fafc] p-5 lg:sticky lg:top-24 lg:block lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto"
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
                    <button
                      type="button"
                      aria-pressed={selectedCategory === 'All products'}
                      onClick={() => setSelectedCategory('All products')}
                      className={`flex w-full items-center justify-between px-2.5 py-2 text-left text-sm transition-colors ${
                        selectedCategory === 'All products'
                          ? 'bg-brand font-semibold text-white'
                          : 'text-neutral-700 hover:bg-white hover:text-brand'
                      }`}
                    >
                      <span>All Categories</span>
                    </button>
                    {categories
                      .filter((c) => c.parentId === null)
                      .map((main) => {
                        const subs = categories.filter((s) => s.parentId === main.id)
                        const isMainSelected = selectedCategory === main.slug
                        const hasSelectedSub = subs.some((s) => s.slug === selectedCategory)
                        const isExpanded = Boolean(expandedMainIds[main.id] || hasSelectedSub)
                        return (
                          <div key={main.id} className="space-y-0.5">
                            <div
                              className={`flex items-center transition-colors ${
                                isMainSelected
                                  ? 'bg-brand text-white'
                                  : 'text-neutral-800 hover:bg-white'
                              }`}
                            >
                              <button
                                type="button"
                                aria-pressed={isMainSelected}
                                onClick={() => {
                                  setSelectedCategory(main.slug)
                                  if (subs.length > 0 && !isExpanded) {
                                    setExpandedMainIds((prev) => ({ ...prev, [main.id]: true }))
                                  }
                                }}
                                className={`min-w-0 flex-1 px-2.5 py-2 text-left text-sm font-semibold transition-colors ${
                                  isMainSelected ? 'text-white' : 'hover:text-brand'
                                }`}
                              >
                                <span className="block truncate">{main.name}</span>
                              </button>
                              {subs.length > 0 && (
                                <button
                                  type="button"
                                  aria-expanded={isExpanded}
                                  aria-label={`Toggle ${main.name} subcategories`}
                                  onClick={() => toggleMainAccordion(main.id)}
                                  className={`grid size-8 shrink-0 place-items-center transition-transform duration-200 ${
                                    isExpanded ? 'rotate-180' : ''
                                  } ${isMainSelected ? 'text-white' : 'text-neutral-500 hover:text-brand'}`}
                                >
                                  <Icon name="chevron" size={14} />
                                </button>
                              )}
                            </div>
                            {subs.length > 0 && isExpanded && (
                              <div className="ml-2.5 space-y-0.5 border-l border-slate-200 py-0.5 pl-2">
                                {subs.map((sub) => (
                                  <button
                                    key={sub.id}
                                    type="button"
                                    aria-pressed={selectedCategory === sub.slug}
                                    onClick={() => setSelectedCategory(sub.slug)}
                                    className={`flex w-full items-center justify-between px-2.5 py-1.5 text-left text-xs transition-colors ${
                                      selectedCategory === sub.slug
                                        ? 'bg-brand font-semibold text-white'
                                        : 'text-neutral-600 hover:bg-white hover:text-brand'
                                    }`}
                                  >
                                    <span>{sub.name}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )
                      })}
                  </div>
                ) : (
                  <div className="space-y-1">
                    <Link
                      href="/shop"
                      className="block px-2.5 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-white hover:text-brand"
                    >
                      All Categories
                    </Link>
                    {categories
                      .filter((c) => c.parentId === null)
                      .map((main) => {
                        const subs = categories.filter((s) => s.parentId === main.id)
                        const isMainActive = main.name === title
                        const hasActiveSub = subs.some((s) => s.name === title)
                        const isExpanded = Boolean(expandedMainIds[main.id] || isMainActive || hasActiveSub)
                        return (
                          <div key={main.id} className="space-y-0.5">
                            <div
                              className={`flex items-center transition-colors ${
                                isMainActive
                                  ? 'bg-brand text-white'
                                  : 'text-neutral-800 hover:bg-white'
                              }`}
                            >
                              <Link
                                href={`/category/${main.slug}`}
                                className={`min-w-0 flex-1 px-2.5 py-2 text-sm font-semibold transition-colors ${
                                  isMainActive ? 'text-white' : 'hover:text-brand'
                                }`}
                              >
                                <span className="block truncate">{main.name}</span>
                              </Link>
                              {subs.length > 0 && (
                                <button
                                  type="button"
                                  aria-expanded={isExpanded}
                                  aria-label={`Toggle ${main.name} subcategories`}
                                  onClick={() => toggleMainAccordion(main.id)}
                                  className={`grid size-8 shrink-0 place-items-center transition-transform duration-200 ${
                                    isExpanded ? 'rotate-180' : ''
                                  } ${isMainActive ? 'text-white' : 'text-neutral-500 hover:text-brand'}`}
                                >
                                  <Icon name="chevron" size={14} />
                                </button>
                              )}
                            </div>
                            {subs.length > 0 && isExpanded && (
                              <div className="ml-2.5 space-y-0.5 border-l border-slate-200 py-0.5 pl-2">
                                {subs.map((sub) => (
                                  <Link
                                    key={sub.id}
                                    href={`/category/${sub.slug}`}
                                    className={`block px-2.5 py-1.5 text-xs transition-colors ${
                                      sub.name === title
                                        ? 'bg-brand font-semibold text-white'
                                        : 'text-neutral-600 hover:bg-white hover:text-brand'
                                    }`}
                                  >
                                    {sub.name}
                                  </Link>
                                ))}
                              </div>
                            )}
                          </div>
                        )
                      })}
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
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
                  {paginated.map((product, index) => {
                    const badge =
                      badgeMode === 'new' || badgeMode === 'rank'
                        ? null
                        : product.packCount && product.packCount > 1
                          ? `${product.packCount} PACK`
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

                {totalPages > 1 && (
                  <nav
                    aria-label="Product pagination"
                    className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 sm:flex-row"
                  >
                    <p className="text-xs font-medium text-neutral-600">
                      Showing{' '}
                      <strong className="text-ink">
                        {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, visible.length)}
                      </strong>{' '}
                      of <strong className="text-ink">{visible.length}</strong> products
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => goToPage(safePage - 1)}
                        className="inline-flex min-h-9 items-center gap-1 border border-slate-200 bg-white px-3 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand disabled:pointer-events-none disabled:opacity-40"
                      >
                        <Icon name="arrowLeft" size={13} />
                        Prev
                      </button>
                      {pageNumbers.map((item, idx) =>
                        item === 'ellipsis' ? (
                          <span
                            key={`e-${idx}`}
                            className="px-2 text-xs font-semibold text-neutral-400"
                          >
                            …
                          </span>
                        ) : (
                          <button
                            key={item}
                            type="button"
                            aria-current={safePage === item ? 'page' : undefined}
                            onClick={() => goToPage(item)}
                            className={`inline-flex size-9 items-center justify-center border text-xs font-bold transition-colors ${
                              safePage === item
                                ? 'border-brand bg-brand text-white'
                                : 'border-slate-200 bg-white text-ink hover:border-brand hover:text-brand'
                            }`}
                          >
                            {item}
                          </button>
                        )
                      )}
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() => goToPage(safePage + 1)}
                        className="inline-flex min-h-9 items-center gap-1 border border-slate-200 bg-white px-3 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand disabled:pointer-events-none disabled:opacity-40"
                      >
                        Next
                        <Icon name="arrow" size={13} />
                      </button>
                    </div>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Fixed Mobile Bottom Bar (Filters + Sort, docked directly above mobile bottom navbar) */}
      <div className="fixed inset-x-0 bottom-14 z-30 border-t border-blue-200/80 bg-linear-to-r from-white via-[#eff6ff] to-[#dbeafe] px-4 py-2 lg:hidden">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={openMobileFilters}
            aria-expanded={mobileFiltersOpen}
            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-blue-200 bg-white px-3 text-xs font-bold tracking-wider text-ink uppercase shadow-xs transition-colors hover:border-brand"
          >
            <Icon name="filter" size={15} />
            Filters
            {(selectedCategory !== 'All products' || selectedBrand !== 'All brands') && (
              <span className="size-1.5 rounded-full bg-brand" />
            )}
          </button>
          <button
            type="button"
            onClick={openMobileSort}
            aria-expanded={mobileSortOpen}
            className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 text-xs font-semibold text-ink shadow-xs transition-colors hover:border-brand"
          >
            <Icon name="filter" size={15} />
            <span className="text-neutral-500">Sort:</span>
            <span className="truncate font-bold">{activeSortLabel}</span>
            <Icon name="chevron" size={13} />
          </button>
        </div>
      </div>

      {/* Mobile Bottom-to-Top Sort Sheet */}
      {mobileSortOpen && (
        <div
          className={`fixed inset-0 z-[60] lg:hidden ${
            mobileSortClosing ? 'animate-fade-out' : 'animate-fade-in'
          }`}
        >
          <div
            className="absolute inset-0 bg-black/50"
            onClick={closeMobileSort}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-label="Sort products"
            className={`fixed inset-x-0 bottom-0 flex flex-col overflow-hidden rounded-t-2xl border-t border-slate-200 bg-white shadow-2xl ${
              mobileSortClosing ? 'animate-sheet-down' : 'animate-sheet-up'
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <span className="flex items-center gap-2 font-display text-base font-bold uppercase text-ink">
                <Icon name="filter" size={16} /> Sort By
              </span>
              <button
                type="button"
                onClick={closeMobileSort}
                aria-label="Close sort"
                className="inline-flex size-9 items-center justify-center text-ink hover:bg-neutral-100"
              >
                <Icon name="close" />
              </button>
            </div>
            <div className="space-y-1.5 p-5">
              {sortOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setSort(option.value)
                    closeMobileSort()
                  }}
                  className={`flex w-full items-center justify-between px-3.5 py-3 text-left text-sm transition-colors ${
                    sort === option.value
                      ? 'bg-brand font-semibold text-white'
                      : 'bg-[#f8fafc] text-ink hover:text-brand'
                  }`}
                >
                  <span>{option.label}</span>
                  {sort === option.value && <span className="size-2 rounded-full bg-white" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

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
                    <button
                      type="button"
                      aria-pressed={draftCategory === 'All products'}
                      onClick={() => setDraftCategory('All products')}
                      className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-sm transition-colors ${
                        draftCategory === 'All products'
                          ? 'bg-brand font-semibold text-white'
                          : 'bg-[#f8fafc] text-neutral-700 hover:text-brand'
                      }`}
                    >
                      <span>All Categories</span>
                    </button>
                    {categories
                      .filter((c) => c.parentId === null)
                      .map((main) => {
                        const subs = categories.filter((s) => s.parentId === main.id)
                        const isMainSelected = draftCategory === main.slug
                        const hasSelectedSub = subs.some((s) => s.slug === draftCategory)
                        const isExpanded = Boolean(expandedMainIds[main.id] || hasSelectedSub)
                        return (
                          <div key={main.id} className="space-y-0.5">
                            <div
                              className={`flex items-center transition-colors ${
                                isMainSelected
                                  ? 'bg-brand text-white'
                                  : 'bg-[#f8fafc] text-neutral-800'
                              }`}
                            >
                              <button
                                type="button"
                                aria-pressed={isMainSelected}
                                onClick={() => {
                                  setDraftCategory(main.slug)
                                  if (subs.length > 0 && !isExpanded) {
                                    setExpandedMainIds((prev) => ({ ...prev, [main.id]: true }))
                                  }
                                }}
                                className={`min-w-0 flex-1 px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
                                  isMainSelected ? 'text-white' : 'hover:text-brand'
                                }`}
                              >
                                <span className="block truncate">{main.name}</span>
                              </button>
                              {subs.length > 0 && (
                                <button
                                  type="button"
                                  aria-expanded={isExpanded}
                                  aria-label={`Toggle ${main.name} subcategories`}
                                  onClick={() => toggleMainAccordion(main.id)}
                                  className={`grid size-9 shrink-0 place-items-center transition-transform duration-200 ${
                                    isExpanded ? 'rotate-180' : ''
                                  } ${isMainSelected ? 'text-white' : 'text-neutral-500 hover:text-brand'}`}
                                >
                                  <Icon name="chevron" size={14} />
                                </button>
                              )}
                            </div>
                            {subs.length > 0 && isExpanded && (
                              <div className="ml-3 space-y-0.5 border-l border-slate-200 py-0.5 pl-2.5">
                                {subs.map((sub) => (
                                  <button
                                    key={sub.id}
                                    type="button"
                                    aria-pressed={draftCategory === sub.slug}
                                    onClick={() => setDraftCategory(sub.slug)}
                                    className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition-colors ${
                                      draftCategory === sub.slug
                                        ? 'bg-brand font-semibold text-white'
                                        : 'bg-[#f8fafc] text-neutral-600 hover:text-brand'
                                    }`}
                                  >
                                    <span>{sub.name}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )
                      })}
                  </div>
                ) : (
                  <div className="space-y-1">
                    <Link
                      href="/shop"
                      onClick={closeMobileFilters}
                      className="block bg-[#f8fafc] px-3 py-2.5 text-sm font-medium text-neutral-700 transition-colors hover:text-brand"
                    >
                      All Categories
                    </Link>
                    {categories
                      .filter((c) => c.parentId === null)
                      .map((main) => {
                        const subs = categories.filter((s) => s.parentId === main.id)
                        const isMainActive = main.name === title
                        const hasActiveSub = subs.some((s) => s.name === title)
                        const isExpanded = Boolean(expandedMainIds[main.id] || isMainActive || hasActiveSub)
                        return (
                          <div key={main.id} className="space-y-0.5">
                            <div
                              className={`flex items-center transition-colors ${
                                isMainActive
                                  ? 'bg-brand text-white'
                                  : 'bg-[#f8fafc] text-neutral-800'
                              }`}
                            >
                              <Link
                                href={`/category/${main.slug}`}
                                onClick={closeMobileFilters}
                                className={`min-w-0 flex-1 px-3 py-2.5 text-sm font-semibold transition-colors ${
                                  isMainActive ? 'text-white' : 'hover:text-brand'
                                }`}
                              >
                                <span className="block truncate">{main.name}</span>
                              </Link>
                              {subs.length > 0 && (
                                <button
                                  type="button"
                                  aria-expanded={isExpanded}
                                  aria-label={`Toggle ${main.name} subcategories`}
                                  onClick={() => toggleMainAccordion(main.id)}
                                  className={`grid size-9 shrink-0 place-items-center transition-transform duration-200 ${
                                    isExpanded ? 'rotate-180' : ''
                                  } ${isMainActive ? 'text-white' : 'text-neutral-500 hover:text-brand'}`}
                                >
                                  <Icon name="chevron" size={14} />
                                </button>
                              )}
                            </div>
                            {subs.length > 0 && isExpanded && (
                              <div className="ml-3 space-y-0.5 border-l border-slate-200 py-0.5 pl-2.5">
                                {subs.map((sub) => (
                                  <Link
                                    key={sub.id}
                                    href={`/category/${sub.slug}`}
                                    onClick={closeMobileFilters}
                                    className={`block px-3 py-2 text-xs transition-colors ${
                                      sub.name === title
                                        ? 'bg-brand font-semibold text-white'
                                        : 'bg-[#f8fafc] text-neutral-600 hover:text-brand'
                                    }`}
                                  >
                                    {sub.name}
                                  </Link>
                                ))}
                              </div>
                            )}
                          </div>
                        )
                      })}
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

