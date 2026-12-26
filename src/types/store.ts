export type CurrencyCode = 'INR' | 'USD'

export type ShippingType = 'weight_based' | 'non_weight_based'
export type WeightUnit = 'g' | 'kg'
export type WeightPricingMode = 'per_kg' | 'slabs'

export interface WeightShippingSlab {
  id: string
  label: string
  minGrams: number
  maxGrams: number | null
  charge: number
}

export interface SocialLinks {
  instagram: string
  facebook: string
  youtube: string
  whatsapp: string
}

export interface HeroBannerSlide {
  id: string
  eyebrow: string
  title: string
  subtitle: string
  desktopImageUrl: string
  mobileImageUrl: string | null
  categorySlug?: string | null
}

export interface StoreSettings {
  id: number
  storeName: string
  tagline: string
  currencyCode: CurrencyCode
  currencySymbol: string
  freeShippingThreshold: number
  shippingFee: number
  nonWeightShippingEnabled: boolean
  nonWeightFixedCharge: number
  nonWeightFreeShippingThreshold: number
  weightPricingMode: WeightPricingMode
  weightBaseGrams: number
  weightBaseCharge: number
  weightAdditionalKgCharge: number
  weightShippingSlabs: WeightShippingSlab[]
  announcementText: string
  headerBadgeText: string
  heroEyebrow: string
  heroTitle: string
  heroSubtitle: string
  heroImageUrl: string
  heroMobileImageUrl: string | null
  heroBanners: HeroBannerSlide[]
  offerEyebrow: string
  offerTitle: string
  offerSubtitle: string
  offerImageUrl: string
  offerMobileImageUrl: string | null
  offerProductSlug: string | null
  logoUrl: string
  supportEmail: string
  dispatchHours: string
  footerBadgeText: string
  aboutText: string
  aboutImageUrl: string | null
  storeAddress: string
  locationUrl: string
  socialLinks: SocialLinks
}

export interface Brand {
  id: number
  name: string
  slug: string
  logoUrl: string | null
  description: string | null
  isActive: boolean
  sortOrder: number
}

export interface Category {
  id: number
  parentId: number | null
  parentName?: string | null
  name: string
  slug: string
  description: string | null
  imageUrl: string | null
  sortOrder: number
  isActive: boolean
}

export interface ProductSizeVariant {
  id: string
  sizeLabel: string
  price: number
  compareAtPrice: number | null
  sku: string
  stockQty: number
}

export interface Product {
  id: number
  slug: string
  sku: string
  name: string
  subtitle: string
  brandId: number
  brandName: string
  brandSlug: string
  categoryId: number | null
  categoryName: string
  categorySlug: string
  parentCategoryId?: number | null
  parentCategoryName?: string | null
  parentCategorySlug?: string | null
  price: number
  compareAtPrice: number | null
  packCount: number | null
  volumeLabel: string
  sizeVariants?: ProductSizeVariant[]
  cutLevel: number | null
  glossLevel: number | null
  description: string
  howToUse: string
  primaryImageUrl: string
  galleryUrls: string[]
  stockQty: number
  isNewArrival: boolean
  isBestSeller: boolean
  bestSellerRank: number | null
  isFeatured: boolean
  isActive: boolean
  shippingType: ShippingType
  weight: number | null
  weightUnit: WeightUnit
  shippingReviewRequired?: boolean
  createdAt?: string
}

export interface User {
  id: number
  name: string
  email: string
  phone: string | null
  role: 'customer' | 'admin'
  emailVerified: boolean
  createdAt: string
}

export interface CustomerAddress {
  id: number
  userId: number
  label: string
  fullName: string
  phone: string
  line1: string
  line2: string | null
  city: string
  state: string
  postalCode: string
  country: string
  isDefault: boolean
}

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded'
export type OrderStatus =
  | 'pending_payment'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'

export interface OrderItem {
  id: number
  orderId: number
  productId: number | null
  productName: string
  brandName: string
  sku: string
  packCount: number | null
  imageUrl: string
  unitPrice: number
  quantity: number
  lineTotal: number
  shippingType?: ShippingType
  unitWeightGrams?: number | null
}

export interface Order {
  id: number
  orderNumber: string
  trackingToken: string
  userId: number | null
  checkoutType: 'account' | 'guest'
  customerName: string
  customerEmail: string
  customerPhone: string
  shippingLine1: string
  shippingLine2: string | null
  shippingCity: string
  shippingState: string
  shippingPostalCode: string
  shippingCountry: string
  orderNotes: string | null
  currencyCode: CurrencyCode
  subtotal: number
  shippingFee: number
  weightShippingFee: number
  nonWeightShippingFee: number
  totalShippingWeightGrams: number
  nonWeightShippingFree: boolean
  discountAmount: number
  totalAmount: number
  paymentProvider: 'razorpay' | 'razorpay_demo'
  paymentStatus: PaymentStatus
  razorpayOrderId: string | null
  razorpayPaymentId: string | null
  orderStatus: OrderStatus
  trackingNumber: string | null
  trackingCarrier: string | null
  createdAt: string
  updatedAt: string
  items: OrderItem[]
}

export interface EmailLog {
  id: number
  orderId: number | null
  recipientEmail: string
  templateType: string
  subject: string
  provider: string
  providerMessageId: string | null
  status: 'sent' | 'skipped_unconfigured' | 'failed'
  errorMessage: string | null
  createdAt: string
}

export interface MediaAsset {
  id: number
  publicId: string
  url: string
  folder: string
  width: number | null
  height: number | null
  format: string | null
  bytes: number | null
  createdAt: string
}

export interface CartItem {
  productId: number
  quantity: number
}

export type ContactStatus = 'new' | 'read' | 'resolved'

export interface ContactSubmission {
  id: number
  name: string
  email: string
  phone: string
  subject: string
  message: string
  status: ContactStatus
  createdAt: string
}

