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
  const savingsPercent =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0
  const displayBadge = badge || (savingsPercent > 0 ? `SAVE ${savingsPercent}%` : null)

  return (
    <article
      style={style}
      className={`flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-2 transition-all duration-300 ease-out hover:scale-[1.02] hover:shadow-md sm:p-3.5 ${className}`}
    >
      <div className="relative">
        <Link
          href={`/products/${product.slug}`}
          aria-label={`View ${product.brandName} ${product.name} details`}
          className="group block w-full overflow-hidden transition-colors duration-200 focus-visible:-outline-offset-2"
        >
          <ProductPhoto product={product} className="aspect-[5/4] w-full p-2 sm:aspect-square sm:p-4" />
        </Link>
        {displayBadge && (
          <span className="pointer-events-none absolute top-1.5 left-1.5 rounded bg-orange-500 px-1.5 py-0.5 text-[9px] leading-tight font-bold tracking-wide text-white uppercase sm:top-2.5 sm:left-2.5 sm:px-2 sm:text-[10px]">
            {displayBadge}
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

      <div className="flex flex-1 flex-col pt-1.5 sm:pt-3">
        {product.brandName && (
          <p className="truncate text-[11px] font-medium text-brand sm:text-xs">
            {product.brandName}
          </p>
        )}
        <h3>
          <Link
            href={`/products/${product.slug}`}
            className="inline-flex min-h-8 items-center text-left text-sm leading-tight font-normal tracking-tight hover:text-brand sm:min-h-11 sm:text-lg"
          >
            <span className="line-clamp-2 sm:line-clamp-none">{product.name}</span>
          </Link>
        </h3>
        <p className="hidden min-h-[2.45rem] text-sm leading-snug text-neutral-600 sm:line-clamp-2">
          {product.subtitle}
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2 sm:pt-3">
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
            className="inline-flex size-9 shrink-0 items-center justify-center bg-brand text-white transition-colors hover:bg-navy disabled:cursor-not-allowed disabled:opacity-40 sm:size-11"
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

