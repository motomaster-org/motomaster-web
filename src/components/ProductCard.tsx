'use client'

import Link from 'next/link'
import type { CSSProperties } from 'react'
import type { Product } from '@/types/store'
import { Icon } from './Icons'
import { ProductPhoto } from './ProductVisuals'
import { ICON_BTN } from './SiteHeaderFooter'
import { useStore } from './StoreContext'

export function ProductCard({
  product,
  badge,
  className = '',
  style,
}: {
  product: Product
  badge?: string | null
  className?: string
  style?: CSSProperties
}) {
  const { updateBag, savedIds, toggleSaved, setPanel, money } = useStore()
  const isSaved = savedIds.includes(product.id)

  return (
    <article
      style={style}
      className={`flex min-w-0 flex-col border border-slate-200 bg-white p-2.5 transition-all duration-300 ease-out hover:scale-[1.02] hover:shadow-md sm:p-3.5 ${className}`}
    >
      <div className="relative">
        <Link
          href={`/products/${product.slug}`}
          aria-label={`View ${product.brandName} ${product.name} details`}
          className="group block w-full overflow-hidden transition-colors duration-200 focus-visible:-outline-offset-2"
        >
          <ProductPhoto product={product} className="aspect-square w-full p-3 sm:p-4" />
        </Link>
        {badge && (
          <span className="pointer-events-none absolute bottom-2 left-2 bg-brand px-2 py-1 text-xs font-semibold tracking-wide text-white sm:top-3 sm:bottom-auto">
            {badge}
          </span>
        )}
        <div className="absolute top-1 right-1 sm:top-2 sm:right-2">
          <button
            type="button"
            aria-label={`Save ${product.name}`}
            aria-pressed={isSaved}
            onClick={() => toggleSaved(product)}
            className={`inline-flex size-8 shrink-0 items-center justify-center transition-colors hover:text-brand ${isSaved ? 'text-brand [&_svg]:fill-current' : ''}`}
          >
            <Icon name="heart" size={16} />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col pt-3">
        <p className="text-sm font-medium text-brand">{product.brandName}</p>
        <h3>
          <Link
            href={`/products/${product.slug}`}
            className="inline-flex min-h-11 items-center text-left text-base leading-tight font-bold tracking-tight hover:text-brand sm:text-lg"
          >
            {product.name}
          </Link>
        </h3>
        <p className="line-clamp-2 min-h-[2.45rem] text-sm leading-snug text-neutral-600">
          {product.subtitle}
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <div>
            <span className="text-sm font-bold sm:text-base">{money(product.price)}</span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="ml-1.5 text-xs text-neutral-500 line-through">
                {money(product.compareAtPrice)}
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={product.stockQty <= 0}
            className="inline-flex size-11 shrink-0 items-center justify-center bg-ink text-white transition-colors hover:bg-brand disabled:cursor-not-allowed disabled:opacity-40"
            aria-label={`Add ${product.name} to bag`}
            onClick={() => {
              updateBag(product, 1)
              setPanel('bag')
            }}
          >
            <Icon name="plus" size={18} />
          </button>
        </div>
      </div>
    </article>
  )
}

