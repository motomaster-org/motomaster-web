'use client'

import { useState } from 'react'
import type { Brand, Category, OrderStatus, Product } from '@/types/store'
import { Icon } from '../Icons'
import type { ProductFormState } from './types'

export const MAX_PRODUCT_IMAGES = 4

export function generateAutoSku(
  name: string,
  brandId: number,
  packCount: string,
  volumeLabel: string,
  brands: Brand[]
): string {
  const brandCode =
    (brands.find((b) => b.id === brandId)?.name || 'MM')
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 3) || 'MM'
  const nameCode =
    name
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 6) || 'PROD'
  const packNum = Number(packCount)
  const suffix =
    packNum > 1
      ? packNum === 2
        ? 'DUO'
        : packNum === 3
          ? 'TRIO'
          : `${packNum}PK`
      : volumeLabel.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6) || '1PK'
  const rand = Math.floor(100 + Math.random() * 900)
  return `MM-${brandCode}-${nameCode}-${suffix}-${rand}`
}

export function emptyProductForm(brands: Brand[], categories: Category[]): ProductFormState {
  const defaultBrandId = brands[0]?.id ?? 1
  return {
    name: '',
    sku: generateAutoSku('', defaultBrandId, '', '1000 ml', brands),
    subtitle: '',
    brandId: defaultBrandId,
    categoryId: categories[0]?.id ?? '',
    price: '',
    compareAtPrice: '',
    packCount: '',
    volumeLabel: '1000 ml',
    sizeVariants: [],
    cutLevel: '5',
    glossLevel: '8',
    description: '',
    howToUse:
      'Use a compatible foam or microfiber pad and follow the instructions on the bottle.',
    primaryImageUrl: '',
    galleryUrls: [],
    stockQty: '25',
    isNewArrival: false,
    isBestSeller: false,
    bestSellerRank: '',
    isFeatured: false,
    isActive: true,
    shippingType: 'non_weight_based',
    weight: '',
    weightUnit: 'g',
  }
}

export function getProductImageList(
  form: Pick<ProductFormState, 'primaryImageUrl' | 'galleryUrls'>
): string[] {
  return Array.from(
    new Set(
      [form.primaryImageUrl, ...form.galleryUrls]
        .map((u) => u.trim())
        .filter(Boolean)
    )
  ).slice(0, MAX_PRODUCT_IMAGES)
}

export function toProductForm(p: Product): ProductFormState {
  return {
    id: p.id,
    name: p.name,
    sku: p.sku,
    subtitle: p.subtitle,
    brandId: p.brandId,
    categoryId: p.categoryId ?? '',
    price: String(p.price),
    compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : '',
    packCount: p.packCount ? String(p.packCount) : '',
    volumeLabel: p.volumeLabel,
    sizeVariants: (p.sizeVariants ?? []).map((v) => ({
      id: v.id,
      sizeLabel: v.sizeLabel,
      price: String(v.price),
      compareAtPrice: v.compareAtPrice ? String(v.compareAtPrice) : '',
      sku: v.sku,
      stockQty: String(v.stockQty),
    })),
    cutLevel: p.cutLevel != null ? String(p.cutLevel) : '',
    glossLevel: p.glossLevel != null ? String(p.glossLevel) : '',
    description: p.description,
    howToUse: p.howToUse,
    primaryImageUrl: p.primaryImageUrl,
    galleryUrls: Array.from(
      new Set([p.primaryImageUrl, ...p.galleryUrls].map((u) => u.trim()).filter(Boolean))
    ).slice(0, MAX_PRODUCT_IMAGES),
    stockQty: String(p.stockQty),
    isNewArrival: p.isNewArrival,
    isBestSeller: p.isBestSeller,
    bestSellerRank: p.bestSellerRank ? String(p.bestSellerRank) : '',
    isFeatured: p.isFeatured,
    isActive: p.isActive,
    shippingType: p.shippingType ?? 'non_weight_based',
    weight: p.weight != null && p.weight > 0 ? String(p.weight) : '',
    weightUnit: p.weightUnit ?? 'g',
  }
}

export const ORDER_STATUS_STYLE: Record<OrderStatus, string> = {
  pending_payment: 'bg-amber-100 text-amber-900',
  confirmed: 'bg-blue-100 text-blue-900',
  processing: 'bg-indigo-100 text-indigo-900',
  shipped: 'bg-purple-100 text-purple-900',
  delivered: 'bg-emerald-100 text-emerald-900',
  cancelled: 'bg-red-100 text-red-900',
}

export function ImageDropzone({
  label,
  hint = 'Drag & drop image here, or click to browse',
  multiple = false,
  disabled = false,
  onFiles,
}: {
  label: string
  hint?: string
  multiple?: boolean
  disabled?: boolean
  onFiles: (files: File[]) => void
}) {
  const [dragging, setDragging] = useState(false)

  function handleDrop(e: React.DragEvent<HTMLLabelElement>) {
    e.preventDefault()
    e.stopPropagation()
    setDragging(false)
    if (disabled) return
    const dropped = Array.from(e.dataTransfer.files).filter(
      (f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif|svg)$/i.test(f.name)
    )
    if (dropped.length > 0) {
      onFiles(multiple ? dropped : [dropped[0]])
    }
  }

  return (
    <label
      onDragOver={(e) => {
        e.preventDefault()
        if (!disabled) setDragging(true)
      }}
      onDragLeave={(e) => {
        e.preventDefault()
        setDragging(false)
      }}
      onDrop={handleDrop}
      className={`relative flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden border-2 border-dashed px-4 py-3 text-center transition-all ${
        disabled
          ? 'pointer-events-none border-brand/60 bg-blue-50/60'
          : dragging
            ? 'border-brand bg-blue-50/70'
            : 'border-slate-300 bg-white hover:border-brand hover:bg-slate-50'
      }`}
    >
      {disabled ? (
        <>
          <div className="flex items-center gap-2 text-xs font-bold text-brand">
            <span className="inline-block size-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
            <span className="animate-pulse">Uploading image...</span>
          </div>
          <div className="mt-1 h-1.5 w-44 overflow-hidden rounded-full bg-blue-100">
            <div className="h-full w-1/2 animate-[pulse_1s_ease-in-out_infinite] rounded-full bg-brand" />
          </div>
          <span className="text-[11px] text-neutral-500">Optimizing and saving media...</span>
        </>
      ) : (
        <>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink">
            <Icon name="upload" size={15} />
            {label}
          </span>
          <span className="text-[11px] text-neutral-500">{hint}</span>
        </>
      )}
      <input
        type="file"
        accept="image/*"
        multiple={multiple}
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          const picked = Array.from(e.target.files || [])
          if (picked.length > 0) {
            onFiles(multiple ? picked : [picked[0]])
          }
          e.target.value = ''
        }}
      />
    </label>
  )
}

