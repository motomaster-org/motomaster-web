'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { Category, CustomerAddress, Order, Product, User } from '@/types/store'
import { formatMoney } from '@/lib/format'
import { Icon } from './Icons'
import { ProductPhoto } from './ProductVisuals'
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

  const [label, setLabel] = useState('Home')
  const [fullName, setFullName] = useState(user.name)
  const [phone, setPhone] = useState(user.phone || '')
  const [line1, setLine1] = useState('')
  const [line2, setLine2] = useState('')
  const [city, setCity] = useState('')
  const [stateName, setStateName] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [saving, setSaving] = useState(false)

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
      <div className={`${SHELL} py-8 lg:py-12`}>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-bold tracking-[.17em] text-brand uppercase">
                {user.role === 'admin' ? 'Admin Account' : 'Customer Account'}
              </p>
              <span
                className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                  user.role === 'admin' ? 'bg-navy text-white' : 'bg-slate-100 text-neutral-700'
                }`}
              >
                Role: {user.role}
              </span>
            </div>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Welcome, {user.name}
            </h1>
            <p className="mt-1 text-sm text-neutral-600">{user.email}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {user.role === 'admin' && (
              <Link href="/admin" className={`${DARK_BTN} bg-brand hover:bg-navy`}>
                Open Admin Panel
              </Link>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-12 border border-neutral-300 px-5 text-sm font-semibold hover:border-ink"
            >
              Sign out
            </button>
          </div>
        </div>

        <div className="grid gap-10 lg:grid-cols-12">
          {/* Orders */}
          <section className="space-y-4 lg:col-span-7">
            <h2 className="font-display text-2xl font-bold">Order History</h2>
            {initialOrders.length === 0 ? (
              <div className="border border-slate-200 bg-[#f8fafc] p-6">
                <p className="text-sm text-neutral-700">You have not placed any orders yet.</p>
                <Link href="/#catalog" className={`${DARK_BTN} mt-4`}>
                  Start shopping <Icon name="arrow" size={16} />
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {initialOrders.map((order) => (
                  <article key={order.id} className="border border-slate-200 bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                      <div>
                        <p className="font-display text-lg font-bold">{order.orderNumber}</p>
                        <p className="text-xs text-neutral-600">
                          {new Date(order.createdAt).toLocaleDateString()} · Payment:{' '}
                          <span className="font-semibold uppercase">{order.paymentStatus}</span>
                        </p>
                      </div>
                      <span className="bg-[#f1f4f8] px-3 py-1 text-xs font-bold tracking-wider text-brand uppercase">
                        {order.orderStatus.replace('_', ' ')}
                      </span>
                    </div>

                    <ul className="my-3 space-y-2 text-sm">
                      {order.items.map((item) => (
                        <li key={item.id} className="flex justify-between gap-3">
                          <span>
                            {item.brandName} {item.productName} × {item.quantity}
                          </span>
                          <span className="font-semibold">
                            {formatMoney(
                              item.lineTotal,
                              order.currencyCode,
                              order.currencyCode === 'USD' ? '$' : '₹'
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
                      <span className="text-sm font-bold">
                        Total:{' '}
                        {formatMoney(
                          order.totalAmount,
                          order.currencyCode,
                          order.currencyCode === 'USD' ? '$' : '₹'
                        )}
                      </span>
                      <Link
                        href={`/orders/track?token=${encodeURIComponent(order.trackingToken)}`}
                        className="text-sm font-bold text-brand hover:underline"
                      >
                        Track order →
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Addresses, Profile & Saved */}
          <aside className="space-y-8 lg:col-span-5">
            <section className="border border-slate-200 bg-[#f8fafc] p-5">
              <h2 className="mb-3 font-display text-xl font-bold">Profile Settings</h2>
              <form onSubmit={handleSaveProfile} className="space-y-3 text-sm">
                <label className="block">
                  <span className="mb-1 block font-semibold">Full Name</span>
                  <input
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="min-h-10 w-full border border-neutral-300 bg-white px-3"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block font-semibold">Phone</span>
                  <input
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    className="min-h-10 w-full border border-neutral-300 bg-white px-3"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block font-semibold">New Password (Optional)</span>
                  <input
                    type="password"
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Leave blank to keep current"
                    className="min-h-10 w-full border border-neutral-300 bg-white px-3"
                  />
                </label>
                {profileMsg && <p className="text-xs font-semibold text-brand">{profileMsg}</p>}
                <button type="submit" disabled={savingProfile} className={`${DARK_BTN} w-full`}>
                  {savingProfile ? 'Saving...' : 'Update Profile'}
                </button>
              </form>
            </section>

            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold">Saved Addresses</h2>
                <button
                  type="button"
                  onClick={() => setShowAddForm((v) => !v)}
                  className="text-sm font-bold text-brand hover:underline"
                >
                  {showAddForm ? 'Cancel' : '+ Add address'}
                </button>
              </div>

              {showAddForm && (
                <form
                  onSubmit={handleSaveAddress}
                  className="mb-4 space-y-3 border border-slate-200 bg-[#f8fafc] p-4 text-sm"
                >
                  <input
                    required
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="Label (Home / Detailing Studio)"
                    className="min-h-10 w-full border border-neutral-300 bg-white px-3"
                  />
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full Name"
                    className="min-h-10 w-full border border-neutral-300 bg-white px-3"
                  />
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone"
                    className="min-h-10 w-full border border-neutral-300 bg-white px-3"
                  />
                  <input
                    required
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    placeholder="Address Line 1"
                    className="min-h-10 w-full border border-neutral-300 bg-white px-3"
                  />
                  <input
                    value={line2}
                    onChange={(e) => setLine2(e.target.value)}
                    placeholder="Address Line 2 (Optional)"
                    className="min-h-10 w-full border border-neutral-300 bg-white px-3"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      className="min-h-10 w-full border border-neutral-300 bg-white px-2.5"
                    />
                    <input
                      required
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="State"
                      className="min-h-10 w-full border border-neutral-300 bg-white px-2.5"
                    />
                    <input
                      required
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="PIN"
                      className="min-h-10 w-full border border-neutral-300 bg-white px-2.5"
                    />
                  </div>
                  <button type="submit" disabled={saving} className={`${DARK_BTN} w-full`}>
                    {saving ? 'Saving...' : 'Save Address'}
                  </button>
                </form>
              )}

              {addresses.length === 0 ? (
                <p className="border border-slate-200 p-4 text-sm text-neutral-600">
                  No saved addresses yet. Add one here or during checkout.
                </p>
              ) : (
                <div className="space-y-3">
                  {addresses.map((addr) => (
                    <div key={addr.id} className="flex justify-between gap-3 border border-slate-200 p-4 text-sm">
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

            <section>
              <h2 className="mb-3 font-display text-2xl font-bold">Saved Wishlist</h2>
              {wishlistProducts.length === 0 ? (
                <p className="border border-slate-200 p-4 text-sm text-neutral-600">
                  Tap the heart icon on any product to save it here.
                </p>
              ) : (
                <ul className="divide-y divide-slate-200 border border-slate-200">
                  {wishlistProducts.map((p) => (
                    <li key={p.id} className="flex items-center gap-3 p-3">
                      <ProductPhoto product={p} className="size-14 bg-neutral-100 p-1.5" />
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
                        className="border border-neutral-300 px-3 py-2 text-xs font-bold hover:border-brand"
                      >
                        Add to bag
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      </div>
    </SiteShell>
  )
}

