'use client'

import Link from 'next/link'
import { useState } from 'react'
import type { Category, Order, OrderStatus, Product } from '@/types/store'
import { formatMoney } from '@/lib/format'
import { Icon } from './Icons'
import { Photo } from './ProductVisuals'
import { DARK_BTN, SHELL, SiteShell } from './SiteHeaderFooter'

const STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'processing', label: 'Preparing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
]

export function TrackOrderClient({
  initialOrder,
  isNewOrder,
  products,
  categories,
}: {
  initialOrder: Order | null
  isNewOrder: boolean
  products: Product[]
  categories: Category[]
}) {
  const [order, setOrder] = useState<Order | null>(initialOrder)
  const [orderNumber, setOrderNumber] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [copiedTracking, setCopiedTracking] = useState(false)

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber, email }),
      })
      const data = (await res.json()) as { order?: Order; error?: string }
      if (!res.ok || !data.order) {
        throw new Error(data.error || 'Order not found.')
      }
      setOrder(data.order)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to find order.')
    } finally {
      setLoading(false)
    }
  }

  const symbol = order?.currencyCode === 'USD' ? '$' : '₹'
  const activeStepIndex = order
    ? STEPS.findIndex((s) => s.key === order.orderStatus)
    : -1

  return (
    <SiteShell products={products} categories={categories}>
      <div className={`${SHELL} py-8 lg:py-12`}>
        <div className="mb-8 border-b border-neutral-200 pb-5">
          <p className="text-xs font-bold tracking-[.17em] text-brand uppercase">
            Order Tracking
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {order ? `Order ${order.orderNumber}` : 'Track Your Order'}
          </h1>
        </div>

        {isNewOrder && order && (
          <div className="mb-8 flex items-start gap-3 border border-emerald-300 bg-emerald-50 p-5 text-emerald-950">
            <span className="mt-0.5 text-emerald-700">
              <Icon name="check" size={20} />
            </span>
            <div>
              <p className="font-display text-lg font-bold">
                Thank you, {order.customerName}! Your order is confirmed.
              </p>
              <p className="mt-1 text-sm">
                A confirmation email has been queued to{' '}
                <strong>{order.customerEmail}</strong>. Bookmark this page to track your dispatch.
              </p>
            </div>
          </div>
        )}

        {!order ? (
          <div className="mx-auto max-w-lg border border-slate-200 bg-[#f8fafc] p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold">Guest &amp; Customer Lookup</h2>
            <p className="mt-1 text-sm text-neutral-600">
              Enter your order number (e.g. <code>MM-2026-123456</code>) and the email used at checkout.
            </p>
            <form onSubmit={handleLookup} className="mt-5 space-y-4">
              <label className="block text-sm">
                <span className="mb-1 block font-semibold">Order Number</span>
                <input
                  required
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="MM-2026-..."
                  className="min-h-11 w-full border border-neutral-300 bg-white px-3"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-semibold">Email Address</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="min-h-11 w-full border border-neutral-300 bg-white px-3"
                />
              </label>
              {error && (
                <p role="alert" className="border border-red-300 bg-red-50 p-3 text-sm text-red-800">
                  {error}
                </p>
              )}
              <button type="submit" disabled={loading} className={`${DARK_BTN} w-full bg-brand hover:bg-navy`}>
                {loading ? 'Searching...' : 'Find Order'} <Icon name="arrow" size={16} />
              </button>
            </form>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="border border-slate-200 bg-[#f8fafc] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold tracking-widest text-brand uppercase">
                    Live Fulfillment Status
                  </p>
                  <span className="bg-ink px-2.5 py-1 text-xs font-bold text-white uppercase">
                    {order.orderStatus.replace('_', ' ')}
                  </span>
                </div>

                {order.orderStatus === 'cancelled' ? (
                  <p className="mt-4 text-sm font-semibold text-red-700">
                    This order has been cancelled.
                  </p>
                ) : (
                  <div className="mt-5 grid grid-cols-4 gap-2">
                    {STEPS.map((step, idx) => {
                      const done = activeStepIndex >= idx
                      return (
                        <div key={step.key} className="space-y-2">
                          <div
                            className={`h-2 ${done ? 'bg-brand' : 'bg-slate-200'}`}
                          />
                          <p
                            className={`text-xs font-semibold ${
                              done ? 'text-ink' : 'text-neutral-500'
                            }`}
                          >
                            {step.label}
                          </p>
                        </div>
                      )
                    })}
                  </div>
                )}

                {(order.trackingNumber || order.trackingCarrier) && (
                  <div className="mt-5 border-t border-slate-200 pt-4 text-sm">
                    <span className="text-neutral-600">Courier Tracking:</span>{' '}
                    {order.trackingCarrier && /^https?:\/\//i.test(order.trackingCarrier.trim()) ? (
                      <a
                        href={order.trackingCarrier.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-brand underline"
                      >
                        Track on Courier Website
                      </a>
                    ) : (
                      <strong>{order.trackingCarrier || 'Courier'}</strong>
                    )}
                    {order.trackingNumber && (
                      <>
                        {' '}— <code className="bg-white px-2 py-0.5 font-bold">{order.trackingNumber}</code>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(order.trackingNumber || '')
                            setCopiedTracking(true)
                            window.setTimeout(() => setCopiedTracking(false), 2000)
                          }}
                          className="ml-2 inline-flex items-center rounded border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-semibold text-ink hover:border-brand hover:text-brand"
                        >
                          {copiedTracking ? 'Copied!' : 'Copy Tracking ID'}
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="border border-slate-200 p-5">
                <h2 className="mb-4 font-display text-xl font-bold">Items Ordered</h2>
                <ul className="divide-y divide-slate-200">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex items-center gap-4 py-3">
                      <Photo
                        src={item.imageUrl}
                        alt={item.productName}
                        className="size-16 shrink-0 bg-[#f3f4f6] object-contain p-2"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold">{item.productName}</p>
                        <p className="text-xs text-neutral-600">
                          {item.brandName} · SKU {item.sku} · Qty {item.quantity}
                        </p>
                      </div>
                      <span className="font-bold">
                        {formatMoney(item.lineTotal, order.currencyCode, symbol)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <aside className="space-y-5 lg:col-span-5">
              <div className="border border-slate-200 p-5 text-sm">
                <h2 className="font-display text-lg font-bold">Payment &amp; Totals</h2>
                <dl className="mt-3 space-y-2">
                  <div className="flex justify-between">
                    <dt className="text-neutral-600">Checkout Type</dt>
                    <dd className="font-semibold capitalize">{order.checkoutType}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-neutral-600">Payment Status</dt>
                    <dd className="font-semibold uppercase">{order.paymentStatus}</dd>
                  </div>
                  {order.razorpayPaymentId && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-neutral-600">Payment ID</dt>
                      <dd className="truncate font-mono text-xs">{order.razorpayPaymentId}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-neutral-600">Subtotal</dt>
                    <dd>{formatMoney(order.subtotal, order.currencyCode, symbol)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-neutral-600">Shipping</dt>
                    <dd>
                      {order.shippingFee === 0
                        ? 'Complimentary'
                        : formatMoney(order.shippingFee, order.currencyCode, symbol)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold">
                    <dt>Total</dt>
                    <dd>{formatMoney(order.totalAmount, order.currencyCode, symbol)}</dd>
                  </div>
                </dl>
              </div>

              <div className="border border-slate-200 p-5 text-sm">
                <h2 className="font-display text-lg font-bold">Delivery Details</h2>
                <p className="mt-2 font-semibold">{order.customerName}</p>
                <p className="text-neutral-600">{order.customerEmail} · {order.customerPhone}</p>
                <p className="mt-2 text-neutral-700">
                  {order.shippingLine1}
                  {order.shippingLine2 ? `, ${order.shippingLine2}` : ''}
                  <br />
                  {order.shippingCity}, {order.shippingState} {order.shippingPostalCode}
                  <br />
                  {order.shippingCountry}
                </p>
              </div>

              <Link href="/" className={`${DARK_BTN} w-full`}>
                Continue shopping <Icon name="arrow" size={16} />
              </Link>
            </aside>
          </div>
        )}
      </div>
    </SiteShell>
  )
}

