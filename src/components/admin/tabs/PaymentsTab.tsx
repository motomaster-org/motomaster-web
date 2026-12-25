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

export function PaymentsTab() {
  const {
    integrations,
    orders,
    setTab,
    money,
    setOrderQuery,
    setOrderStatusFilter,
    paymentFilter,
    setPaymentFilter,
    paymentQuery,
    setPaymentQuery,
    syncingPaymentId,
    stats,
    filteredPayments,
    handlePaymentAction,
  } = useAdminTab()


  return (
<div className="space-y-5">
              {/* Payment KPI Summary Cards */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                <button
                  type="button"
                  onClick={() => setPaymentFilter('paid')}
                  className={`border border-slate-200 border-t-2 border-t-emerald-600 bg-white p-4 text-left transition-colors hover:bg-[#f8fafc] ${
                    paymentFilter === 'paid' ? 'ring-2 ring-emerald-600' : ''
                  }`}
                >
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Payment Succeeded
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-bold text-emerald-700 sm:text-3xl">
                    {stats.paidCount}
                  </p>
                  <p className="mt-1 text-xs text-neutral-600">
                    {money(stats.revenue)} captured
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentFilter('pending')}
                  className={`border border-slate-200 border-t-2 border-t-amber-500 bg-white p-4 text-left transition-colors hover:bg-[#f8fafc] ${
                    paymentFilter === 'pending' ? 'ring-2 ring-amber-500' : ''
                  }`}
                >
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Pending Payment
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-bold text-amber-700 sm:text-3xl">
                    {stats.pendingPaymentCount}
                  </p>
                  <p className="mt-1 text-xs text-neutral-600">
                    {money(stats.pendingRevenue)} awaiting capture
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentFilter('failed')}
                  className={`border border-slate-200 border-t-2 border-t-red-500 bg-white p-4 text-left transition-colors hover:bg-[#f8fafc] ${
                    paymentFilter === 'failed' ? 'ring-2 ring-red-500' : ''
                  }`}
                >
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Failed / Refunded
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-bold text-ink sm:text-3xl">
                    {stats.failedOrRefundedCount}
                  </p>
                  <p className="mt-1 text-xs text-neutral-600">Review retries &amp; refunds</p>
                </button>

                <div className="border border-slate-200 border-t-2 border-t-brand bg-white p-4">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Gateway Mode
                  </p>
                  <p className="mt-1.5 font-display text-xl font-bold text-ink sm:text-2xl">
                    {integrations.razorpay ? 'Gateway Live' : 'Sandbox Demo'}
                  </p>
                  <p className="mt-1 text-xs text-neutral-600">
                    {integrations.razorpay
                      ? 'API signature + live verify enabled'
                      : 'Gateway keys pending in .env'}
                  </p>
                </div>
              </div>

              {/* Filters & Search */}
              <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-white p-4">
                <input
                  type="search"
                  value={paymentQuery}
                  onChange={(e) => setPaymentQuery(e.target.value)}
                  placeholder="Search order #, payment/order ID, customer..."
                  className="min-h-10 w-full border border-slate-300 bg-[#f8fafc] px-3 text-sm sm:max-w-sm"
                />
                <div className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
                  {(
                    [
                      ['all', `All (${orders.length})`],
                      ['paid', `Succeeded (${stats.paidCount})`],
                      ['pending', `Pending (${stats.pendingPaymentCount})`],
                      ['failed', 'Failed'],
                      ['refunded', 'Refunded'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPaymentFilter(key)}
                      className={`min-h-9 shrink-0 px-3 text-xs font-bold ${
                        paymentFilter === key
                          ? 'bg-ink text-white'
                          : 'border border-slate-200 bg-white text-neutral-700 hover:border-ink'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Transactions List */}
              {filteredPayments.length === 0 ? (
                <p className="border border-slate-200 bg-white p-8 text-center text-sm text-neutral-600">
                  No transactions match the selected filter.
                </p>
              ) : (
                <>
                  {/* Mobile Card View */}
                  <div className="grid gap-3 md:hidden">
                    {filteredPayments.map((order) => {
                      const isLiveRp =
                        Boolean(order.razorpayOrderId) &&
                        !order.razorpayOrderId?.startsWith('order_demo_')
                      return (
                        <article
                          key={order.id}
                          className="space-y-3 border border-slate-200 bg-white p-4 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                            <div className="min-w-0">
                              <p className="font-display text-base font-bold">{order.orderNumber}</p>
                              <p className="text-[11px] text-neutral-500">
                                {new Date(order.createdAt).toLocaleString()}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-display text-base font-bold">
                                {formatMoney(
                                  order.totalAmount,
                                  order.currencyCode,
                                  order.currencyCode === 'USD' ? '$' : '₹'
                                )}
                              </p>
                              <span
                                className={`mt-1 inline-block px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  order.paymentStatus === 'paid'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : order.paymentStatus === 'pending'
                                      ? 'bg-amber-100 text-amber-900'
                                      : order.paymentStatus === 'failed'
                                        ? 'bg-red-100 text-red-800'
                                        : 'bg-slate-200 text-slate-800'
                                }`}
                              >
                                {order.paymentStatus === 'paid' ? 'Succeeded' : order.paymentStatus}
                              </span>
                            </div>
                          </div>

                          <div className="space-y-1 text-neutral-700">
                            <p className="font-semibold text-ink">{order.customerName}</p>
                            <p className="truncate text-neutral-500">{order.customerEmail}</p>
                            <p className="truncate font-mono text-[11px] text-neutral-600">
                              Order ID: {order.razorpayOrderId || '—'}
                            </p>
                            <p className="truncate font-mono text-[11px] text-neutral-600">
                              Payment ID: {order.razorpayPaymentId || 'Pending'}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {order.paymentStatus !== 'paid' &&
                              integrations.razorpay &&
                              isLiveRp && (
                                <button
                                  type="button"
                                  disabled={syncingPaymentId === order.id}
                                  onClick={() => handlePaymentAction(order, 'verify_razorpay')}
                                  className="min-h-9 flex-1 border border-brand px-2.5 text-[11px] font-bold text-brand hover:bg-brand hover:text-white disabled:opacity-50"
                                >
                                  {syncingPaymentId === order.id
                                    ? 'Checking...'
                                    : 'Verify Payment'}
                                </button>
                              )}
                            {order.paymentStatus !== 'paid' && (
                              <button
                                type="button"
                                disabled={syncingPaymentId === order.id}
                                onClick={() => handlePaymentAction(order, 'mark_paid')}
                                className="min-h-9 flex-1 bg-emerald-700 px-2.5 text-[11px] font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                              >
                                Mark Succeeded
                              </button>
                            )}
                            {order.paymentStatus === 'pending' && (
                              <button
                                type="button"
                                disabled={syncingPaymentId === order.id}
                                onClick={() => handlePaymentAction(order, 'mark_failed')}
                                className="min-h-9 border border-red-200 px-2.5 text-[11px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                              >
                                Mark Failed
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setOrderQuery(order.orderNumber)
                                setOrderStatusFilter('all')
                                setTab('orders')
                              }}
                              className="min-h-9 border border-slate-300 px-3 text-[11px] font-semibold hover:border-ink"
                            >
                              View Order
                            </button>
                          </div>
                        </article>
                      )
                    })}
                  </div>

                  {/* Desktop Table View */}
                  <div className="hidden overflow-x-auto border border-slate-200 bg-white md:block">
                    <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="border-b border-slate-200 bg-[#f8fafc] text-[11px] font-bold tracking-wider text-neutral-600 uppercase">
                      <tr>
                        <th className="px-4 py-3">Order &amp; Date</th>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Transaction IDs</th>
                        <th className="px-4 py-3">Payment Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredPayments.map((order) => {
                        const isLiveRp =
                          Boolean(order.razorpayOrderId) &&
                          !order.razorpayOrderId?.startsWith('order_demo_')
                        return (
                          <tr key={order.id} className="hover:bg-[#f8fafc]">
                            <td className="px-4 py-3 align-top">
                              <p className="font-display font-bold">{order.orderNumber}</p>
                              <p className="text-[11px] text-neutral-500">
                                {new Date(order.createdAt).toLocaleString()}
                              </p>
                              <span className="mt-1 inline-block bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase">
                                {order.paymentProvider === 'razorpay' ? 'Online' : 'Demo'} ·{' '}
                                {order.checkoutType}
                              </span>
                            </td>
                            <td className="px-4 py-3 align-top">
                              <p className="font-semibold">{order.customerName}</p>
                              <p className="text-xs text-neutral-500">{order.customerEmail}</p>
                              <p className="text-xs text-neutral-500">{order.customerPhone}</p>
                            </td>
                            <td className="px-4 py-3 align-top font-bold">
                              {formatMoney(
                                order.totalAmount,
                                order.currencyCode,
                                order.currencyCode === 'USD' ? '$' : '₹'
                              )}
                            </td>
                            <td className="px-4 py-3 align-top font-mono text-[11px] text-neutral-600">
                              <p>
                                Order: {order.razorpayOrderId || <span className="text-neutral-400">—</span>}
                              </p>
                              <p className="mt-0.5">
                                Pay: {order.razorpayPaymentId || <span className="text-neutral-400">Pending</span>}
                              </p>
                            </td>
                            <td className="px-4 py-3 align-top">
                              <span
                                className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  order.paymentStatus === 'paid'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : order.paymentStatus === 'pending'
                                      ? 'bg-amber-100 text-amber-900'
                                      : order.paymentStatus === 'failed'
                                        ? 'bg-red-100 text-red-800'
                                        : 'bg-slate-200 text-slate-800'
                                }`}
                              >
                                {order.paymentStatus === 'paid'
                                  ? 'Succeeded'
                                  : order.paymentStatus}
                              </span>
                              <p className="mt-1 text-[11px] text-neutral-500">
                                Order: {order.orderStatus.replace('_', ' ')}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-right align-top">
                              <div className="inline-flex flex-wrap justify-end gap-1.5">
                                {order.paymentStatus !== 'paid' &&
                                  integrations.razorpay &&
                                  isLiveRp && (
                                    <button
                                      type="button"
                                      disabled={syncingPaymentId === order.id}
                                      onClick={() => handlePaymentAction(order, 'verify_razorpay')}
                                      className="border border-brand px-2.5 py-1 text-[11px] font-bold text-brand hover:bg-brand hover:text-white disabled:opacity-50"
                                    >
                                      {syncingPaymentId === order.id
                                        ? 'Checking...'
                                        : 'Verify Payment'}
                                    </button>
                                  )}
                                {order.paymentStatus !== 'paid' && (
                                  <button
                                    type="button"
                                    disabled={syncingPaymentId === order.id}
                                    onClick={() => handlePaymentAction(order, 'mark_paid')}
                                    className="bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                                  >
                                    Mark Succeeded
                                  </button>
                                )}
                                {order.paymentStatus === 'pending' && (
                                  <button
                                    type="button"
                                    disabled={syncingPaymentId === order.id}
                                    onClick={() => handlePaymentAction(order, 'mark_failed')}
                                    className="border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                                  >
                                    Mark Failed
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOrderQuery(order.orderNumber)
                                    setOrderStatusFilter('all')
                                    setTab('orders')
                                  }}
                                  className="border border-slate-300 px-2.5 py-1 text-[11px] font-semibold hover:border-ink"
                                >
                                  View Order
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                  </div>
                </>
              )}
            </div>
  )
}
