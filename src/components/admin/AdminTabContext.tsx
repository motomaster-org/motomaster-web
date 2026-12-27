'use client'

import { createContext, useContext, type Dispatch, type FormEvent, type SetStateAction } from 'react'
import type {
  Brand,
  Category,
  ContactStatus,
  ContactSubmission,
  EmailLog,
  MediaAsset,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  StoreSettings,
  User,
} from '@/types/store'
import type { AdminTab, IntegrationStatus, ProductFormState } from './types'

export interface AdminOrderDraft {
  status: OrderStatus
  paymentStatus: PaymentStatus
  carrier: string
  tracking: string
  cancelReason?: string
  notify: boolean
}

export interface AdminStats {
  revenue: number
  pendingRevenue: number
  aov: number
  totalOrders: number
  paidCount: number
  pendingPaymentCount: number
  failedOrRefundedCount: number
  openOrders: number
  activeProducts: number
  customerCount: number
  lowStockList: Product[]
}

export interface SalesAnalyticsData {
  days: Array<{ key: string; label: string; revenue: number; orders: number }>
  maxDayRevenue: number
  periodRevenue: number
  periodOrders: number
  filteredTotalCount: number
  topProducts: Array<{ name: string; brand: string; units: number; revenue: number }>
  statusCounts: Array<{ status: OrderStatus; label: string; count: number }>
}

export interface BrevoStatusState {
  configured: boolean
  connected: boolean
  accountEmail: string | null
  senderEmail: string
  senderName: string
  senderVerified: boolean
  creditsRemaining: number | null
  error: string | null
}

export interface AdminTabContextValue {
  currentUser: User
  integrations: IntegrationStatus
  settings: StoreSettings
  setSettings: Dispatch<SetStateAction<StoreSettings>>
  products: Product[]
  brands: Brand[]
  categories: Category[]
  orders: Order[]
  contacts: ContactSubmission[]
  usersList: Array<User & { orderCount: number; totalSpent: number }>
  emailLogs: EmailLog[]
  mediaAssets: MediaAsset[]
  setTab: Dispatch<SetStateAction<AdminTab>>
  money: (amount: number) => string
  notify: (msg: string) => void
  fail: (msg: string) => void
  testWeightKg: string
  setTestWeightKg: Dispatch<SetStateAction<string>>
  heroPreviewSlide: number
  setHeroPreviewSlide: Dispatch<SetStateAction<number>>
  offerCategoryFilter: string
  setOfferCategoryFilter: Dispatch<SetStateAction<string>>
  analyticsRange: 'today' | '7d' | '30d' | 'all' | 'custom'
  setAnalyticsRange: Dispatch<SetStateAction<'today' | '7d' | '30d' | 'all' | 'custom'>>
  analyticsFrom: string
  setAnalyticsFrom: Dispatch<SetStateAction<string>>
  analyticsTo: string
  setAnalyticsTo: Dispatch<SetStateAction<string>>
  productQuery: string
  setProductQuery: Dispatch<SetStateAction<string>>
  productFilter: 'all' | 'low_stock' | 'inactive'
  setProductFilter: Dispatch<SetStateAction<'all' | 'low_stock' | 'inactive'>>
  productPage: number
  setProductPage: Dispatch<SetStateAction<number>>
  editingProduct: ProductFormState | null
  setEditingProduct: Dispatch<SetStateAction<ProductFormState | null>>
  setSkuManual: Dispatch<SetStateAction<boolean>>
  uploadingImage: boolean
  orderQuery: string
  setOrderQuery: Dispatch<SetStateAction<string>>
  orderStatusFilter: 'all' | OrderStatus
  setOrderStatusFilter: Dispatch<SetStateAction<'all' | OrderStatus>>
  orderPage: number
  setOrderPage: Dispatch<SetStateAction<number>>
  orderDrafts: Record<number, AdminOrderDraft>
  setOrderDrafts: Dispatch<SetStateAction<Record<number, AdminOrderDraft>>>
  updatingOrderId: number | null
  paymentFilter: 'all' | PaymentStatus
  setPaymentFilter: Dispatch<SetStateAction<'all' | PaymentStatus>>
  paymentQuery: string
  setPaymentQuery: Dispatch<SetStateAction<string>>
  syncingPaymentId: number | null
  newBrandName: string
  setNewBrandName: Dispatch<SetStateAction<string>>
  newBrandLogoUrl: string
  setNewBrandLogoUrl: Dispatch<SetStateAction<string>>
  editingBrandId: number | null
  setEditingBrandId: Dispatch<SetStateAction<number | null>>
  addingBrand: boolean
  deletingBrandId: number | null
  deletingProductId: number | null
  newCategoryName: string
  setNewCategoryName: Dispatch<SetStateAction<string>>
  newCategoryType: 'main' | 'sub'
  setNewCategoryType: Dispatch<SetStateAction<'main' | 'sub'>>
  newCategoryParentId: number | ''
  setNewCategoryParentId: Dispatch<SetStateAction<number | ''>>
  newCategoryDesc: string
  setNewCategoryDesc: Dispatch<SetStateAction<string>>
  newCategoryImageUrl: string
  setNewCategoryImageUrl: Dispatch<SetStateAction<string>>
  editingCategoryId: number | null
  setEditingCategoryId: Dispatch<SetStateAction<number | null>>
  addingCategory: boolean
  deletingCategoryId: number | null
  savingSettings: boolean
  savingHeroBanners: boolean
  savingOfferBanner: boolean
  roleFilter: 'all' | 'customer' | 'admin'
  setRoleFilter: Dispatch<SetStateAction<'all' | 'customer' | 'admin'>>
  updatingRoleId: number | null
  testEmailTo: string
  setTestEmailTo: Dispatch<SetStateAction<string>>
  testingBrevo: boolean
  brevoStatus: BrevoStatusState | null
  stats: AdminStats
  salesAnalytics: SalesAnalyticsData
  filteredProducts: Product[]
  totalProductPages: number
  paginatedProducts: Product[]
  filteredOrders: Order[]
  totalOrderPages: number
  paginatedOrders: Order[]
  registeredCustomers: Array<User & { orderCount: number; totalSpent: number }>
  filteredPayments: Order[]
  PRODUCTS_PER_PAGE: number
  ORDERS_PER_PAGE: number
  handleCloudinaryUpload: (
    file: File,
    folder: string,
    onSuccess: (url: string) => void
  ) => Promise<void>
  handleDeleteProduct: (product: Product) => void
  handleDeleteMediaAsset: (asset: MediaAsset) => void
  handleUpdateOrder: (order: Order) => Promise<void>
  persistBannerPatch: (
    patch: Partial<StoreSettings>,
    successMsg: string,
    scope?: 'hero' | 'offer' | 'general'
  ) => Promise<void>
  handleSaveSettings: (e: FormEvent) => Promise<void>
  handleAddBrand: (e: FormEvent) => Promise<void>
  startEditBrand: (brand: Brand) => void
  cancelEditBrand: () => void
  handleUpdateBrandLogo: (brand: Brand, logoUrl: string | null) => Promise<void>
  handleToggleBrand: (brand: Brand) => Promise<void>
  handleDeleteBrand: (brand: Brand) => void
  startEditCategory: (cat: Category) => void
  cancelEditCategory: () => void
  handleAddCategory: (e: FormEvent) => Promise<void>
  handleUpdateCategoryImage: (cat: Category, imageUrl: string | null) => Promise<void>
  handleToggleCategory: (cat: Category) => Promise<void>
  handleDeleteCategory: (cat: Category) => void
  handlePaymentAction: (
    order: Order,
    action: 'verify_razorpay' | 'mark_paid' | 'mark_failed'
  ) => void
  handleUpdateUserRole: (userId: number, role: 'customer' | 'admin') => Promise<void>
  handleUpdateContactStatus: (id: number, status: ContactStatus) => Promise<void>
  handleDeleteContact: (id: number) => void
  handleVerifyBrevo: () => Promise<void>
  handleSendBrevoTest: (e: FormEvent) => Promise<void>
}

const AdminTabContext = createContext<AdminTabContextValue | null>(null)

export function AdminTabProvider({
  value,
  children,
}: {
  value: AdminTabContextValue
  children: React.ReactNode
}) {
  return <AdminTabContext.Provider value={value}>{children}</AdminTabContext.Provider>
}

export function useAdminTab(): AdminTabContextValue {
  const ctx = useContext(AdminTabContext)
  if (!ctx) {
    throw new Error('useAdminTab must be used within AdminTabProvider')
  }
  return ctx
}
