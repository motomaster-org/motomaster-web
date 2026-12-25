'use client'

import Link from 'next/link'
import type {
  HeroBannerSlide,
  OrderStatus,
  PaymentStatus,
  WeightPricingMode,
  WeightUnit,
} from '@/types/store'
import { formatMoney } from '@/lib/format'
import { calculateWeightChargeForGrams } from '@/lib/shipping'
import { Icon } from '../../Icons'
import { Photo } from '../../ProductVisuals'
import { DARK_BTN } from '../../SiteHeaderFooter'
import { emptyProductForm, ImageDropzone, ORDER_STATUS_STYLE, toProductForm } from '../helpers'
import { useAdminTab } from '../AdminTabContext'

export function ProductsTab() {
  const {
    products,
    brands,
    categories,
    setTab,
    money,
    productQuery,
    setProductQuery,
    productFilter,
    setProductFilter,
    productPage,
    setProductPage,
    setEditingProduct,
    setSkuManual,
    deletingProductId,
    filteredProducts,
    totalProductPages,
    paginatedProducts,
    PRODUCTS_PER_PAGE,
    handleDeleteProduct,
  } = useAdminTab()


  return (
<div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-white p-4">
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <div className="relative w-full min-w-0 sm:min-w-[220px] sm:max-w-xs sm:flex-1">
                    <input
                      type="search"
                      value={productQuery}
                      onChange={(e) => setProductQuery(e.target.value)}
                      placeholder="Search product name, SKU, brand..."
                      className="min-h-10 w-full border border-slate-300 bg-[#f8fafc] px-3 text-sm focus:border-brand focus:bg-white"
                    />
                  </div>
                  <div className="flex gap-1">
                    {(
                      [
                        ['all', 'All'],
                        ['low_stock', 'Low Stock'],
                        ['inactive', 'Inactive'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setProductFilter(key)}
                        className={`min-h-10 px-3 text-xs font-bold ${
                          productFilter === key
                            ? 'bg-ink text-white'
                            : 'border border-slate-200 bg-white text-neutral-700 hover:border-ink'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('categories')}
                    className="inline-flex min-h-10 items-center gap-1.5 border border-slate-300 bg-white px-3.5 text-xs font-bold text-ink hover:border-brand"
                  >
                    + Categories ({categories.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSkuManual(false)
                      setEditingProduct(emptyProductForm(brands, categories))
                    }}
                    className="inline-flex min-h-10 items-center gap-2 bg-brand px-4 text-xs font-bold text-white hover:bg-navy"
                  >
                    <Icon name="plus" size={16} /> Add Product
                  </button>
                </div>
              </div>

              {/* Mobile Card List */}
              <div className="grid gap-3 md:hidden">
                {paginatedProducts.map((p) => (
                  <article key={p.id} className="border border-slate-200 bg-white p-4">
                    <div className="flex gap-3">
                      <Photo
                        src={p.primaryImageUrl}
                        alt={p.name}
                        className="size-16 shrink-0 bg-[#f3f4f6] object-contain p-1.5"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-brand uppercase">
                          {p.brandName} · {p.categoryName}
                        </p>
                        <p className="font-display text-base font-bold">{p.name}</p>
                        <p className="font-mono text-xs text-neutral-500">
                          {p.sku} · {p.volumeLabel}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                      <div className="flex items-center gap-3">
                        <span className="font-bold">{money(p.price)}</span>
                        <span
                          className={`px-2 py-0.5 text-xs font-bold ${
                            p.stockQty <= 5
                              ? 'bg-red-100 text-red-800'
                              : 'bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          Stock: {p.stockQty}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSkuManual(true)
                            setEditingProduct(toProductForm(p))
                          }}
                          className="border border-slate-300 px-3 py-1.5 text-xs font-semibold"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={deletingProductId === p.id}
                          onClick={() => handleDeleteProduct(p)}
                          className="border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 disabled:opacity-50"
                        >
                          {deletingProductId === p.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto border border-slate-200 bg-white md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-[#f8fafc] text-[11px] font-bold tracking-wider text-neutral-600 uppercase">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">SKU</th>
                      <th className="px-4 py-3">Brand / Category</th>
                      <th className="px-4 py-3">Price</th>
                      <th className="px-4 py-3">Stock</th>
                      <th className="px-4 py-3">Visibility &amp; Badges</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {paginatedProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-[#f8fafc]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Photo
                              src={p.primaryImageUrl}
                              alt={p.name}
                              className="size-11 shrink-0 bg-[#f3f4f6] object-contain p-1"
                            />
                            <div>
                              <p className="font-bold">{p.name}</p>
                              <p className="text-xs text-neutral-500">
                                {p.volumeLabel} ·{' '}
                                {p.shippingType === 'weight_based'
                                  ? `Weight (${p.weight ?? 0} ${p.weightUnit})`
                                  : 'Non-Weight Shipping'}
                              </p>
                              {p.shippingReviewRequired && (
                                <span className="mt-1 inline-block bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                  Needs Shipping Review
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-neutral-600">{p.sku}</td>
                        <td className="px-4 py-3 text-xs">
                          <span className="font-semibold text-brand">{p.brandName}</span> ·{' '}
                          {p.categoryName}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-bold">{money(p.price)}</span>
                          {p.compareAtPrice && p.compareAtPrice > p.price && (
                            <span className="ml-1.5 text-xs text-neutral-400 line-through">
                              {money(p.compareAtPrice)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 text-xs font-bold ${
                              p.stockQty <= 5
                                ? 'bg-red-100 text-red-800'
                                : p.stockQty <= 10
                                  ? 'bg-amber-100 text-amber-900'
                                  : 'bg-emerald-50 text-emerald-800'
                            }`}
                          >
                            {p.stockQty}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <div className="flex flex-wrap gap-1">
                            {!p.isActive && (
                              <span className="bg-neutral-200 px-1.5 py-0.5 font-semibold">
                                Inactive
                              </span>
                            )}
                            {p.isFeatured && (
                              <span className="bg-navy px-1.5 py-0.5 font-semibold text-white">
                                Featured
                              </span>
                            )}
                            {p.isNewArrival && (
                              <span className="bg-blue-50 px-1.5 py-0.5 font-semibold text-brand">
                                New
                              </span>
                            )}
                            {p.isBestSeller && (
                              <span className="bg-slate-100 px-1.5 py-0.5 font-semibold">
                                Best Seller
                              </span>
                            )}
                            {p.packCount && p.packCount > 1 && (
                              <span className="bg-slate-100 px-1.5 py-0.5 font-semibold">
                                {p.packCount}-Pack
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-2">
                            <Link
                              href={`/products/${p.slug}`}
                              target="_blank"
                              className="border border-slate-200 px-2.5 py-1 text-xs font-semibold text-neutral-600 hover:border-ink hover:text-ink"
                            >
                              View
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                setSkuManual(true)
                                setEditingProduct(toProductForm(p))
                              }}
                              className="border border-slate-300 px-2.5 py-1 text-xs font-semibold hover:border-brand"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={deletingProductId === p.id}
                              onClick={() => handleDeleteProduct(p)}
                              className="border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                            >
                              {deletingProductId === p.id ? 'Deleting...' : 'Delete'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {filteredProducts.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-white px-4 py-3 text-xs">
                  <p className="text-neutral-600">
                    Showing{' '}
                    <strong className="text-ink">
                      {(Math.min(productPage, totalProductPages) - 1) * PRODUCTS_PER_PAGE + 1}
                    </strong>
                    –
                    <strong className="text-ink">
                      {Math.min(
                        Math.min(productPage, totalProductPages) * PRODUCTS_PER_PAGE,
                        filteredProducts.length
                      )}
                    </strong>{' '}
                    of <strong className="text-ink">{filteredProducts.length}</strong> products
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={productPage <= 1}
                      onClick={() => setProductPage((p) => Math.max(1, p - 1))}
                      className="min-h-8 border border-slate-300 bg-white px-2.5 font-semibold text-ink hover:border-brand disabled:opacity-40"
                    >
                      Previous
                    </button>
                    {Array.from({ length: totalProductPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={`prod-page-${pageNum}`}
                        type="button"
                        onClick={() => setProductPage(pageNum)}
                        className={`min-h-8 min-w-8 border px-2 font-bold ${
                          Math.min(productPage, totalProductPages) === pageNum
                            ? 'border-ink bg-ink text-white'
                            : 'border-slate-200 bg-white text-neutral-700 hover:border-brand'
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={productPage >= totalProductPages}
                      onClick={() => setProductPage((p) => Math.min(totalProductPages, p + 1))}
                      className="min-h-8 border border-slate-300 bg-white px-2.5 font-semibold text-ink hover:border-brand disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
  )
}
