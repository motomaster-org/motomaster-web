'use client'

import { useMemo } from 'react'
import type { Product } from '@/types/store'
import { searchProducts } from '@/lib/search'
import { Icon } from '../../Icons'
import { useStore } from '../../StoreContext'
import { ProductResultList } from './ProductResultList'

export function SearchDrawer({
  products,
  query,
  setQuery,
}: {
  products: Product[]
  query: string
  setQuery: (q: string) => void
}) {
  const { setPanel } = useStore()
  const searchResults = useMemo(() => searchProducts(products, query), [products, query])

  return (
    <div className="px-5 py-5 sm:px-7">
      <label
        htmlFor="product-search"
        className="mb-2 block text-xs font-bold tracking-wider text-neutral-500 uppercase"
      >
        Find a product
      </label>
      <div className="mb-3 flex items-center overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
        <span className="pl-3.5 text-neutral-400">
          <Icon name="search" size={18} />
        </span>
        <input
          id="product-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Try Rupes, Menzerna, or polish..."
          className="min-h-11 w-full flex-1 bg-transparent px-3 text-sm text-ink focus:outline-none"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setQuery('')}
            className="pr-3 text-neutral-400 hover:text-ink"
          >
            <Icon name="close" size={16} />
          </button>
        )}
      </div>
      <p role="status" className="text-xs font-semibold text-neutral-500">
        {searchResults.length} {searchResults.length === 1 ? 'related product' : 'related products'}
      </p>
      <ProductResultList
        list={searchResults}
        empty="No products match your search."
        onSelect={() => setPanel(null)}
      />
    </div>
  )
}

