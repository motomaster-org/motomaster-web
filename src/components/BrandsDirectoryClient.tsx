'use client'

import Link from 'next/link'
import { Icon } from '@/components/Icons'
import { Photo } from '@/components/ProductVisuals'
import { SHELL, SiteShell } from '@/components/SiteHeaderFooter'
import type { Brand, Category, Product } from '@/types/store'

export function BrandsDirectoryClient({
  brands,
  products,
  categories,
}: {
  brands: Brand[]
  products: Product[]
  categories: Category[]
}) {
  return (
    <SiteShell products={products} categories={categories}>
      <div className={`${SHELL} py-8 pb-28 sm:py-12 lg:pb-16`}>
        <div className="mb-8 border-b border-slate-200 pb-6">
          <p className="text-xs font-semibold tracking-[.17em] text-brand uppercase">
            Trusted makers
          </p>
          <h1 className="mt-2 font-display text-[clamp(2rem,4vw,3.2rem)] leading-[1.05] font-normal tracking-[-.03em] text-ink">
            Shop by Brand
          </h1>
          <p className="mt-2 max-w-[54ch] text-sm text-neutral-600">
            Select any brand below to browse its products in the catalog.
          </p>
        </div>

        {brands.length === 0 ? (
          <p className="border border-slate-200 bg-[#f8fafc] p-8 text-center text-sm text-neutral-600">
            No brands available right now.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5">
            {brands.map((brand) => {
              const count = products.filter(
                (p) => p.brandId === brand.id || p.brandSlug === brand.slug
              ).length
              return (
                <Link
                  key={brand.id}
                  href={`/shop?brand=${encodeURIComponent(brand.name)}`}
                  className="group flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 text-center shadow-xs transition-all hover:-translate-y-0.5 hover:border-brand hover:shadow-md"
                >
                  <div className="grid h-16 w-full place-items-center">
                    {brand.logoUrl ? (
                      <Photo
                        src={brand.logoUrl}
                        alt={brand.name}
                        className="h-12 w-32 object-contain transition-transform duration-200 group-hover:scale-105"
                      />
                    ) : (
                      <span className="font-display text-lg font-extrabold tracking-tight text-ink uppercase group-hover:text-brand">
                        {brand.name}
                      </span>
                    )}
                  </div>
                  <div className="w-full border-t border-slate-100 pt-2.5">
                    <p className="truncate text-sm font-semibold text-ink group-hover:text-brand">
                      {brand.name}
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-neutral-500">
                      <span>
                        {count} {count === 1 ? 'product' : 'products'}
                      </span>
                      <Icon name="arrow" size={12} />
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </SiteShell>
  )
}

