'use client'

import { useState } from 'react'
import { formatMoney } from '@/lib/format'
import type { Order, OrderStatus } from '@/types/store'
import { Icon } from './Icons'
import { Photo } from './ProductVisuals'
import { DARK_BTN } from './SiteHeaderFooter'

const STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'processing', label: 'Preparing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
]

export function TrackOrderDrawer() {
  const [order, setOrder] = useState<Order | null>(null)
  const [orderNumber, setOrderNumber] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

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

  const activeStepIndex = order
    ? STEPS.findIndex((s) => s.key === order.orderStatus)
    : -1

  return (
    <div className="flex flex-1 flex-col px-5 py-5 sm:px-7">
      {!order ? (
        <div className="rounded-lg bg-white p-5">
          <p className="font-display text-lg font-bold text-ink">Guest &amp; Customer Lookup</p>
          <p className="mt-1 text-sm text-neutral-600">
            Enter your order number and the email used at checkout.
          </p>
          <form onSubmit={handleLookup} className="mt-5 space-y-4">
            <label className="block text-sm">
              <span className="mb-1 block font-semibold">Order Number</span>
              <input
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="Enter order number"
                className="min-h-11 w-full rounded-lg bg-[#f8fafc] px-3"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-semibold">Email Address</span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email address"
                className="min-h-11 w-full rounded-lg bg-[#f8fafc] px-3"
              />
            </label>
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className={`${DARK_BTN} w-full bg-brand hover:bg-navy`}
            >
              {loading ? 'Searching...' : 'Find Order'} <Icon name="arrow" size={16} />
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-lg bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-base font-bold text-ink">
                Order {order.orderNumber}
              </p>
              <span className="rounded-md bg-ink px-2.5 py-1 text-[11px] font-bold text-white uppercase">
                {order.orderStatus.replace('_', ' ')}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-4 gap-1.5">
              {STEPS.map((step, idx) => {
                const done = activeStepIndex >= idx
                return (
                  <div key={step.key} className="text-center">
                    <div
                      className={`h-1.5 w-full rounded-full ${
                        done ? 'bg-brand' : 'bg-slate-200'
                      }`}
                    />
                    <p
                      className={`mt-1.5 text-[11px] font-semibold ${
                        done ? 'text-brand' : 'text-neutral-400'
                      }`}
                    >
                      {step.label}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="rounded-lg bg-white p-4">
            <p className="mb-3 text-xs font-bold tracking-wider text-neutral-500 uppercase">
              Items ({order.items.length})
            </p>
            <ul className="space-y-3">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-3">
                  {item.imageUrl && (
                    <Photo
                      src={item.imageUrl}
                      alt={item.productName}
                      className="size-12 shrink-0 rounded-md bg-[#f8fafc] object-contain p-1"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{item.productName}</p>
                    <p className="text-xs text-neutral-600">Qty {item.quantity}</p>
                  </div>
                  <span className="text-sm font-bold text-ink">
                    {formatMoney(item.lineTotal, order.currencyCode)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex justify-between pt-3 text-sm font-bold">
              <span>Total</span>
              <span className="text-brand">{formatMoney(order.totalAmount, order.currencyCode)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setOrder(null)
              setError('')
            }}
            className="flex min-h-11 w-full items-center justify-center rounded-lg bg-white text-sm font-semibold text-ink transition-colors hover:text-brand"
          >
            Track another order
          </button>
        </div>
      )}
    </div>
  )
}
