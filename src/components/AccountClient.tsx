'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useDismissableLayer } from '@/hooks/useDismissableLayer'
import { INDIA_STATES, INDIA_STATES_DISTRICTS } from '@/lib/india-locations'
import type { Category, CustomerAddress, Order, Product, User } from '@/types/store'
import { formatMoney } from '@/lib/format'
import { ConfirmModal } from './ConfirmModal'
import { Icon } from './Icons'
import { Photo, ProductPhoto } from './ProductVisuals'
import { DARK_BTN, SHELL, SiteShell } from './SiteHeaderFooter'
import { useStore } from './StoreContext'

export function AccountClient({
  user,
  initialOrders,
  initialAddresses,
  products,
  categories,
}: {
  user: User
  initialOrders: Order[]
  initialAddresses: CustomerAddress[]
  products: Product[]
  categories: Category[]
}) {
  const router = useRouter()
  const { setUser, savedIds, updateBag, setPanel } = useStore()
  const [addresses, setAddresses] = useState<CustomerAddress[]>(initialAddresses)
  const [showAddForm, setShowAddForm] = useState(false)

  // Profile editor
  const [profileName, setProfileName] = useState(user.name)
  const [profilePhone, setProfilePhone] = useState(user.phone || '')
  const [newPassword, setNewPassword] = useState('')
  const [profileMsg, setProfileMsg] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const [label, setLabel] = useState('Home')
  const [fullName, setFullName] = useState(user.name)
  const [phone, setPhone] = useState(user.phone || '')
  const [line1, setLine1] = useState('')
  const [line2, setLine2] = useState('')
  const [city, setCity] = useState('')
  const [stateName, setStateName] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [saving, setSaving] = useState(false)
  const [addrError, setAddrError] = useState('')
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

  const wishlistProducts = products.filter((p) => savedIds.includes(p.id))

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault()
    setSavingProfile(true)
    setProfileMsg('')
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: profileName,
          phone: profilePhone,
          newPassword,
        }),
      })
      const data = (await res.json()) as { user?: User; error?: string }
      if (!res.ok || !data.user) {
        setProfileMsg(data.error || 'Failed to update profile.')
        return
      }
      setUser(data.user)
      setNewPassword('')
      setProfileMsg('Profile saved to database.')
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    setUser(null)
    router.push('/')
    router.refresh()
  }

  async function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault()
    setAddrError('')
    if (!stateName) {
      setAddrError('Please select a state.')
      return
    }
    if (!city) {
      setAddrError('Please select a district.')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/account/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label,
          fullName,
          phone,
          line1,
          line2,
          city,
          state: stateName,
          postalCode,
          country: 'India',
          isDefault: addresses.length === 0,
        }),
      })
      if (res.ok) {
        const data = (await res.json()) as { address: CustomerAddress }
        setAddresses((prev) => [data.address, ...prev])
        setShowAddForm(false)
        setLine1('')
        setLine2('')
        setCity('')
        setStateName('')
        setPostalCode('')
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteAddress(id: number) {
    const res = await fetch(`/api/account/addresses?id=${id}`, { method: 'DELETE' })
    if (res.ok) {
      setAddresses((prev) => prev.filter((a) => a.id !== id))
    }
  }

  return (
    <SiteShell products={products} categories={categories}>
      <div className={`${SHELL} overflow-x-hidden pt-8 pb-24 md:py-8 lg:py-12`}>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <p className="text-xs font-bold tracking-[.17em] text-brand uppercase">
              Customer Account
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Welcome, {user.name}
            </h1>
            <p className="mt-1 text-sm text-neutral-600">{user.email}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setSignOutConfirmOpen(true)}
              className="min-h-11 rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-slate-50"
            >
              Sign out
            </button>
          </div>
        </div>

        <div className="grid min-w-0 gap-8 lg:grid-cols-12">
          {/* Left: Profile Settings, Saved Addresses & Wishlist */}
          <aside className="min-w-0 space-y-8 lg:col-span-5">
            <section className="border-b border-slate-200 pb-8 sm:rounded-xl sm:border sm:border-slate-200 sm:bg-white sm:p-6">
              <h2 className="mb-4 font-display text-xl font-bold">Profile Settings</h2>
              <form onSubmit={handleSaveProfile} className="space-y-3.5 text-sm">
                <label className="block">
                  <span className="mb-1 block text-xs font-normal text-neutral-700">Full Name</span>
                  <input
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="Enter full name"
                    className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs placeholder:text-xs focus:border-brand focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-normal text-neutral-700">Phone</span>
                  <input
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    placeholder="Enter phone number"
                    className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs placeholder:text-xs focus:border-brand focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-normal text-neutral-700">
                    New Password (Optional)
                  </span>
                  <input
                    type="password"
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Leave blank to keep current"
                    className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs placeholder:text-xs focus:border-brand focus:outline-none"
                  />
                </label>
                {profileMsg && <p className="text-xs font-semibold text-brand">{profileMsg}</p>}
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-navy disabled:opacity-50"
                >
                  {savingProfile ? 'Saving...' : 'Update Profile'}
                </button>
              </form>
            </section>

            <section className="border-b border-slate-200 pb-8 sm:rounded-xl sm:border sm:border-slate-200 sm:bg-white sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-xl font-bold">Saved Addresses</h2>
                <button
                  type="button"
                  onClick={() => {
                    setAddrError('')
                    setShowAddForm((v) => !v)
                  }}
                  className="text-sm font-bold text-brand hover:underline"
                >
                  {showAddForm ? 'Cancel' : '+ Add address'}
                </button>
              </div>

              {showAddForm && (
                <form
                  onSubmit={handleSaveAddress}
                  className="mb-4 space-y-3.5 rounded-lg border border-slate-200 bg-[#f8fafc] p-4 text-sm"
                >
                  <label className="block">
                    <span className="mb-1 block text-xs font-normal text-neutral-600">
                      Address Label *
                    </span>
                    <input
                      required
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                      placeholder="Enter address label (Home / Studio)"
                      className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs placeholder:text-xs focus:border-brand focus:outline-none"
                    />
                  </label>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1 block text-xs font-normal text-neutral-600">
                        Full Name *
                      </span>
                      <input
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter full name"
                        className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs placeholder:text-xs focus:border-brand focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-normal text-neutral-600">
                        Phone Number *
                      </span>
                      <input
                        required
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Enter phone number"
                        className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs placeholder:text-xs focus:border-brand focus:outline-none"
                      />
                    </label>
                  </div>
                  <label className="block">
                    <span className="mb-1 block text-xs font-normal text-neutral-600">
                      Address Line 1 *
                    </span>
                    <input
                      required
                      value={line1}
                      onChange={(e) => setLine1(e.target.value)}
                      placeholder="Enter address line 1"
                      className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs placeholder:text-xs focus:border-brand focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-normal text-neutral-600">
                      Address Line 2 (Optional)
                    </span>
                    <input
                      value={line2}
                      onChange={(e) => setLine2(e.target.value)}
                      placeholder="Enter address line 2"
                      className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs placeholder:text-xs focus:border-brand focus:outline-none"
                    />
                  </label>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {/* State Dropdown */}
                    <div ref={stateRef} className="relative">
                      <span className="mb-1 block text-xs font-semibold text-neutral-600">
                        State *
                      </span>
                      <button
                        type="button"
                        aria-haspopup="listbox"
                        aria-expanded={stateOpen}
                        onClick={() => {
                          setDistrictOpen(false)
                          setStateOpen((v) => !v)
                        }}
                        className="flex min-h-10 w-full items-center justify-between rounded-lg border border-slate-300 bg-white px-3 text-left text-sm"
                      >
                        <span className={`truncate ${stateName ? 'text-ink' : 'text-neutral-500'}`}>
                          {stateName || 'Select state'}
                        </span>
                        <Icon name="chevron" size={14} />
                      </button>
                      {stateOpen && (
                        <div
                          role="listbox"
                          aria-label="Select state"
                          className="animate-dropdown-open absolute left-0 top-full z-40 mt-1 w-full rounded-lg border border-slate-200 bg-white shadow-xl"
                        >
                          <div className="p-2">
                            <input
                              type="search"
                              autoFocus
                              value={stateQuery}
                              onChange={(e) => setStateQuery(e.target.value)}
                              placeholder="Search state..."
                              className="min-h-9 w-full rounded-md bg-[#f8fafc] px-2.5 text-sm placeholder:text-neutral-400"
                            />
                          </div>
                          <div className="drawer-scroll-y max-h-48 overflow-y-auto py-1">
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
                              <p className="px-3 py-2 text-xs text-neutral-500">No state found.</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* District Dropdown */}
                    <div ref={districtRef} className="relative">
                      <span className="mb-1 block text-xs font-semibold text-neutral-600">
                        District *
                      </span>
                      <button
                        type="button"
                        disabled={!stateName}
                        aria-haspopup="listbox"
                        aria-expanded={districtOpen}
                        onClick={() => {
                          setStateOpen(false)
                          setDistrictOpen((v) => !v)
                        }}
                        className="flex min-h-10 w-full items-center justify-between rounded-lg border border-slate-300 bg-white px-3 text-left text-sm disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <span className={`truncate ${city ? 'text-ink' : 'text-neutral-500'}`}>
                          {city || (stateName ? 'Select district' : 'Select state')}
                        </span>
                        <Icon name="chevron" size={14} />
                      </button>
                      {districtOpen && districts.length > 0 && (
                        <div
                          role="listbox"
                          aria-label="Select district"
                          className="animate-dropdown-open absolute left-0 top-full z-40 mt-1 w-full rounded-lg border border-slate-200 bg-white shadow-xl"
                        >
                          <div className="p-2">
                            <input
                              type="search"
                              autoFocus
                              value={districtQuery}
                              onChange={(e) => setDistrictQuery(e.target.value)}
                              placeholder="Search district..."
                              className="min-h-9 w-full rounded-md bg-[#f8fafc] px-2.5 text-sm placeholder:text-neutral-400"
                            />
                          </div>
                          <div className="drawer-scroll-y max-h-48 overflow-y-auto py-1">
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
                              <p className="px-3 py-2 text-xs text-neutral-500">
                                No district found.
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    <label className="block">
                      <span className="mb-1 block text-xs font-normal text-neutral-600">
                        PIN Code *
                      </span>
                      <input
                        required
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="Enter PIN code"
                        className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs placeholder:text-xs focus:border-brand focus:outline-none"
                      />
                    </label>
                  </div>
                  {addrError && (
                    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                      {addrError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-navy disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Address'}
                  </button>
                </form>
              )}

              {addresses.length === 0 ? (
                <p className="rounded-lg border border-slate-200 bg-[#f8fafc] p-4 text-sm text-neutral-600">
                  No saved addresses yet. Add one here or during checkout.
                </p>
              ) : (
                <div className="space-y-3">
                  {addresses.map((addr) => (
                    <div key={addr.id} className="flex justify-between gap-3 rounded-lg border border-slate-200 bg-[#f8fafc] p-4 text-sm">
                      <div>
                        <p className="font-bold">{addr.label}</p>
                        <p className="text-neutral-700">{addr.fullName} · {addr.phone}</p>
                        <p className="text-neutral-600">
                          {addr.line1}
                          {addr.line2 ? `, ${addr.line2}` : ''}, {addr.city}, {addr.state}{' '}
                          {addr.postalCode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr.id)}
                        aria-label="Delete address"
                        className="size-9 shrink-0 text-neutral-500 hover:text-red-600"
                      >
                        <Icon name="trash" size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="border-b border-slate-200 pb-8 sm:rounded-xl sm:border sm:border-slate-200 sm:bg-white sm:p-6">
              <h2 className="mb-3 font-display text-xl font-bold">Saved Wishlist</h2>
              {wishlistProducts.length === 0 ? (
                <p className="rounded-lg border border-slate-200 bg-[#f8fafc] p-4 text-sm text-neutral-600">
                  Tap the heart icon on any product to save it here.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {wishlistProducts.map((p) => (
                    <li key={p.id} className="flex items-center gap-3 rounded-lg border border-slate-200 bg-[#f8fafc] p-3">
                      <ProductPhoto product={p} className="size-14 rounded-md bg-[#f8fafc] p-1.5" />
                      <div className="min-w-0 flex-1">
                        <Link href={`/products/${p.slug}`} className="block truncate font-bold hover:text-brand">
                          {p.name}
                        </Link>
                        <p className="text-xs text-neutral-600">{p.brandName}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          updateBag(p, 1)
                          setPanel('bag')
                        }}
                        className="rounded-lg bg-brand px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-navy"
                      >
                        Add to bag
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>

          {/* Right: Order History */}
          <section className="min-w-0 space-y-4 lg:col-span-7">
            <h2 className="font-display text-2xl font-bold">Order History</h2>
            {initialOrders.length === 0 ? (
              <div className="border-b border-slate-200 pb-6 sm:rounded-xl sm:border sm:border-slate-200 sm:bg-white sm:p-6">
                <p className="text-sm text-neutral-700">You have not placed any orders yet.</p>
                <Link
                  href="/#catalog"
                  className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-navy"
                >
                  Start shopping <Icon name="arrow" size={16} />
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {initialOrders.map((order) => (
                  <article
                    key={order.id}
                    className="rounded-xl border border-slate-200 bg-[#f8fafc] p-4 sm:bg-white sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                      <div>
                        <p className="font-display text-lg font-bold">{order.orderNumber}</p>
                        <p className="text-xs text-neutral-600">
                          {new Date(order.createdAt).toLocaleDateString()} · Payment:{' '}
                          <span className="font-semibold uppercase">{order.paymentStatus}</span>
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-bold tracking-wider uppercase ${
                          order.orderStatus === 'delivered'
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                            : order.orderStatus === 'cancelled'
                              ? 'bg-red-50 text-red-700 ring-1 ring-red-200'
                              : order.orderStatus === 'shipped'
                                ? 'bg-purple-50 text-purple-700 ring-1 ring-purple-200'
                                : 'bg-blue-50 text-brand ring-1 ring-blue-200'
                        }`}
                      >
                        {order.orderStatus.replace('_', ' ')}
                      </span>
                    </div>

                    <ul className="my-2 divide-y divide-slate-200/70 rounded-lg border border-slate-200 bg-white px-3.5 text-sm sm:bg-[#f8fafc]">
                      {order.items.map((item) => (
                        <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="flex min-w-0 items-center gap-3">
                            <Photo
                              src={item.imageUrl}
                              alt={item.productName}
                              className="size-10 shrink-0 rounded-md border border-slate-200 bg-white object-contain p-1"
                            />
                            <span className="truncate font-medium text-ink">
                              {item.brandName} {item.productName} × {item.quantity}
                            </span>
                          </div>
                          <span className="shrink-0 font-semibold text-ink">
                            {formatMoney(
                              item.lineTotal,
                              order.currencyCode,
                              order.currencyCode === 'USD' ? '$' : '₹'
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
                      <span className="text-sm font-bold">
                        Total:{' '}
                        {formatMoney(
                          order.totalAmount,
                          order.currencyCode,
                          order.currencyCode === 'USD' ? '$' : '₹'
                        )}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <ConfirmModal
        open={signOutConfirmOpen}
        title="Sign Out?"
        message="Are you sure you want to sign out of your Moto Master account?"
        confirmLabel="Sign Out"
        tone="danger"
        loading={signingOut}
        onCancel={() => {
          if (!signingOut) setSignOutConfirmOpen(false)
        }}
        onConfirm={async () => {
          setSigningOut(true)
          try {
            await handleLogout()
          } finally {
            setSigningOut(false)
            setSignOutConfirmOpen(false)
          }
        }}
      />
    </SiteShell>
  )
}

