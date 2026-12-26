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

export function OverviewTab() {
  const {
    products,
    brands,
    categories,
    orders,
    setTab,
    setOrderQuery,
    setOrderStatusFilter,
    setOrderPage,
    money,
    analyticsRange,
    setAnalyticsRange,
    analyticsFrom,
    setAnalyticsFrom,
    analyticsTo,
    setAnalyticsTo,
    setEditingProduct,
    stats,
    salesAnalytics,
  } = useAdminTab()


  return (
<div className="space-y-6">
              {/* KPI Grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                <div className="border-t-2 border-t-brand border border-slate-200 bg-white p-4">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Paid Revenue
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-bold sm:text-3xl">
                    {money(stats.revenue)}
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    {stats.paidCount} verified payments
                  </p>
                </div>

                <div className="border-t-2 border-t-ink border border-slate-200 bg-white p-4">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Orders
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-bold sm:text-3xl">
                    {stats.totalOrders}
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    {stats.openOrders} awaiting dispatch
                  </p>
                </div>

                <div className="border-t-2 border-t-slate-400 border border-slate-200 bg-white p-4">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Avg. Order Value
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-bold sm:text-3xl">
                    {money(Math.round(stats.aov))}
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">Paid checkouts</p>
                </div>

                <div className="border-t-2 border-t-emerald-600 border border-slate-200 bg-white p-4">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Active Products
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-bold sm:text-3xl">
                    {stats.activeProducts}
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    {brands.length} brands · {categories.length} categories
                  </p>
                </div>

                <div className="col-span-2 border-t-2 border-t-amber-500 border border-slate-200 bg-white p-4 sm:col-span-1">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Low Stock (&le;10)
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-bold text-brand sm:text-3xl">
                    {stats.lowStockList.length}
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">Items to restock soon</p>
                </div>
              </div>

              {/* Sales Analytics Section */}
              <section className="border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <h2 className="font-display text-lg font-bold">Sales Analytics</h2>
                    <p className="text-xs text-neutral-500">
                      Paid revenue trend, order pipeline, and top-selling products by date range.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <div className="inline-flex flex-wrap border border-slate-300 bg-[#f8fafc] p-0.5 font-bold">
                      {(
                        [
                          ['today', 'Today'],
                          ['7d', '7 Days'],
                          ['30d', '30 Days'],
                          ['all', 'All Time'],
                          ['custom', 'Custom'],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setAnalyticsRange(key)}
                          className={`px-2.5 py-1 transition-colors ${
                            analyticsRange === key
                              ? 'bg-ink text-white'
                              : 'text-neutral-600 hover:text-ink'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    {analyticsRange === 'custom' && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          type="date"
                          aria-label="Analytics start date"
                          value={analyticsFrom}
                          onChange={(e) => setAnalyticsFrom(e.target.value)}
                          className="min-h-8 border border-slate-300 bg-white px-2 text-xs"
                        />
                        <span className="text-neutral-400">to</span>
                        <input
                          type="date"
                          aria-label="Analytics end date"
                          value={analyticsTo}
                          onChange={(e) => setAnalyticsTo(e.target.value)}
                          className="min-h-8 border border-slate-300 bg-white px-2 text-xs"
                        />
                      </div>
                    )}
                    <div className="border border-slate-200 bg-[#f8fafc] px-3 py-1.5">
                      <span className="text-neutral-500">Paid Revenue: </span>
                      <strong className="text-brand">{money(salesAnalytics.periodRevenue)}</strong>{' '}
                      <span className="text-neutral-500">({salesAnalytics.periodOrders} orders)</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid gap-6 lg:grid-cols-12">
                  {/* Revenue Bar Chart */}
                  <div className="lg:col-span-5">
                    <p className="mb-3 text-xs font-bold tracking-wider text-neutral-500 uppercase">
                      Paid Revenue Trend
                    </p>
                    <div className="flex h-48 items-end gap-2 border border-slate-200 bg-[#f8fafc] p-3">
                      {salesAnalytics.days.map((day) => {
                        const pct =
                          day.revenue > 0
                            ? Math.max(8, Math.round((day.revenue / salesAnalytics.maxDayRevenue) * 100))
                            : 0
                        return (
                          <div
                            key={day.key}
                            className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                            title={`${day.label}: ${money(day.revenue)} (${day.orders} orders)`}
                          >
                            <span className="text-[10px] font-semibold text-neutral-600 opacity-0 transition-opacity group-hover:opacity-100">
                              {day.orders}
                            </span>
                            <div className="flex w-full flex-1 items-end">
                              <div
                                style={{ height: `${pct}%` }}
                                className={`w-full transition-all ${
                                  day.revenue > 0
                                    ? 'bg-brand group-hover:bg-navy'
                                    : 'h-1 bg-slate-200'
                                }`}
                              />
                            </div>
                            <span className="truncate text-[10px] font-semibold text-neutral-600">
                              {day.label.split(' ')[0]}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Order Pipeline Breakdown */}
                  <div className="lg:col-span-3">
                    <p className="mb-3 text-xs font-bold tracking-wider text-neutral-500 uppercase">
                      Order Status Breakdown
                    </p>
                    <div className="space-y-2.5 border border-slate-200 bg-[#f8fafc] p-3.5">
                      {salesAnalytics.statusCounts.map((row) => {
                        const share =
                          salesAnalytics.filteredTotalCount > 0
                            ? Math.round((row.count / salesAnalytics.filteredTotalCount) * 100)
                            : 0
                        return (
                          <div key={row.status} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-ink">{row.label}</span>
                              <span className="text-neutral-600">
                                <strong>{row.count}</strong> ({share}%)
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden bg-slate-200">
                              <div
                                style={{ width: `${share}%` }}
                                className="h-full bg-brand transition-all"
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Top Selling Products */}
                  <div className="lg:col-span-4">
                    <p className="mb-3 text-xs font-bold tracking-wider text-neutral-500 uppercase">
                      Top Selling Products
                    </p>
                    {salesAnalytics.topProducts.length === 0 ? (
                      <p className="border border-dashed border-slate-200 bg-[#f8fafc] p-6 text-center text-xs text-neutral-500">
                        Paid order items will appear here as sales come in.
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-200 border border-slate-200 bg-[#f8fafc] text-xs">
                        {salesAnalytics.topProducts.map((item, idx) => (
                          <li
                            key={`${item.name}-${idx}`}
                            className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-bold text-ink">
                                #{idx + 1} {item.name}
                              </p>
                              <p className="text-[11px] text-neutral-500">
                                {item.brand} · {item.units} {item.units === 1 ? 'unit' : 'units'} sold
                              </p>
                            </div>
                            <span className="shrink-0 font-bold text-brand">
                              {money(item.revenue)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </section>

              {/* Recent Orders + Low Stock */}
              <div className="grid gap-6 lg:grid-cols-12">
                <section className="border border-slate-200 bg-white p-5 lg:col-span-7">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold">Recent Orders</h2>
                    <button
                      type="button"
                      onClick={() => setTab('orders')}
                      className="text-xs font-bold text-brand hover:underline"
                    >
                      Manage all orders →
                    </button>
                  </div>
                  {orders.length === 0 ? (
                    <p className="border border-dashed border-slate-200 bg-[#f8fafc] p-6 text-center text-sm text-neutral-600">
                      No orders yet. Orders placed via Guest or Account Checkout appear here.
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-200 text-sm">
                      {orders.slice(0, 5).map((o) => {
                        const totalQty = o.items.reduce((sum, item) => sum + item.quantity, 0)
                        return (
                          <li key={o.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setOrderQuery(o.orderNumber)
                                setOrderStatusFilter('all')
                                setOrderPage(1)
                                setTab('orders')
                              }}
                              className="-mx-2 flex w-[calc(100%+1rem)] flex-wrap items-center justify-between gap-2 rounded px-2 py-3 text-left transition-colors hover:bg-slate-50"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-ink">{o.orderNumber}</span>
                                  <span className="bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase">
                                    {o.checkoutType}
                                  </span>
                                </div>
                                {o.items.length > 0 && (
                                  <p className="mt-0.5 truncate text-xs font-medium text-ink">
                                    {o.items
                                      .map((item) => `${item.productName} × ${item.quantity}`)
                                      .join(', ')}
                                  </p>
                                )}
                                <p className="text-xs text-neutral-600">
                                  {o.customerName} · Qty: {totalQty}
                                </p>
                              </div>
                              <div className="shrink-0 text-right">
                                <p className="font-bold">
                                  {formatMoney(
                                    o.totalAmount,
                                    o.currencyCode,
                                    o.currencyCode === 'USD' ? '$' : '₹'
                                  )}
                                </p>
                                <span
                                  className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase ${
                                    ORDER_STATUS_STYLE[o.orderStatus]
                                  }`}
                                >
                                  {o.orderStatus.replace('_', ' ')}
                                </span>
                              </div>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </section>

                <section className="border border-slate-200 bg-white p-5 lg:col-span-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold">Stock Watch</h2>
                    <button
                      type="button"
                      onClick={() => setTab('products')}
                      className="text-xs font-bold text-brand hover:underline"
                    >
                      Open products →
                    </button>
                  </div>
                  {stats.lowStockList.length === 0 ? (
                    <p className="border border-dashed border-slate-200 bg-[#f8fafc] p-6 text-center text-sm text-neutral-600">
                      All products have healthy inventory (&gt; 10 units).
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-200 text-sm">
                      {stats.lowStockList.slice(0, 5).map((p) => (
                        <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <Photo
                              src={p.primaryImageUrl}
                              alt={p.name}
                              className="size-9 shrink-0 bg-[#f3f4f6] object-contain p-1"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-semibold">{p.name}</p>
                              <p className="text-xs text-neutral-500">{p.sku}</p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                              {p.stockQty} left
                            </span>
                            <button
                              type="button"
                              onClick={() => setEditingProduct(toProductForm(p))}
                              className="border border-slate-300 px-2 py-1 text-xs font-semibold hover:border-brand"
                            >
                              Restock
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </div>
  )
}
