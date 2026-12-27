'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { Category } from '@/types/store'
import { Icon } from '../Icons'
import { Logo } from '../ProductVisuals'
import { useStore } from '../StoreContext'
import { SHELL } from './layoutStyles'

export function SiteFooter({
  pathname,
  navCategories,
}: {
  pathname: string
  navCategories: Category[]
}) {
  const { settings, setPanel } = useStore()
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterStatus, setNewsletterStatus] = useState<
    'idle' | 'loading' | 'success' | 'error'
  >('idle')
  const [newsletterMessage, setNewsletterMessage] = useState('')
  const [footerAccordion, setFooterAccordion] = useState<'categories' | 'care' | null>(null)

  async function handleNewsletterSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!newsletterEmail.trim()) return
    setNewsletterStatus('loading')
    setNewsletterMessage('')
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail }),
      })
      const data = (await res.json()) as { ok?: boolean; error?: string }
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not subscribe right now.')
      }
      setNewsletterStatus('success')
      setNewsletterMessage('Subscribed! Watch your inbox for product updates.')
      setNewsletterEmail('')
    } catch (err) {
      setNewsletterStatus('error')
      setNewsletterMessage(err instanceof Error ? err.message : 'Subscription failed.')
    }
  }

  return (
    <footer
      className={`${
        pathname === '/' ? 'block' : 'hidden md:block'
      } border-t border-white/10 bg-black pb-20 text-white md:pb-0`}
    >
      <div
        className={`${SHELL} grid grid-cols-1 gap-x-8 gap-y-10 py-10 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.9fr_0.9fr_1.15fr] lg:py-16`}
      >
        {/* Column 1: Brand, Address & Social Media */}
        <div className="space-y-4">
          <Link
            href="/"
            aria-label="Moto Master home"
            className="inline-flex min-h-11 w-fit items-center"
          >
            <Logo
              src={settings.logoUrl}
              className="h-12 w-[68px] rounded-lg object-contain sm:h-[54px] sm:w-[84px]"
            />
          </Link>

          {settings.tagline && (
            <p className="max-w-[34ch] text-sm leading-relaxed text-neutral-300">
              {settings.tagline}
            </p>
          )}

          {settings.storeAddress?.trim() && (
            <p className="max-w-[36ch] whitespace-pre-line text-sm leading-relaxed text-neutral-400">
              {settings.storeAddress.trim()}
            </p>
          )}
          {settings.locationUrl?.trim() && (
            <a
              href={settings.locationUrl.trim()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#93c5fd] transition-colors hover:underline"
            >
              View Location on Maps <Icon name="arrow" size={12} />
            </a>
          )}
          <p className="max-w-[36ch] text-xs leading-relaxed text-neutral-400">
            Angamaly, Ernakulam, Kerala 683572 · Serving all of Kerala.
          </p>

          {(settings.socialLinks?.instagram ||
            settings.socialLinks?.facebook ||
            settings.socialLinks?.youtube ||
            settings.socialLinks?.whatsapp) && (
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {settings.socialLinks.instagram && (
                <a
                  href={settings.socialLinks.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="inline-flex size-9 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-brand hover:bg-brand"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="2" y="2" width="20" height="20" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                  </svg>
                </a>
              )}
              {settings.socialLinks.facebook && (
                <a
                  href={settings.socialLinks.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="inline-flex size-9 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-brand hover:bg-brand"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                  </svg>
                </a>
              )}
              {settings.socialLinks.youtube && (
                <a
                  href={settings.socialLinks.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="inline-flex size-9 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-brand hover:bg-brand"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
                    <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="currentColor" stroke="none" />
                  </svg>
                </a>
              )}
              {settings.socialLinks.whatsapp && (
                <a
                  href={settings.socialLinks.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  className="inline-flex size-9 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-brand hover:bg-brand"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                  </svg>
                </a>
              )}
            </div>
          )}
        </div>

        {/* Column 2: Categories */}
        <div>
          <button
            type="button"
            onClick={() =>
              setFooterAccordion((cur) => (cur === 'categories' ? null : 'categories'))
            }
            aria-expanded={footerAccordion === 'categories'}
            className="flex w-full items-center justify-between text-left font-display text-xs font-bold tracking-[.16em] text-neutral-300 uppercase sm:hidden"
          >
            <span>Categories</span>
            <span
              className={`transition-transform duration-200 ${
                footerAccordion === 'categories' ? 'rotate-180' : ''
              }`}
            >
              <Icon name="chevron" size={16} />
            </span>
          </button>
          <h3 className="hidden font-display text-xs font-bold tracking-[.16em] text-neutral-400 uppercase sm:block">
            Categories
          </h3>
          <div
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out sm:grid-rows-[1fr] sm:opacity-100 ${
              footerAccordion === 'categories'
                ? 'grid-rows-[1fr] opacity-100'
                : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden">
              <ul className="mt-3 space-y-2.5 text-sm sm:mt-4">
                <li>
                  <Link
                    href="/shop"
                    className="text-neutral-200 transition-colors hover:text-[#93c5fd]"
                  >
                    Shop All
                  </Link>
                </li>
                {navCategories
                  .filter((c) => c.parentId === null)
                  .slice(0, 6)
                  .map((cat) => (
                    <li key={cat.id}>
                      <Link
                        href={`/category/${cat.slug}`}
                        className="text-neutral-200 transition-colors hover:text-[#93c5fd]"
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Column 3: Customer Care */}
        <div>
          <button
            type="button"
            onClick={() => setFooterAccordion((cur) => (cur === 'care' ? null : 'care'))}
            aria-expanded={footerAccordion === 'care'}
            className="flex w-full items-center justify-between text-left font-display text-xs font-bold tracking-[.16em] text-neutral-300 uppercase sm:hidden"
          >
            <span>Customer Care</span>
            <span
              className={`transition-transform duration-200 ${
                footerAccordion === 'care' ? 'rotate-180' : ''
              }`}
            >
              <Icon name="chevron" size={16} />
            </span>
          </button>
          <h3 className="hidden font-display text-xs font-bold tracking-[.16em] text-neutral-400 uppercase sm:block">
            Customer Care
          </h3>
          <div
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out sm:grid-rows-[1fr] sm:opacity-100 ${
              footerAccordion === 'care'
                ? 'grid-rows-[1fr] opacity-100'
                : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden">
              <ul className="mt-3 space-y-2.5 text-sm sm:mt-4">
                <li>
                  <button
                    type="button"
                    onClick={() => setPanel('track')}
                    className="text-neutral-200 transition-colors hover:text-[#93c5fd]"
                  >
                    Track Order
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setPanel('shipping')}
                    className="text-neutral-200 transition-colors hover:text-[#93c5fd]"
                  >
                    Shipping &amp; Returns
                  </button>
                </li>
                <li>
                  <Link
                    href="/about"
                    className="text-neutral-200 transition-colors hover:text-[#93c5fd]"
                  >
                    About Moto Master
                  </Link>
                </li>
                <li>
                  <Link
                    href="/contact"
                    className="text-neutral-200 transition-colors hover:text-[#93c5fd]"
                  >
                    Contact Us
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setPanel('privacy')}
                    className="text-neutral-200 transition-colors hover:text-[#93c5fd]"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setPanel('terms')}
                    className="text-neutral-200 transition-colors hover:text-[#93c5fd]"
                  >
                    Terms &amp; Conditions
                  </button>
                </li>
                {settings.supportEmail && (
                  <li>
                    <a
                      href={`mailto:${settings.supportEmail}`}
                      className="text-neutral-300 transition-colors hover:text-[#93c5fd]"
                    >
                      {settings.supportEmail}
                    </a>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>

        {/* Column 4: Newsletter */}
        <div className="space-y-3">
          <h3 className="font-display text-xs font-bold tracking-[.16em] text-neutral-400 uppercase">
            Newsletter
          </h3>
          <p className="text-sm text-neutral-300">
            Get product drops, detailing guides, and exclusive offers.
          </p>
          <form
            onSubmit={handleNewsletterSubmit}
            className="flex min-w-0 overflow-hidden rounded-lg bg-white/10"
          >
            <label htmlFor="footer-newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="footer-newsletter-email"
              type="email"
              required
              value={newsletterEmail}
              onChange={(event) => setNewsletterEmail(event.target.value)}
              placeholder="Enter your email"
              className="min-h-11 min-w-0 flex-1 bg-transparent px-3 text-sm text-white placeholder:text-xs placeholder:text-neutral-400"
            />
            <button
              type="submit"
              disabled={newsletterStatus === 'loading'}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-none bg-brand px-4 text-xs font-bold tracking-wider text-white uppercase transition-colors hover:bg-navy disabled:opacity-50"
            >
              {newsletterStatus === 'loading' ? 'Saving...' : 'Subscribe'}
              <Icon name="arrow" size={14} />
            </button>
          </form>
          {newsletterMessage && (
            <p
              role="status"
              className={`mt-1.5 text-xs font-semibold ${
                newsletterStatus === 'error' ? 'text-red-400' : 'text-[#93c5fd]'
              }`}
            >
              {newsletterMessage}
            </p>
          )}
        </div>
      </div>

      <div className="border-t border-white/15">
        <div
          className={`${SHELL} flex flex-col items-center justify-center gap-2 py-5 text-center text-xs text-neutral-400 sm:flex-row sm:flex-wrap sm:justify-between sm:gap-3 sm:text-left`}
        >
          <p>
            &copy; {new Date().getFullYear()} {settings.storeName}. All rights reserved.
          </p>
          {settings.dispatchHours && (
            <p className="text-neutral-400">{settings.dispatchHours}</p>
          )}
        </div>
      </div>
    </footer>
  )
}

