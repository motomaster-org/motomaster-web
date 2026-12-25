'use client'

import { useState } from 'react'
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
import { ImageDropzone, ORDER_STATUS_STYLE, emptyProductForm, toProductForm } from '../helpers'
import { useAdminTab } from '../AdminTabContext'
import { downloadOrderInvoicesPdf, downloadShippingLabelsPdf } from '../orderPdf'

export function OrdersTab() {
  const {
    settings,
    orders,
    money,
    notify,
    orderQuery,
    setOrderQuery,
    orderStatusFilter,
    setOrderStatusFilter,
    orderPage,
    setOrderPage,
    orderDrafts,
    setOrderDrafts,
    updatingOrderId,
    stats,
    filteredOrders,
    totalOrderPages,
    paginatedOrders,
    ORDERS_PER_PAGE,
    handleUpdateOrder,
  } = useAdminTab()

  const [selectedOrderIds, setSelectedOrderIds] = useState<number[]>([])
  const allPageSelected =
    paginatedOrders.length > 0 && paginatedOrders.every((o) => selectedOrderIds.includes(o.id))
  const targetBulkOrders =
    selectedOrderIds.length > 0
      ? filteredOrders.filter((o) => selectedOrderIds.includes(o.id))
      : filteredOrders

  function toggleSelectOrder(orderId: number) {
    setSelectedOrderIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    )
  }

  function toggleSelectPage() {
    if (allPageSelected) {
      const pageSet = new Set(paginatedOrders.map((o) => o.id))
      setSelectedOrderIds((prev) => prev.filter((id) => !pageSet.has(id)))
    } else {
      setSelectedOrderIds((prev) =>
        Array.from(new Set([...prev, ...paginatedOrders.map((o) => o.id)]))
      )
    }
  }


  return (
<div className="space-y-4">
              {/* Orders Overview Boxes */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="border border-slate-200 border-t-2 border-t-brand bg-white p-4">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Total Orders
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-ink">
                    {stats.totalOrders}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    {stats.paidCount} paid · {stats.pendingPaymentCount} pending
                  </p>
                </div>
                <div className="border border-slate-200 border-t-2 border-t-amber-500 bg-white p-4">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Open / Processing
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-ink">
                    {stats.openOrders}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">Confirmed or packing</p>
                </div>
                <div className="border border-slate-200 border-t-2 border-t-emerald-600 bg-white p-4">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Shipped &amp; Delivered
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-ink">
                    {orders.filter((o) => ['shipped', 'delivered'].includes(o.orderStatus)).length}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">Fulfilled orders</p>
                </div>
                <div className="border border-slate-200 border-t-2 border-t-navy bg-white p-4">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Paid Revenue
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-ink">
                    {money(stats.revenue)}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    Pending: {money(stats.pendingRevenue)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-white p-4">
                <input
                  type="search"
                  value={orderQuery}
                  onChange={(e) => setOrderQuery(e.target.value)}
                  placeholder="Search order #, customer name, email or phone..."
                  className="min-h-10 w-full border border-slate-300 bg-[#f8fafc] px-3 text-sm sm:max-w-xs"
                />
                <div className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
                  {(
                    [
                      ['all', 'All'],
                      ['confirmed', 'Confirmed'],
                      ['processing', 'Processing'],
                      ['shipped', 'Shipped'],
                      ['delivered', 'Delivered'],
                      ['pending_payment', 'Pending Pay'],
                      ['cancelled', 'Cancelled'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setOrderStatusFilter(key)}
                      className={`min-h-9 shrink-0 px-3 text-xs font-bold ${
                        orderStatusFilter === key
                          ? 'bg-ink text-white'
                          : 'border border-slate-200 bg-white text-neutral-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <p className="border border-slate-200 bg-white p-8 text-center text-sm text-neutral-600">
                  No orders match the current filter.
                </p>
              ) : (
                <div className="space-y-4">
                  {/* Bulk PDF Download Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-white px-4 py-3">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
                      <input
                        type="checkbox"
                        checked={allPageSelected}
                        onChange={toggleSelectPage}
                        className="size-4 accent-brand"
                      />
                      <span>
                        {selectedOrderIds.length > 0
                          ? `${selectedOrderIds.length} selected`
                          : `Select page (${paginatedOrders.length})`}
                      </span>
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      {selectedOrderIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedOrderIds([])}
                          className="min-h-8 border border-slate-300 bg-white px-2.5 text-xs font-semibold text-neutral-600 hover:border-ink"
                        >
                          Clear
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          downloadOrderInvoicesPdf(targetBulkOrders, settings)
                          notify(
                            `Downloaded Invoices PDF for ${targetBulkOrders.length} order(s).`
                          )
                        }}
                        className="min-h-8 border border-slate-300 bg-white px-3 text-xs font-bold text-ink hover:border-brand hover:text-brand"
                      >
                        Invoices PDF ({targetBulkOrders.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          downloadShippingLabelsPdf(targetBulkOrders, settings)
                          notify(
                            `Downloaded Shipping Labels PDF for ${targetBulkOrders.length} order(s).`
                          )
                        }}
                        className="min-h-8 bg-brand px-3 text-xs font-bold text-white hover:bg-navy"
                      >
                        Shipping Labels PDF ({targetBulkOrders.length})
                      </button>
                    </div>
                  </div>

                  {paginatedOrders.map((order) => {
                    const draft = orderDrafts[order.id] || {
                      status: order.orderStatus,
                      paymentStatus: order.paymentStatus,
                      carrier: order.trackingCarrier || '',
                      tracking: order.trackingNumber || '',
                      notify: true,
                    }
                    const isChecked = selectedOrderIds.includes(order.id)
                    return (
                      <article key={order.id} className="border border-slate-200 bg-white p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleSelectOrder(order.id)}
                                aria-label={`Select order ${order.orderNumber}`}
                                className="size-4 accent-brand"
                              />
                              <span className="font-display text-lg font-bold">
                                {order.orderNumber}
                              </span>
                              <span className="bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase">
                                {order.checkoutType}
                              </span>
                              <span
                                className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  order.paymentStatus === 'paid'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                Pay: {order.paymentStatus}
                              </span>
                              <span
                                className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  ORDER_STATUS_STYLE[order.orderStatus]
                                }`}
                              >
                                {order.orderStatus.replace('_', ' ')}
                              </span>
                            </div>
                            <p className="mt-1.5 text-sm font-semibold">{order.customerName}</p>
                            <p className="text-xs text-neutral-600">
                              {order.customerEmail} · {order.customerPhone}
                            </p>
                            <p className="text-xs text-neutral-500">
                              {order.shippingLine1}
                              {order.shippingLine2 ? `, ${order.shippingLine2}` : ''},{' '}
                              {order.shippingCity}, {order.shippingState} {order.shippingPostalCode}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-display text-2xl font-bold">
                              {formatMoney(
                                order.totalAmount,
                                order.currencyCode,
                                order.currencyCode === 'USD' ? '$' : '₹'
                              )}
                            </p>
                            <p className="text-xs text-neutral-500">
                              {new Date(order.createdAt).toLocaleString()}
                            </p>
                            {order.razorpayPaymentId && (
                              <p className="mt-1 font-mono text-[11px] text-neutral-500">
                                {order.razorpayPaymentId}
                              </p>
                            )}
                            <div className="mt-2 flex flex-wrap justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => downloadOrderInvoicesPdf([order], settings)}
                                className="min-h-7 border border-slate-300 bg-white px-2.5 text-[11px] font-semibold text-ink hover:border-brand hover:text-brand"
                              >
                                Invoice PDF
                              </button>
                              <button
                                type="button"
                                onClick={() => downloadShippingLabelsPdf([order], settings)}
                                className="min-h-7 border border-slate-300 bg-white px-2.5 text-[11px] font-semibold text-ink hover:border-brand hover:text-brand"
                              >
                                Shipping Label PDF
                              </button>
                            </div>
                          </div>
                        </div>

                        <ul className="my-3 divide-y divide-slate-100 text-sm">
                          {order.items.map((item) => (
                            <li key={item.id} className="flex items-center justify-between gap-3 py-2">
                              <div className="flex items-center gap-3">
                                <Photo
                                  src={item.imageUrl}
                                  alt={item.productName}
                                  className="size-10 bg-[#f3f4f6] object-contain p-1"
                                />
                                <span>
                                  <strong>{item.brandName}</strong> {item.productName} ×{' '}
                                  {item.quantity}
                                </span>
                              </div>
                              <span className="font-bold">
                                {formatMoney(
                                  item.lineTotal,
                                  order.currencyCode,
                                  order.currencyCode === 'USD' ? '$' : '₹'
                                )}
                              </span>
                            </li>
                          ))}
                        </ul>

                        {order.orderNotes && (
                          <p className="mb-3 border-l-2 border-brand bg-[#f8fafc] px-3 py-2 text-xs text-neutral-700">
                            <strong>Customer Note:</strong> {order.orderNotes}
                          </p>
                        )}

                        <div
                          className={`mt-4 grid gap-2.5 border-t border-slate-200 bg-[#f8fafc] p-3.5 sm:grid-cols-2 ${
                            draft.status === 'shipped'
                              ? 'lg:grid-cols-6'
                              : draft.status === 'cancelled'
                                ? 'lg:grid-cols-5'
                                : 'lg:grid-cols-4'
                          }`}
                        >
                          <select
                            value={draft.status}
                            onChange={(e) =>
                              setOrderDrafts((prev) => ({
                                ...prev,
                                [order.id]: {
                                  ...draft,
                                  status: e.target.value as OrderStatus,
                                },
                              }))
                            }
                            className="min-h-10 border border-slate-300 bg-white px-2.5 text-xs font-semibold"
                          >
                            <option value="pending_payment">Pending Payment</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="processing">Processing</option>
                            <option value="shipped">Shipped</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                          <select
                            value={draft.paymentStatus}
                            onChange={(e) =>
                              setOrderDrafts((prev) => ({
                                ...prev,
                                [order.id]: {
                                  ...draft,
                                  paymentStatus: e.target.value as PaymentStatus,
                                },
                              }))
                            }
                            className="min-h-10 border border-slate-300 bg-white px-2.5 text-xs font-semibold"
                          >
                            <option value="pending">Pay: Pending</option>
                            <option value="paid">Pay: Paid</option>
                            <option value="failed">Pay: Failed</option>
                            <option value="refunded">Pay: Refunded</option>
                          </select>
                          {draft.status === 'shipped' && (
                            <>
                              <input
                                value={draft.carrier}
                                onChange={(e) =>
                                  setOrderDrafts((prev) => ({
                                    ...prev,
                                    [order.id]: { ...draft, carrier: e.target.value },
                                  }))
                                }
                                placeholder="Courier Link (e.g. https://www.indiapost.gov.in/)"
                                className="min-h-10 border border-slate-300 bg-white px-2.5 text-xs"
                              />
                              <input
                                value={draft.tracking}
                                onChange={(e) =>
                                  setOrderDrafts((prev) => ({
                                    ...prev,
                                    [order.id]: { ...draft, tracking: e.target.value },
                                  }))
                                }
                                placeholder="Tracking Number"
                                className="min-h-10 border border-slate-300 bg-white px-2.5 text-xs"
                              />
                            </>
                          )}
                          {draft.status === 'cancelled' && (
                            <input
                              value={draft.cancelReason ?? ''}
                              onChange={(e) =>
                                setOrderDrafts((prev) => ({
                                  ...prev,
                                  [order.id]: { ...draft, cancelReason: e.target.value },
                                }))
                              }
                              placeholder="Cancellation reason (sent in email)"
                              className="min-h-10 border border-slate-300 bg-white px-2.5 text-xs"
                            />
                          )}
                          <label className="flex min-h-10 items-center gap-2 px-1 text-xs font-medium">
                            <input
                              type="checkbox"
                              checked={draft.notify}
                              onChange={(e) =>
                                setOrderDrafts((prev) => ({
                                  ...prev,
                                  [order.id]: { ...draft, notify: e.target.checked },
                                }))
                              }
                              className="size-4 accent-brand"
                            />
                            Send Order Update Email
                          </label>
                          <button
                            type="button"
                            disabled={updatingOrderId === order.id}
                            onClick={() => handleUpdateOrder(order)}
                            className="min-h-10 bg-brand px-4 text-xs font-bold text-white hover:bg-navy disabled:opacity-50"
                          >
                            {updatingOrderId === order.id ? 'Updating...' : 'Update Order'}
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}

              {filteredOrders.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-white px-4 py-3 text-xs">
                  <p className="text-neutral-600">
                    Showing{' '}
                    <strong className="text-ink">
                      {(Math.min(orderPage, totalOrderPages) - 1) * ORDERS_PER_PAGE + 1}
                    </strong>
                    –
                    <strong className="text-ink">
                      {Math.min(
                        Math.min(orderPage, totalOrderPages) * ORDERS_PER_PAGE,
                        filteredOrders.length
                      )}
                    </strong>{' '}
                    of <strong className="text-ink">{filteredOrders.length}</strong> orders
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={orderPage <= 1}
                      onClick={() => setOrderPage((p) => Math.max(1, p - 1))}
                      className="min-h-8 border border-slate-300 bg-white px-2.5 font-semibold text-ink hover:border-brand disabled:opacity-40"
                    >
                      Previous
                    </button>
                    {Array.from({ length: totalOrderPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={`ord-page-${pageNum}`}
                        type="button"
                        onClick={() => setOrderPage(pageNum)}
                        className={`min-h-8 min-w-8 border px-2 font-bold ${
                          Math.min(orderPage, totalOrderPages) === pageNum
                            ? 'border-ink bg-ink text-white'
                            : 'border-slate-200 bg-white text-neutral-700 hover:border-brand'
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={orderPage >= totalOrderPages}
                      onClick={() => setOrderPage((p) => Math.min(totalOrderPages, p + 1))}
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
