'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import type { Category, CustomerAddress, Product } from '@/types/store'
import { Icon } from './Icons'
import { ProductPhoto } from './ProductVisuals'
import { DARK_BTN, SHELL, SiteShell } from './SiteHeaderFooter'
import { resolveBagLines, useStore } from './StoreContext'

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void
      on: (event: string, cb: (resp: unknown) => void) => void
    }
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true)
      return
    }
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

export function CheckoutClient({
  products,
  categories,
  initialAddresses,
}: {
  products: Product[]
  categories: Category[]
  initialAddresses: CustomerAddress[]
}) {
  const router = useRouter()
  const { settings, user, bag, updateBag, clearBag, money } = useStore()

  const [checkoutMode, setCheckoutMode] = useState<'guest' | 'account'>(
    user ? 'account' : 'guest'
  )
  const [selectedAddressId, setSelectedAddressId] = useState<number | 'new'>(
    initialAddresses[0]?.id ?? 'new'
  )
  const [saveAddress, setSaveAddress] = useState(true)
  const [addressLabel, setAddressLabel] = useState('Home')

  const [customerName, setCustomerName] = useState(user?.name || '')
  const [customerEmail, setCustomerEmail] = useState(user?.email || '')
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '')

  useEffect(() => {
    if (user) {
      setCheckoutMode('account')
      setSaveAddress(true)
      setCustomerName((prev) => prev || user.name)
      setCustomerEmail((prev) => prev || user.email)
      setCustomerPhone((prev) => prev || user.phone || '')
    }
  }, [user])
  const [line1, setLine1] = useState('')
  const [line2, setLine2] = useState('')
  const [city, setCity] = useState('')
  const [stateName, setStateName] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [country, setCountry] = useState('India')
  const [notes, setNotes] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [demoOrderPrompt, setDemoOrderPrompt] = useState<{
    orderId: number
    orderNumber: string
    razorpayOrderId: string
    totalAmount: number
  } | null>(null)

  useEffect(() => {
    if (selectedAddressId === 'new') return
    const addr = initialAddresses.find((a) => a.id === selectedAddressId)
    if (!addr) return
    setCustomerName(addr.fullName)
    setCustomerPhone(addr.phone)
    setLine1(addr.line1)
    setLine2(addr.line2 || '')
    setCity(addr.city)
    setStateName(addr.state)
    setPostalCode(addr.postalCode)
    setCountry(addr.country)
  }, [selectedAddressId, initialAddresses])

  const bagItems = useMemo(() => resolveBagLines(bag, products), [products, bag])

  const subtotal = useMemo(
    () => bagItems.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0),
    [bagItems]
  )
  const shippingFee = subtotal >= settings.freeShippingThreshold || subtotal === 0 ? 0 : settings.shippingFee
  const total = subtotal + shippingFee

  async function verifyAndFinish(payload: {
    orderId: number
    razorpayOrderId: string
    razorpayPaymentId: string
    razorpaySignature: string
    demoConfirm?: boolean
  }) {
    const verifyRes = await fetch('/api/checkout/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const verifyData = (await verifyRes.json()) as {
      order?: { trackingToken: string }
      error?: string
    }
    if (!verifyRes.ok || !verifyData.order) {
      throw new Error(verifyData.error || 'Payment verification failed.')
    }
    clearBag()
    router.push(`/orders/track?token=${encodeURIComponent(verifyData.order.trackingToken)}&new=1`)
  }

  async function handleCheckoutSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const res = await fetch('/api/checkout/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          checkoutMode: user && checkoutMode === 'account' ? 'account' : 'guest',
          saveAddress: Boolean(user && saveAddress && selectedAddressId === 'new'),
          addressLabel: addressLabel.trim() || 'Home',
          customerName,
          customerEmail,
          customerPhone,
          shippingLine1: line1,
          shippingLine2: line2,
          shippingCity: city,
          shippingState: stateName,
          shippingPostalCode: postalCode,
          shippingCountry: country,
          orderNotes: notes,
          items: bagItems.map((i) => ({
            productId: i.product.id,
            quantity: i.quantity,
            variantId: i.variant?.id ?? null,
          })),
        }),
      })

      const data = (await res.json()) as {
        mode?: 'razorpay' | 'razorpay_demo'
        keyId?: string | null
        razorpayOrderId?: string
        amount?: number
        currency?: string
        order?: { id: number; orderNumber: string; totalAmount: number }
        error?: string
      }

      if (!res.ok || !data.order || !data.razorpayOrderId) {
        throw new Error(data.error || 'Unable to create order.')
      }

      if (data.mode === 'razorpay' && data.keyId) {
        const loaded = await loadRazorpayScript()
        if (!loaded || !window.Razorpay) {
          throw new Error('Could not load Razorpay checkout SDK. Check your connection.')
        }
        const createdOrder = data.order
        const rp = new window.Razorpay({
          key: data.keyId,
          amount: data.amount,
          currency: data.currency,
          name: settings.storeName,
          description: `Order ${createdOrder.orderNumber}`,
          order_id: data.razorpayOrderId,
          prefill: {
            name: customerName,
            email: customerEmail,
            contact: customerPhone,
          },
          theme: { color: '#2346ff' },
          handler: async (response: {
            razorpay_order_id: string
            razorpay_payment_id: string
            razorpay_signature: string
          }) => {
            try {
              await verifyAndFinish({
                orderId: createdOrder.id,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              })
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Payment verification failed.')
              setSubmitting(false)
            }
          },
          modal: {
            ondismiss: () => {
              setSubmitting(false)
            },
          },
        })
        rp.on('payment.failed', () => {
          setError('Payment was declined or cancelled. Please try again.')
          setSubmitting(false)
        })
        rp.open()
        return
      }

      // Demo mode when RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are not configured yet
      setDemoOrderPrompt({
        orderId: data.order.id,
        orderNumber: data.order.orderNumber,
        razorpayOrderId: data.razorpayOrderId,
        totalAmount: data.order.totalAmount,
      })
      setSubmitting(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed.')
      setSubmitting(false)
    }
  }

  return (
    <SiteShell products={products} categories={categories}>
      <div className={`${SHELL} py-8 lg:py-12`}>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-5">
          <div>
            <p className="mb-1 text-xs font-semibold tracking-[.17em] text-brand uppercase">
              Secure Checkout
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Complete Your Order
            </h1>
          </div>
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold hover:text-brand">
            <Icon name="arrowLeft" size={16} /> Back to catalog
          </Link>
        </div>

        {bagItems.length === 0 ? (
          <div className="border border-neutral-200 bg-[#f8fafc] p-8 text-center">
            <div className="mx-auto mb-3 w-fit">
              <Icon name="bag" size={32} />
            </div>
            <h2 className="font-display text-xl font-bold">Your shopping bag is empty</h2>
            <p className="mt-2 text-sm text-neutral-600">
              Add polishes or compounds to your bag before checking out.
            </p>
            <Link href="/#catalog" className={`${DARK_BTN} mt-5`}>
              Browse products <Icon name="arrow" size={16} />
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="space-y-6 lg:col-span-7">
              {/* Dual Mode Toggle: Guest vs Account */}
              <div className="border border-slate-200 bg-[#f8fafc] p-4 sm:p-5">
                <p className="mb-3 text-xs font-bold tracking-widest text-brand uppercase">
                  Checkout Method
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCheckoutMode('guest')}
                    className={`min-h-12 border px-3 text-sm font-semibold transition-colors ${
                      checkoutMode === 'guest' || !user
                        ? 'border-ink bg-ink text-white'
                        : 'border-neutral-300 bg-white text-ink hover:border-ink'
                    }`}
                  >
                    Guest Checkout
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckoutMode('account')}
                    className={`min-h-12 border px-3 text-sm font-semibold transition-colors ${
                      user && checkoutMode === 'account'
                        ? 'border-ink bg-ink text-white'
                        : 'border-neutral-300 bg-white text-ink hover:border-ink'
                    }`}
                  >
                    {user ? `Account (${user.name.split(' ')[0]})` : 'Sign In for Account'}
                  </button>
                </div>

                {!user && checkoutMode === 'account' && (
                  <div className="mt-4 border-t border-slate-200 pt-4 text-sm">
                    <p className="text-neutral-700">
                      Sign in to use saved delivery addresses and keep orders in your account history—or switch back to <strong>Guest Checkout</strong> with zero registration.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link href="/login?redirect=/checkout" className={DARK_BTN}>
                        Sign in to account
                      </Link>
                      <Link
                        href="/register?redirect=/checkout"
                        className="inline-flex min-h-12 items-center border border-neutral-300 bg-white px-4 text-sm font-semibold hover:border-ink"
                      >
                        Create account
                      </Link>
                    </div>
                  </div>
                )}

                {user && checkoutMode === 'account' && initialAddresses.length > 0 && (
                  <div className="mt-4 border-t border-slate-200 pt-4">
                    <p className="mb-2 text-xs font-semibold text-neutral-600 uppercase">
                      Saved Addresses
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {initialAddresses.map((addr) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => setSelectedAddressId(addr.id)}
                          className={`border p-3 text-left text-xs transition-colors ${
                            selectedAddressId === addr.id
                              ? 'border-brand bg-white ring-1 ring-brand'
                              : 'border-slate-200 bg-white hover:border-neutral-400'
                          }`}
                        >
                          <p className="font-bold text-ink">{addr.label}</p>
                          <p className="mt-0.5 text-neutral-700">{addr.line1}</p>
                          <p className="text-neutral-600">
                            {addr.city}, {addr.state} {addr.postalCode}
                          </p>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAddressId('new')
                          setLine1('')
                          setLine2('')
                          setCity('')
                          setStateName('')
                          setPostalCode('')
                        }}
                        className={`border p-3 text-left text-xs font-semibold ${
                          selectedAddressId === 'new'
                            ? 'border-brand bg-white ring-1 ring-brand'
                            : 'border-dashed border-neutral-300 bg-white hover:border-neutral-500'
                        }`}
                      >
                        + Use a new address
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <form onSubmit={handleCheckoutSubmit} className="space-y-5">
                <div className="space-y-4 border border-neutral-200 p-5">
                  <h2 className="font-display text-lg font-bold">Contact Information</h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm">
                      <span className="mb-1 block font-semibold">Full Name *</span>
                      <input
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Aarav Mehta"
                        className="min-h-11 w-full border border-neutral-300 px-3"
                      />
                    </label>
                    <label className="block text-sm">
                      <span className="mb-1 block font-semibold">Phone Number *</span>
                      <input
                        required
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="min-h-11 w-full border border-neutral-300 px-3"
                      />
                    </label>
                  </div>
                  <label className="block text-sm">
                    <span className="mb-1 block font-semibold">
                      Email Address * (Order confirmation &amp; tracking via Brevo)
                    </span>
                    <input
                      required
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="min-h-11 w-full border border-neutral-300 px-3"
                    />
                  </label>
                </div>

                <div className="space-y-4 border border-neutral-200 p-5">
                  <h2 className="font-display text-lg font-bold">Shipping Address</h2>
                  <label className="block text-sm">
                    <span className="mb-1 block font-semibold">Address Line 1 *</span>
                    <input
                      required
                      value={line1}
                      onChange={(e) => setLine1(e.target.value)}
                      placeholder="House / Flat / Studio No., Street"
                      className="min-h-11 w-full border border-neutral-300 px-3"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block font-semibold">Address Line 2 (Optional)</span>
                    <input
                      value={line2}
                      onChange={(e) => setLine2(e.target.value)}
                      placeholder="Landmark, Area"
                      className="min-h-11 w-full border border-neutral-300 px-3"
                    />
                  </label>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <label className="block text-sm">
                      <span className="mb-1 block font-semibold">City *</span>
                      <input
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Mumbai"
                        className="min-h-11 w-full border border-neutral-300 px-3"
                      />
                    </label>
                    <label className="block text-sm">
                      <span className="mb-1 block font-semibold">State *</span>
                      <input
                        required
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        placeholder="Maharashtra"
                        className="min-h-11 w-full border border-neutral-300 px-3"
                      />
                    </label>
                    <label className="block text-sm">
                      <span className="mb-1 block font-semibold">PIN / Postal Code *</span>
                      <input
                        required
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="400001"
                        className="min-h-11 w-full border border-neutral-300 px-3"
                      />
                    </label>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm">
                      <span className="mb-1 block font-semibold">Country *</span>
                      <input
                        required
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="min-h-11 w-full border border-neutral-300 px-3"
                      />
                    </label>
                    <label className="block text-sm">
                      <span className="mb-1 block font-semibold">Delivery Notes (Optional)</span>
                      <input
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Gate code or workshop hours"
                        className="min-h-11 w-full border border-neutral-300 px-3"
                      />
                    </label>
                  </div>

                  {user && selectedAddressId === 'new' && (
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <label className="flex items-center gap-2 text-sm font-medium">
                        <input
                          type="checkbox"
                          checked={saveAddress}
                          onChange={(e) => setSaveAddress(e.target.checked)}
                          className="size-4 accent-brand"
                        />
                        Save this address for my next order
                      </label>
                      {saveAddress && (
                        <label className="block text-xs">
                          <span className="mb-1 block font-semibold text-neutral-600">
                            Address Label (Home, Workshop, Office)
                          </span>
                          <input
                            value={addressLabel}
                            onChange={(e) => setAddressLabel(e.target.value)}
                            placeholder="Home"
                            className="min-h-9 w-full max-w-xs border border-neutral-300 px-2.5 text-sm"
                          />
                        </label>
                      )}
                    </div>
                  )}
                </div>

                {error && (
                  <div role="alert" className="border border-red-300 bg-red-50 p-3.5 text-sm font-medium text-red-800">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className={`${DARK_BTN} w-full bg-brand py-4 text-base hover:bg-navy`}
                >
                  <Icon name="shield" size={18} />
                  {submitting
                    ? 'Preparing Razorpay Checkout...'
                    : `Pay ${money(total)} with Razorpay`}
                </button>
              </form>
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-5">
              <div className="sticky top-24 border border-slate-200 bg-[#f8fafc] p-5 sm:p-6">
                <h2 className="font-display text-xl font-bold">Order Summary</h2>
                <ul className="mt-4 divide-y divide-slate-200 border-b border-slate-200">
                  {bagItems.map(({ key, product, variant, quantity, unitPrice, sizeLabel }) => (
                    <li key={key} className="flex items-center gap-3 py-3">
                      <ProductPhoto
                        product={product}
                        className="size-16 shrink-0 bg-white p-1.5"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{product.name}</p>
                        <p className="text-xs text-neutral-600">
                          {product.brandName} · {sizeLabel}
                        </p>
                        <div className="mt-1.5 inline-flex items-center border border-slate-300 bg-white">
                          <button
                            type="button"
                            aria-label={`Remove one ${product.name}`}
                            onClick={() => updateBag(product, -1, variant)}
                            className="grid size-7 place-items-center hover:bg-slate-100"
                          >
                            <Icon name="minus" size={12} />
                          </button>
                          <span className="min-w-6 text-center text-xs font-bold">{quantity}</span>
                          <button
                            type="button"
                            aria-label={`Add one ${product.name}`}
                            onClick={() => updateBag(product, 1, variant)}
                            className="grid size-7 place-items-center hover:bg-slate-100"
                          >
                            <Icon name="plus" size={12} />
                          </button>
                        </div>
                      </div>
                      <span className="text-sm font-bold">
                        {money(unitPrice * quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <dl className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-neutral-600">Subtotal</dt>
                    <dd className="font-semibold">{money(subtotal)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-neutral-600">Shipping</dt>
                    <dd className="font-semibold">
                      {shippingFee === 0 ? 'Complimentary' : money(shippingFee)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-slate-300 pt-3 text-base font-bold">
                    <dt>Total</dt>
                    <dd>{money(total)}</dd>
                  </div>
                </dl>

                <div className="mt-5 flex items-start gap-2.5 border border-slate-200 bg-white p-3 text-xs text-neutral-600">
                  <Icon name="shield" size={16} />
                  <span>
                    Payments processed securely via Razorpay (UPI, Cards, Netbanking, Wallets).
                    Order updates sent via Brevo.
                  </span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>

      {/* Demo Payment Verification Modal when Razorpay ENV keys are not set yet */}
      {demoOrderPrompt && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4">
          <div className="w-full max-w-md border border-neutral-300 bg-white p-6 shadow-2xl">
            <p className="text-xs font-bold tracking-widest text-brand uppercase">
              Razorpay Sandbox Preview
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold">
              Confirm Demo Payment
            </h2>
            <p className="mt-2 text-sm text-neutral-700">
              Order <strong>{demoOrderPrompt.orderNumber}</strong> has been created for{' '}
              <strong>{money(demoOrderPrompt.totalAmount)}</strong>. Since{' '}
              <code>RAZORPAY_KEY_ID</code> is not yet set in <code>.env</code>, you can simulate
              a successful Razorpay payment below to test stock deduction, Brevo email logging,
              and order tracking.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  setSubmitting(true)
                  try {
                    await verifyAndFinish({
                      orderId: demoOrderPrompt.orderId,
                      razorpayOrderId: demoOrderPrompt.razorpayOrderId,
                      razorpayPaymentId: `pay_demo_${Date.now()}`,
                      razorpaySignature: 'demo_verified',
                      demoConfirm: true,
                    })
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Demo verify failed')
                    setDemoOrderPrompt(null)
                    setSubmitting(false)
                  }
                }}
                className={`${DARK_BTN} flex-1 bg-brand hover:bg-navy`}
              >
                {submitting ? 'Confirming...' : 'Simulate Payment Success'}
              </button>
              <button
                type="button"
                onClick={() => setDemoOrderPrompt(null)}
                className="min-h-12 border border-neutral-300 px-4 text-sm font-semibold hover:border-ink"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </SiteShell>
  )
}

