import type { ShippingType, WeightUnit } from '@/types/store'

export type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'brands'
  | 'banners'
  | 'orders'
  | 'payments'
  | 'customers'
  | 'contacts'
  | 'shipping'
  | 'settings'

export interface IntegrationStatus {
  mysql: boolean
  cloudinary: boolean
  razorpay: boolean
  brevo: boolean
}

export interface ProductFormState {
  id?: number
  name: string
  sku: string
  subtitle: string
  brandId: number
  categoryId: number | ''
  price: string
  compareAtPrice: string
  packCount: string
  volumeLabel: string
  sizeVariants: Array<{
    id: string
    sizeLabel: string
    price: string
    compareAtPrice: string
    sku: string
    stockQty: string
  }>
  cutLevel: string
  glossLevel: string
  description: string
  howToUse: string
  primaryImageUrl: string
  galleryUrls: string[]
  stockQty: string
  isNewArrival: boolean
  isBestSeller: boolean
  bestSellerRank: string
  isFeatured: boolean
  isActive: boolean
  shippingType: ShippingType
  weight: string
  weightUnit: WeightUnit
}

