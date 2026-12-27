'use client'

import { useState, type FormEvent } from 'react'
import { Icon } from '@/components/Icons'
import { DARK_BTN, SHELL, SiteShell } from '@/components/SiteHeaderFooter'
import type { Category, Product, StoreSettings } from '@/types/store'

function buildGoogleMapsEmbedUrl(locationUrl: string, storeAddress: string): string {
  const raw = locationUrl.trim()
  if (raw) {
    if (raw.includes('/maps/embed') || raw.includes('output=embed')) {
      return raw
    }
    try {
      const parsed = new URL(raw)
      const q = parsed.searchParams.get('q') || parsed.searchParams.get('query')
      if (q) {
        return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=14&output=embed`
      }
      const coordMatch = raw.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)
      if (coordMatch) {
        return `https://maps.google.com/maps?q=${coordMatch[1]},${coordMatch[2]}&z=15&output=embed`
      }
    } catch {
      // Fall through to address-based embed
    }
  }

  const fallbackQuery =
    storeAddress.trim() ||
    'Angamaly Perumbavoor Road, Angamaly, Ernakulam, Kerala 683572'
  return `https://maps.google.com/maps?q=${encodeURIComponent(fallbackQuery)}&z=13&output=embed`
}

export function ContactPageClient({
  settings,
  products,
  categories,
}: {
  settings: StoreSettings
  products: Product[]
  categories: Category[]
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    setSubmitted(false)
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, subject, message }),
      })
      const data = (await res.json()) as { ok?: boolean; error?: string }
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not send message right now.')
      }
      setSubmitted(true)
      setName('')
      setEmail('')
      setPhone('')
      setSubject('')
      setMessage('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send message.')
    } finally {
      setSubmitting(false)
    }
  }

  const mapEmbedUrl = buildGoogleMapsEmbedUrl(
    settings.locationUrl || '',
    settings.storeAddress || ''
  )

  return (
    <SiteShell products={products} categories={categories}>
      <section className="border-b border-slate-200/80 bg-white py-12 sm:py-16">
        <div className={`${SHELL} grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14`}>
          {/* Left: Store & Location Details */}
          <div className="space-y-6">
            <div>
              <p className="text-xs font-normal tracking-widest text-brand uppercase">
                Get in Touch
              </p>
              <h1 className="mt-2 font-display text-3xl font-normal tracking-tight text-ink sm:text-5xl">
                Contact {settings.storeName}
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-neutral-600 sm:text-base">
                Have questions about car wash machines, pressure washers, detailing compounds, or
                your order? Send us a message and our team in Kerala will get back to you.
              </p>
            </div>

            <div className="space-y-4 rounded-2xl border border-slate-200 bg-[#f8fafc] p-6">
              <div>
                <h2 className="font-display text-xs font-bold tracking-wider text-neutral-500 uppercase">
                  Service Locations
                </h2>
                <p className="mt-1 text-sm font-semibold text-ink">
                  {settings.storeAddress?.trim() ||
                    'Angamaly Perumbavoor Road, Nearby Landmark: Opp., Angamaly, Ernakulam, Kerala 683572'}
                </p>
                {settings.locationUrl?.trim() && (
                  <a
                    href={settings.locationUrl.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline"
                  >
                    Open Location in Google Maps <Icon name="arrow" size={14} />
                  </a>
                )}
              </div>

              {settings.supportEmail && (
                <div className="border-t border-slate-200/80 pt-4">
                  <h2 className="font-display text-xs font-bold tracking-wider text-neutral-500 uppercase">
                    Email Support
                  </h2>
                  <a
                    href={`mailto:${settings.supportEmail}`}
                    className="mt-1 inline-block text-sm font-semibold text-ink hover:text-brand hover:underline"
                  >
                    {settings.supportEmail}
                  </a>
                </div>
              )}

              {settings.dispatchHours && (
                <div className="border-t border-slate-200/80 pt-4">
                  <h2 className="font-display text-xs font-bold tracking-wider text-neutral-500 uppercase">
                    Support &amp; Dispatch Hours
                  </h2>
                  <p className="mt-1 text-sm text-neutral-700">{settings.dispatchHours}</p>
                </div>
              )}
            </div>
          </div>

          {/* Right: Contact Form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="font-display text-xl font-bold text-ink">Send Us a Message</h2>
            <p className="mt-1 text-sm text-neutral-600">
              Fill out the form below and our team will review it in the admin desk.
            </p>

            {submitted && (
              <div
                role="status"
                className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900"
              >
                Thank you! Your message has been received. We will get back to you shortly.
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm">
                  <span className="mb-1.5 block font-semibold text-ink">
                    Your Name <span className="text-red-600">*</span>
                  </span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="min-h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm outline-none focus:border-brand"
                  />
                </label>

                <label className="block text-sm">
                  <span className="mb-1.5 block font-semibold text-ink">
                    Email Address <span className="text-red-600">*</span>
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="min-h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm outline-none focus:border-brand"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm">
                  <span className="mb-1.5 block font-semibold text-ink">Phone (Optional)</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="min-h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm outline-none focus:border-brand"
                  />
                </label>

                <label className="block text-sm">
                  <span className="mb-1.5 block font-semibold text-ink">Subject</span>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Product inquiry, order help..."
                    className="min-h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm outline-none focus:border-brand"
                  />
                </label>
              </div>

              <label className="block text-sm">
                <span className="mb-1.5 block font-semibold text-ink">
                  Message <span className="text-red-600">*</span>
                </span>
                <textarea
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us what you are looking for..."
                  className="w-full rounded-lg border border-slate-300 p-3.5 text-sm outline-none focus:border-brand"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className={`${DARK_BTN} w-full justify-center disabled:opacity-50 sm:w-auto`}
              >
                {submitting ? 'Sending...' : 'Send Message'}
                <Icon name="arrow" size={16} />
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Full-Width Location Map */}
      <section aria-label="Store Location Map" className="w-full border-b border-slate-200/80 bg-[#f8fafc]">
        <div className="w-full overflow-hidden">
          <iframe
            src={mapEmbedUrl}
            title={`${settings.storeName} Location Map`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
            className="block h-[340px] w-full border-0 sm:h-[420px] lg:h-[460px]"
          />
        </div>
      </section>
    </SiteShell>
  )
}

