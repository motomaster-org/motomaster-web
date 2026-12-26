'use client'

import Link from 'next/link'
import { Icon } from '@/components/Icons'
import { DARK_BTN, SHELL, SiteShell } from '@/components/SiteHeaderFooter'
import type { Category, Product, StoreSettings } from '@/types/store'

export function AboutPageClient({
  settings,
  products,
  categories,
}: {
  settings: StoreSettings
  products: Product[]
  categories: Category[]
}) {
  const firstHero = settings.heroImageUrl?.split(',')[0]?.trim() || settings.heroImageUrl
  const aboutImage = settings.aboutImageUrl || firstHero

  const highlights = [
    {
      icon: 'shield',
      title: '100% Authentic Products',
      text: 'Directly sourced shampoos, polishing compounds, coatings, and detailing machines.',
    },
    {
      icon: 'check',
      title: 'Built for Studios & Daily Drives',
      text: 'Reliable, paint-safe formulas trusted by workshops and car enthusiasts alike.',
    },
    {
      icon: 'box',
      title: 'Careful Packing & Fast Dispatch',
      text: 'Leak-proof sealing, secure cushioning, and prompt shipping across India.',
    },
  ]

  return (
    <SiteShell products={products} categories={categories}>
      {/* Main Split About Section */}
      <section className="border-b border-slate-200/80 bg-white py-12 sm:py-16 lg:py-20">
        <div
          className={`${SHELL} grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-14`}
        >
          <div>
            <p className="text-xs font-bold tracking-widest text-brand uppercase">
              About {settings.storeName}
            </p>
            <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">
              {settings.heroTitle || 'Care for the drive.'}
            </h1>
            <p className="mt-5 text-base leading-relaxed text-neutral-700 sm:text-lg">
              {settings.aboutText ||
                'Moto Master Car Care brings together genuine car wash, paint correction, and detailing essentials for enthusiasts and detailing studios across India.'}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-neutral-600 sm:text-base">
              Serving customers from Angamaly (Ernakulam) and Idukki, Kerala, we focus on proven
              automotive care products, car wash machines, and detailing essentials that deliver
              consistent gloss, deep cleaning, and lasting surface protection—without guesswork.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link href="/shop" className={DARK_BTN}>
                Explore Catalog <Icon name="arrow" size={17} />
              </Link>
              <Link
                href="/best-sellers"
                className="inline-flex min-h-12 items-center text-sm font-bold text-ink transition-colors hover:text-brand"
              >
                View Best Sellers
              </Link>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-[#f8fafc] shadow-sm">
            {aboutImage ? (
              <img
                src={aboutImage}
                alt={`${settings.storeName} car care`}
                className="aspect-[4/3] w-full object-cover"
              />
            ) : (
              <div className="grid aspect-[4/3] w-full place-items-center bg-navy text-white">
                <span className="font-display text-xl font-bold">{settings.storeName}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3 Core Highlights */}
      <section className="border-t border-slate-100 bg-white py-12 sm:py-16">
        <div className={`${SHELL} grid gap-4 sm:grid-cols-3 sm:gap-6`}>
          {highlights.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200/80 bg-white p-6"
            >
              <div className="inline-flex size-10 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <Icon name={item.icon} size={20} />
              </div>
              <h2 className="mt-4 font-display text-base font-bold text-ink">
                {item.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Clean Contact & Store Info Strip */}
      <section className="border-t border-slate-200/80 bg-white py-10 sm:py-12">
        <div
          className={`${SHELL} flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center`}
        >
          <div>
            <p className="text-xs font-bold tracking-widest text-neutral-500 uppercase">
              Angamaly (Ernakulam) · Idukki · Kerala
            </p>
            <p className="mt-1 text-sm text-neutral-600">
              Need product recommendations or order assistance?
              {settings.supportEmail ? (
                <>
                  {' '}
                  Reach us at{' '}
                  <a
                    href={`mailto:${settings.supportEmail}`}
                    className="font-bold text-ink hover:text-brand hover:underline"
                  >
                    {settings.supportEmail}
                  </a>
                  .
                </>
              ) : null}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {settings.locationUrl?.trim() && (
              <a
                href={settings.locationUrl.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-ink transition-colors hover:border-brand hover:text-brand"
              >
                View Store Location <Icon name="arrow" size={14} />
              </a>
            )}
            <Link
              href="/contact"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-ink transition-colors hover:border-brand hover:text-brand"
            >
              Contact Us
            </Link>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 text-sm font-bold text-brand hover:underline"
            >
              Shop All Products <Icon name="arrow" size={15} />
            </Link>
          </div>
        </div>
      </section>
    </SiteShell>
  )
}
