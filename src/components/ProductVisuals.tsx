'use client'

import { useEffect, useState } from 'react'
import { MOTO_MASTER_LOGO } from '@/assets/motoMasterLogo'
import { toOptimizedProductWebpUrl } from '@/lib/media-url'
import type { Product } from '@/types/store'

export function Photo({
  src,
  alt,
  className,
}: {
  src: string
  alt: string
  className: string
}) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [src])

  if (failed || !src) {
    return (
      <span
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        className={`${className} grid place-items-center bg-neutral-100 text-center text-xs text-neutral-600`}
      >
        {alt || 'Image unavailable'}
      </span>
    )
  }

  return <img src={src} alt={alt} className={className} onError={() => setFailed(true)} />
}

export function ProductPhoto({
  product,
  className,
}: {
  product: Pick<Product, 'id' | 'name' | 'brandName' | 'packCount' | 'primaryImageUrl'>
  className: string
}) {
  const optimizedSrc = toOptimizedProductWebpUrl(product.primaryImageUrl, 900)

  if (product.packCount && product.packCount > 1) {
    return (
      <div
        className={`${className} flex items-stretch justify-center gap-1 px-2 py-3`}
        role="img"
        aria-label={`${product.packCount} bottles of ${product.brandName} ${product.name}`}
      >
        {Array.from({ length: product.packCount }, (_, index) => (
          <Photo
            key={index}
            src={optimizedSrc}
            alt=""
            className="h-full w-[24%] object-contain"
          />
        ))}
      </div>
    )
  }

  const isCutoutAsset = product.primaryImageUrl.startsWith('/assets/')

  return (
    <Photo
      key={`${product.id}-${optimizedSrc}`}
      src={optimizedSrc}
      alt={`${product.brandName} ${product.name}`}
      className={`${className} ${isCutoutAsset ? 'object-contain px-2 py-3' : 'object-cover'}`}
    />
  )
}

export function Logo(_props: { src?: string }) {
  return (
    <img
      src={MOTO_MASTER_LOGO.src}
      alt="Moto Master Car Care"
      width={MOTO_MASTER_LOGO.width}
      height={MOTO_MASTER_LOGO.height}
      className="h-[48px] w-[78px] object-contain sm:h-[58px] sm:w-[94px]"
    />
  )
}

