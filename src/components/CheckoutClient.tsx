'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useDismissableLayer } from '@/hooks/useDismissableLayer'
import { INDIA_STATES, INDIA_STATES_DISTRICTS } from '@/lib/india-locations'
import { formatWeightFromGrams } from '@/lib/shipping'
import type { Category, CustomerAddress, Product } from '@/types/store'
import { Icon } from './Icons'
import { ProductPhoto } from './ProductVisuals'
import { DARK_BTN, SHELL, SiteShell } from './SiteHeaderFooter'
import { calculateBagShipping, resolveBagLines, useStore } from './StoreContext'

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
  const { settings, user, bag, updateBag, clearBag, setLoginOpen, money } = useStore()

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
  const [stateOpen, setStateOpen] = useState(false)
  const [districtOpen, setDistrictOpen] = useState(false)
  const [stateQuery, setStateQuery] = useState('')
  const [districtQuery, setDistrictQuery] = useState('')
  const stateRef = useRef<HTMLDivElement>(null)
  const districtRef = useRef<HTMLDivElement>(null)

  const filteredStates = useMemo(() => {
    const q = stateQuery.trim().toLowerCase()
    return q ? INDIA_STATES.filter((st) => st.toLowerCase().includes(q)) : INDIA_STATES
  }, [stateQuery])

  const districts = useMemo(
    () => (stateName ? INDIA_STATES_DISTRICTS[stateName] || [] : []),
    [stateName]
  )

  const filteredDistricts = useMemo(() => {
    const q = districtQuery.trim().toLowerCase()
    return q ? districts.filter((d) => d.toLowerCase().includes(q)) : districts
  }, [districts, districtQuery])

  useDismissableLayer([
    { open: stateOpen, ref: stateRef, onDismiss: () => setStateOpen(false) },
    { open: districtOpen, ref: districtRef, onDismiss: () => setDistrictOpen(false) },
  ])

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [demoOrderPrompt, setDemoOrderPrompt] = useState<{
    orderId: number
    orderNumber: string
    razorpayOrderId: string
    totalAmount: number
  } | null>(null)
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string
    trackingToken: string
    totalAmount: number
    customerEmail: string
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

  const shippingCalc = useMemo(
    () => calculateBagShipping(bagItems, settings),
    [bagItems, settings]
  )
  const subtotal = shippingCalc.subtotal
  const total = shippingCalc.totalAmount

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
      order?: {
        orderNumber: string
        trackingToken: string
        totalAmount: number
        customerEmail: string
      }
      error?: string
    }
    if (!verifyRes.ok || !verifyData.order) {
      throw new Error(verifyData.error || 'Payment verification failed.')
    }
    clearBag()
    setDemoOrderPrompt(null)
    setSubmitting(false)
    setConfirmedOrder({
      orderNumber: verifyData.order.orderNumber,
      trackingToken: verifyData.order.trackingToken,
      totalAmount: verifyData.order.totalAmount,
      customerEmail: verifyData.order.customerEmail,
    })
  }

  async function handleCheckoutSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError('')
    if (!stateName) {
      setError('Please select your state.')
      return
    }
    if (!city) {
      setError('Please select your district.')
      return
    }
    setSubmitting(true)

    try {
      const res = await fetch('/api/checkout/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          checkoutMode: user ? 'account' : 'guest',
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
          throw new Error('Could not load payment checkout. Check your connection.')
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
      <div className={`${SHELL} overflow-x-clip py-6 pb-24 lg:py-12`}>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4 md:mb-8 md:pb-5">
          <div>
            <p className="mb-1 text-xs font-semibold tracking-[.17em] text-brand uppercase">
              Secure Checkout
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Complete Your Order
            </h1>
          </div>
          <Link href="/" className="hidden items-center gap-2 text-sm font-semibold hover:text-brand md:inline-flex">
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
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="min-w-0 space-y-6 lg:col-span-7">
              {/* Account / Saved Addresses Banner */}
              {!user ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#f8fafc] p-4 sm:p-5">
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-bold text-ink">
                      Already have an account?
                    </p>
                    <p className="mt-0.5 text-xs text-neutral-600 sm:text-sm">
                      Sign in to use saved delivery addresses and view your order history.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLoginOpen(true)}
                    className={`${DARK_BTN} min-h-10 shrink-0 bg-brand px-4 hover:bg-navy sm:px-5`}
                  >
                    Sign In
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-[#f8fafc] p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold tracking-widest text-brand uppercase">
                        Signed In Account
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-ink">
                        {user.name} · <span className="font-normal text-neutral-600">{user.email}</span>
                      </p>
                    </div>
                  </div>

                  {initialAddresses.length > 0 && (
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
              )}

              <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-5">
                <div className="space-y-4 md:border md:border-neutral-200 md:p-5">
                  <h2 className="font-display text-lg font-bold">Contact Information</h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="block text-sm">
                      <span className="mb-1 block font-semibold">Full Name *</span>
                      <input
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Enter full name"
                      className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 text-xs placeholder:text-xs sm:text-sm sm:placeholder:text-sm"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block font-semibold">Phone Number *</span>
                    <input
                      required
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Enter phone number"
                      className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 text-xs placeholder:text-xs sm:text-sm sm:placeholder:text-sm"
                    />
                  </label>
                </div>
                <label className="block text-sm">
                  <span className="mb-1 block font-semibold">
                    Email Address (Optional)
                  </span>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Enter email address (optional)"
                    className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 text-xs placeholder:text-xs sm:text-sm sm:placeholder:text-sm"
                  />
                </label>
              </div>

              <div className="space-y-4 md:border md:border-neutral-200 md:p-5">
                <h2 className="font-display text-lg font-bold">Shipping Address</h2>
                <label className="block text-sm">
                  <span className="mb-1 block font-semibold">Address Line 1 *</span>
                  <input
                    required
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    placeholder="Enter address line 1"
                    className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 text-xs placeholder:text-xs sm:text-sm sm:placeholder:text-sm"
                  />
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block font-semibold">Address Line 2 (Optional)</span>
                  <input
                    value={line2}
                    onChange={(e) => setLine2(e.target.value)}
                    placeholder="Enter address line 2"
                    className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 text-xs placeholder:text-xs sm:text-sm sm:placeholder:text-sm"
                  />
                </label>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    {/* State Dropdown */}
                    <div ref={stateRef} className="relative text-sm">
                      <span className="mb-1 block font-semibold">State *</span>
                      <button
                        type="button"
                        aria-haspopup="listbox"
                        aria-expanded={stateOpen}
                        onClick={() => {
                          setDistrictOpen(false)
                          setStateOpen((v) => !v)
                        }}
                        className="flex min-h-11 w-full items-center justify-between rounded-lg border border-neutral-300 bg-white px-3 text-left text-xs transition-colors hover:border-brand sm:text-sm"
                      >
                        <span className={`truncate ${stateName ? 'text-ink' : 'text-neutral-500'}`}>
                          {stateName || 'Select state'}
                        </span>
                        <span
                          className={`ml-2 shrink-0 text-neutral-500 transition-transform duration-200 ${
                            stateOpen ? 'rotate-180' : ''
                          }`}
                        >
                          <Icon name="chevron" size={14} />
                        </span>
                      </button>
                      {stateOpen && (
                        <div
                          role="listbox"
                          aria-label="Select state"
                          className="animate-dropdown-open absolute left-0 top-full z-40 mt-1 w-full border border-slate-200 bg-white shadow-xl"
                        >
                          <div className="border-b border-slate-200 p-2">
                            <input
                              type="search"
                              autoFocus
                              value={stateQuery}
                              onChange={(e) => setStateQuery(e.target.value)}
                              placeholder="Search state..."
                              className="min-h-9 w-full border border-slate-300 px-2.5 text-sm placeholder:text-neutral-400 focus:border-brand"
                            />
                          </div>
                          <div className="drawer-scroll-y max-h-52 overflow-y-auto py-1">
                            {filteredStates.length > 0 ? (
                              filteredStates.map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  role="option"
                                  aria-selected={stateName === st}
                                  onClick={() => {
                                    setStateName(st)
                                    setCity('')
                                    setStateQuery('')
                                    setDistrictQuery('')
                                    setStateOpen(false)
                                  }}
                                  className={`block w-full px-3 py-2 text-left text-sm transition-colors hover:bg-slate-50 hover:text-brand ${
                                    stateName === st
                                      ? 'bg-slate-50 font-semibold text-brand'
                                      : 'text-ink'
                                  }`}
                                >
                                  {st}
                                </button>
                              ))
                            ) : (
                              <p className="px-3 py-2.5 text-xs text-neutral-500">No state found.</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* District Dropdown */}
                    <div ref={districtRef} className="relative text-sm">
                      <span className="mb-1 block font-semibold">District *</span>
                      <button
                        type="button"
                        disabled={!stateName}
                        aria-haspopup="listbox"
                        aria-expanded={districtOpen}
                        onClick={() => {
                          setStateOpen(false)
                          setDistrictOpen((v) => !v)
                        }}
                        className="flex min-h-11 w-full items-center justify-between rounded-lg border border-neutral-300 bg-white px-3 text-left text-xs transition-colors hover:border-brand disabled:cursor-not-allowed disabled:bg-neutral-50 disabled:text-neutral-400 sm:text-sm"
                      >
                        <span className={`truncate ${city ? 'text-ink' : 'text-neutral-500'}`}>
                          {city || (stateName ? 'Select district' : 'Select state first')}
                        </span>
                        <span
                          className={`ml-2 shrink-0 text-neutral-500 transition-transform duration-200 ${
                            districtOpen ? 'rotate-180' : ''
                          }`}
                        >
                          <Icon name="chevron" size={14} />
                        </span>
                      </button>
                      {districtOpen && districts.length > 0 && (
                        <div
                          role="listbox"
                          aria-label="Select district"
                          className="animate-dropdown-open absolute left-0 top-full z-40 mt-1 w-full border border-slate-200 bg-white shadow-xl"
                        >
                          <div className="border-b border-slate-200 p-2">
                            <input
                              type="search"
                              autoFocus
                              value={districtQuery}
                              onChange={(e) => setDistrictQuery(e.target.value)}
                              placeholder="Search district..."
                              className="min-h-9 w-full border border-slate-300 px-2.5 text-sm placeholder:text-neutral-400 focus:border-brand"
                            />
                          </div>
                          <div className="drawer-scroll-y max-h-52 overflow-y-auto py-1">
                            {filteredDistricts.length > 0 ? (
                              filteredDistricts.map((dist) => (
                                <button
                                  key={dist}
                                  type="button"
                                  role="option"
                                  aria-selected={city === dist}
                                  onClick={() => {
                                    setCity(dist)
                                    setDistrictQuery('')
                                    setDistrictOpen(false)
                                  }}
                                  className={`block w-full px-3 py-2 text-left text-sm transition-colors hover:bg-slate-50 hover:text-brand ${
                                    city === dist
                                      ? 'bg-slate-50 font-semibold text-brand'
                                      : 'text-ink'
                                  }`}
                                >
                                  {dist}
                                </button>
                              ))
                            ) : (
                              <p className="px-3 py-2.5 text-xs text-neutral-500">
                                No district found.
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    <label className="block text-sm">
                      <span className="mb-1 block font-semibold">PIN / Postal Code *</span>
                      <input
                        required
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="Enter PIN code"
                        className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 text-xs placeholder:text-xs sm:text-sm sm:placeholder:text-sm"
                      />
                    </label>
                  </div>
                  <label className="block text-sm">
                    <span className="mb-1 block font-semibold">Delivery Notes (Optional)</span>
                    <input
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Enter delivery notes"
                      className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 text-xs placeholder:text-xs sm:text-sm sm:placeholder:text-sm"
                    />
                  </label>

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
                            placeholder="Enter address label"
                            className="min-h-9 w-full max-w-xs rounded-lg border border-neutral-300 px-2.5 text-xs placeholder:text-xs sm:text-sm sm:placeholder:text-sm"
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
                  className={`${DARK_BTN} hidden w-full bg-brand py-4 text-base hover:bg-navy md:inline-flex`}
                >
                  <Icon name="shield" size={18} />
                  {submitting
                    ? 'Preparing Checkout...'
                    : `Pay Now (${money(total)})`}
                </button>
              </form>
            </div>

            {/* Order Summary */}
            <aside className="min-w-0 lg:col-span-5">
              <div className="sticky top-24 rounded-xl border border-slate-200 bg-[#f8fafc] p-5 sm:p-6">
                <h2 className="font-display text-xl font-bold">Order Summary</h2>
                <ul className="mt-4 divide-y divide-slate-200 border-b border-slate-200">
                  {bagItems.map(({ key, product, variant, quantity, unitPrice, sizeLabel }) => (
                    <li key={key} className="flex items-center gap-3 py-3">
                      <ProductPhoto
                        product={product}
                        className="size-16 shrink-0 rounded-lg bg-white p-1.5"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{product.name}</p>
                        <p className="text-xs text-neutral-600">
                          {product.brandName} · {sizeLabel}
                        </p>
                        <div className="mt-1.5 inline-flex items-center rounded-lg border border-slate-300 bg-white">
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
                  {shippingCalc.hasWeightBasedItems && (
                    <div className="flex justify-between">
                      <dt className="text-neutral-600">
                        Weight-Based Shipping ({formatWeightFromGrams(shippingCalc.totalWeightGrams)})
                      </dt>
                      <dd className="font-semibold">
                        {shippingCalc.weightShippingFee === 0
                          ? 'FREE'
                          : money(shippingCalc.weightShippingFee)}
                      </dd>
                    </div>
                  )}
                  {shippingCalc.hasNonWeightBasedItems && !shippingCalc.hasWeightBasedItems && (
                    <div className="flex justify-between">
                      <dt className="text-neutral-600">
                        Standard Shipping
                        {shippingCalc.nonWeightShippingFree && shippingCalc.nonWeightShippingEnabled
                          ? ` (${money(shippingCalc.nonWeightFreeShippingThreshold)}+ order)`
                          : ''}
                      </dt>
                      <dd className="font-semibold text-emerald-700">
                        {shippingCalc.nonWeightShippingFree ? (
                          'FREE'
                        ) : (
                          <span className="text-ink">
                            {money(shippingCalc.nonWeightShippingFee)}
                          </span>
                        )}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-slate-300 pt-3 text-base font-bold">
                    <dt>Total</dt>
                    <dd>{money(total)}</dd>
                  </div>
                </dl>

                <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white p-3 text-xs text-neutral-600">
                  <Icon name="shield" size={16} />
                  <span>
                    Payments processed securely (UPI, Cards, Netbanking, Wallets).
                    Order updates sent via email.
                  </span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>

      {/* Mobile Sticky Bottom Checkout Bar */}
      {bagItems.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur md:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-neutral-500 uppercase">Total</p>
              <p className="text-base font-bold text-ink">{money(total)}</p>
            </div>
            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 bg-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-brand disabled:opacity-50 sm:text-sm"
            >
              <Icon name="shield" size={16} />
              {submitting
                ? 'Preparing Checkout...'
                : `Pay Now (${money(total)})`}
            </button>
          </div>
        </div>
      )}

      {/* Demo Payment Verification Modal when Razorpay ENV keys are not set yet */}
      {demoOrderPrompt && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4">
          <div className="w-full max-w-md border border-neutral-300 bg-white p-6 shadow-2xl">
            <p className="text-xs font-bold tracking-widest text-brand uppercase">
              Payment Sandbox Preview
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold">
              Confirm Demo Payment
            </h2>
            <p className="mt-2 text-sm text-neutral-700">
              Order <strong>{demoOrderPrompt.orderNumber}</strong> has been created for{' '}
              <strong>{money(demoOrderPrompt.totalAmount)}</strong>. Payment gateway keys are
              not configured yet, so you can simulate a successful payment below to test stock
              deduction, email logging, and order tracking.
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
      {/* Order Confirmation Popup Modal */}
      {confirmedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-confirmed-title"
          className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-[2px] animate-fade-in"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xl animate-fade-up sm:p-8">
            <div className="relative mx-auto grid size-16 place-items-center">
              <span
                aria-hidden="true"
                className="absolute inset-0 animate-ping rounded-full bg-emerald-400/35"
              />
              <span className="relative grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-4 ring-emerald-100 transition-transform duration-300">
                <Icon name="check" size={28} />
              </span>
            </div>
            <p className="mt-4 text-xs font-bold tracking-[0.18em] text-brand uppercase">
              Order Confirmed
            </p>
            <h2
              id="order-confirmed-title"
              className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink"
            >
              Thank you for your order!
            </h2>
            <p className="mt-2 text-sm text-neutral-600">
              Your order{' '}
              <strong className="font-semibold text-ink">{confirmedOrder.orderNumber}</strong>{' '}
              for <strong className="font-semibold text-ink">{money(confirmedOrder.totalAmount)}</strong>{' '}
              has been placed successfully.
            </p>
            {confirmedOrder.customerEmail && (
              <p className="mt-1.5 text-xs text-neutral-500">
                A confirmation email has been sent to {confirmedOrder.customerEmail}.
              </p>
            )}
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Link
                href="/shop"
                className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-brand px-4 text-sm font-semibold text-white transition-all duration-200 hover:bg-navy active:translate-y-px"
              >
                Continue Shopping <Icon name="arrow" size={16} />
              </Link>
              <button
                type="button"
                onClick={() => {
                  if (user) {
                    router.push('/account')
                  } else {
                    setConfirmedOrder(null)
                    setLoginOpen(true)
                  }
                }}
                className="inline-flex min-h-12 flex-1 items-center justify-center whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-ink transition-colors hover:bg-slate-50"
              >
                Track Order
              </button>
            </div>
          </div>
        </div>
      )}
    </SiteShell>
  )
}

