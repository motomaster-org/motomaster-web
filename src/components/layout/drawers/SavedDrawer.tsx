'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import type { Product } from '@/types/store'
import { Icon } from '../../Icons'
import { useStore } from '../../StoreContext'
import { DARK_BTN } from '../layoutStyles'
import { ProductResultList } from './ProductResultList'

export function SavedDrawer({ products }: { products: Product[] }) {
  const { savedIds, setPanel } = useStore()
  const savedProducts = useMemo(
    () => products.filter((product) => savedIds.includes(product.id)),
    [products, savedIds]
  )

  return (
    <div className="flex flex-1 flex-col px-5 py-6 sm:px-7">
      {savedProducts.length > 0 ? (
        <ProductResultList
          list={savedProducts}
          empty=""
          onSelect={() => setPanel(null)}
        />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
          <div className="mb-4 grid size-16 place-items-center bg-[#f4f6f9] text-brand">
            <Icon name="heart" size={28} />
          </div>
          <p className="font-display text-lg font-bold text-ink">Your wishlist is empty</p>
          <p className="mt-1.5 max-w-[26ch] text-sm text-neutral-600">
            Nothing saved yet. Tap the heart on a product to save it to your wishlist.
          </p>
          <Link
            href="/shop"
            onClick={() => setPanel(null)}
            className={`${DARK_BTN} mt-6`}
          >
            Explore the catalog <Icon name="arrow" size={17} />
          </Link>
        </div>
      )}
    </div>
  )
}

