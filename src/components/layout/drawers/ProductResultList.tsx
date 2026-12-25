'use client'

import Link from 'next/link'
import type { Product } from '@/types/store'
import { ProductPhoto } from '../../ProductVisuals'
import { useStore } from '../../StoreContext'

export function ProductResultList({
  list,
  empty,
  onSelect,
}: {
  list: Product[]
  empty: string
  onSelect: () => void
}) {
  const { money } = useStore()

  if (!list.length) {
    return <p className="py-6 text-sm text-neutral-700">{empty}</p>
  }

  return (
    <ul className="space-y-2.5 pt-3">
      {list.map((product) => (
        <li key={product.id}>
          <Link
            href={`/products/${product.slug}`}
            onClick={onSelect}
            className="group flex w-full items-center gap-3.5 rounded-xl border border-slate-100 bg-white p-3 text-left shadow-xs transition-all hover:border-brand/40"
          >
            <ProductPhoto
              product={product}
              className="size-16 shrink-0 rounded-lg bg-[#f8fafc] p-1.5"
            />
            <span className="min-w-0 flex-1 space-y-0.5">
              <span className="block truncate text-[11px] font-semibold text-brand">
                {product.brandName}
                {product.categoryName && product.categoryName !== 'Uncategorized'
                  ? ` · ${product.categoryName}`
                  : ''}
              </span>
              <span className="block truncate text-sm font-bold text-ink group-hover:text-brand">
                {product.name}
              </span>
              <span className="line-clamp-1 text-xs text-neutral-500">
                {product.subtitle}
              </span>
            </span>
            <span className="shrink-0 text-sm font-bold text-ink">{money(product.price)}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
