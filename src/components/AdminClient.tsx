'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import type {
  Brand,
  Category,
  EmailLog,
  HeroBannerSlide,
  MediaAsset,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductSizeVariant,
  ShippingType,
  StoreSettings,
  User,
  WeightPricingMode,
  WeightUnit,
} from '@/types/store'
import { formatMoney } from '@/lib/format'
import { calculateWeightChargeForGrams } from '@/lib/shipping'
import { ConfirmModal } from './ConfirmModal'
import { Icon, type IconName } from './Icons'
import { Logo, Photo } from './ProductVisuals'
import { DARK_BTN } from './SiteHeaderFooter'
import { useStore } from './StoreContext'

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'brands'
  | 'banners'
  | 'orders'
  | 'payments'
  | 'customers'
  | 'shipping'
  | 'settings'

interface IntegrationStatus {
  mysql: boolean
  cloudinary: boolean
  razorpay: boolean
  brevo: boolean
}

interface ProductFormState {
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

function generateAutoSku(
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

function emptyProductForm(brands: Brand[], categories: Category[]): ProductFormState {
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

const MAX_PRODUCT_IMAGES = 4

function getProductImageList(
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

function toProductForm(p: Product): ProductFormState {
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

const ORDER_STATUS_STYLE: Record<OrderStatus, string> = {
  pending_payment: 'bg-amber-100 text-amber-900',
  confirmed: 'bg-blue-100 text-blue-900',
  processing: 'bg-indigo-100 text-indigo-900',
  shipped: 'bg-purple-100 text-purple-900',
  delivered: 'bg-emerald-100 text-emerald-900',
  cancelled: 'bg-red-100 text-red-900',
}

function ImageDropzone({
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

export function AdminClient({
  currentUser,
  initialSettings,
  initialProducts,
  initialBrands,
  initialCategories,
  initialOrders,
  initialUsers,
  initialEmailLogs,
  initialMediaAssets,
  integrations,
}: {
  currentUser: User
  initialSettings: StoreSettings
  initialProducts: Product[]
  initialBrands: Brand[]
  initialCategories: Category[]
  initialOrders: Order[]
  initialUsers: Array<User & { orderCount: number; totalSpent: number }>
  initialEmailLogs: EmailLog[]
  initialMediaAssets: MediaAsset[]
  integrations: IntegrationStatus
}) {
  const router = useRouter()
  const { setSettings: setStoreSettings, setUser } = useStore()
  const [tab, setTab] = useState<AdminTab>('overview')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [testWeightKg, setTestWeightKg] = useState('2.5')
  const [heroPreviewSlide, setHeroPreviewSlide] = useState(0)
  const [offerCategoryFilter, setOfferCategoryFilter] = useState('')
  const [analyticsRange, setAnalyticsRange] = useState<'today' | '7d' | '30d' | 'all' | 'custom'>('7d')
  const [analyticsFrom, setAnalyticsFrom] = useState('')
  const [analyticsTo, setAnalyticsTo] = useState('')
  const [confirmBusy, setConfirmBusy] = useState(false)
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string
    message: string
    confirmLabel: string
    tone: 'danger' | 'primary'
    onConfirm: () => Promise<void>
  } | null>(null)
  const [settings, setSettings] = useState<StoreSettings>(initialSettings)
  const [products, setProducts] = useState<Product[]>(initialProducts)
  const [brands, setBrands] = useState<Brand[]>(initialBrands)
  const [categories, setCategories] = useState<Category[]>(initialCategories)
  const [orders, setOrders] = useState<Order[]>(initialOrders)
  const [usersList, setUsersList] = useState(initialUsers)
  const [emailLogs, setEmailLogs] = useState<EmailLog[]>(initialEmailLogs)
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>(initialMediaAssets)
  const [refreshing, setRefreshing] = useState(false)

  const [bannerMsg, setBannerMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  // Product filters & editor
  const PRODUCTS_PER_PAGE = 10
  const ORDERS_PER_PAGE = 10
  const [productQuery, setProductQuery] = useState('')
  const [productFilter, setProductFilter] = useState<'all' | 'low_stock' | 'inactive'>('all')
  const [productPage, setProductPage] = useState(1)
  const [editingProduct, setEditingProduct] = useState<ProductFormState | null>(null)
  const [skuManual, setSkuManual] = useState(false)
  const [savingProduct, setSavingProduct] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)

  // Order filters & fulfillment drafts
  const [orderQuery, setOrderQuery] = useState('')
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all')
  const [orderPage, setOrderPage] = useState(1)
  const [orderDrafts, setOrderDrafts] = useState<
    Record<
      number,
      {
        status: OrderStatus
        paymentStatus: PaymentStatus
        carrier: string
        tracking: string
        notify: boolean
      }
    >
  >({})
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null)

  // Razorpay payment filters & reconciliation
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentStatus>('all')
  const [paymentQuery, setPaymentQuery] = useState('')
  const [syncingPaymentId, setSyncingPaymentId] = useState<number | null>(null)

  // Quick add / edit brand & category
  const [newBrandName, setNewBrandName] = useState('')
  const [newBrandLogoUrl, setNewBrandLogoUrl] = useState('')
  const [addingBrand, setAddingBrand] = useState(false)
  const [deletingBrandId, setDeletingBrandId] = useState<number | null>(null)
  const [deletingProductId, setDeletingProductId] = useState<number | null>(null)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newCategoryType, setNewCategoryType] = useState<'main' | 'sub'>('main')
  const [newCategoryParentId, setNewCategoryParentId] = useState<number | ''>('')
  const [newCategoryDesc, setNewCategoryDesc] = useState('')
  const [newCategoryImageUrl, setNewCategoryImageUrl] = useState('')
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null)
  const [addingCategory, setAddingCategory] = useState(false)
  const [deletingCategoryId, setDeletingCategoryId] = useState<number | null>(null)
  const [categoryDeleteModal, setCategoryDeleteModal] = useState<{
    category: Category
    linkedCount: number
    reassignToId: number | null
  } | null>(null)
  const [newGalleryUrl, setNewGalleryUrl] = useState('')
  const [savingSettings, setSavingSettings] = useState(false)
  const [savingHeroBanners, setSavingHeroBanners] = useState(false)
  const [savingOfferBanner, setSavingOfferBanner] = useState(false)

  // Brevo test & live verification
  const [roleFilter, setRoleFilter] = useState<'all' | 'customer' | 'admin'>('all')
  const [updatingRoleId, setUpdatingRoleId] = useState<number | null>(null)
  const [testEmailTo, setTestEmailTo] = useState(currentUser.email || settings.supportEmail || '')
  const [testingBrevo, setTestingBrevo] = useState(false)
  const [brevoStatus, setBrevoStatus] = useState<{
    configured: boolean
    connected: boolean
    accountEmail: string | null
    senderEmail: string
    senderName: string
    senderVerified: boolean
    creditsRemaining: number | null
    error: string | null
  } | null>(null)

  const money = (amount: number) =>
    formatMoney(amount, settings.currencyCode, settings.currencySymbol)

  const stats = useMemo(() => {
    const paidOrders = orders.filter((o) => o.paymentStatus === 'paid')
    const pendingPayOrders = orders.filter((o) => o.paymentStatus === 'pending')
    const failedOrRefundedOrders = orders.filter((o) =>
      ['failed', 'refunded'].includes(o.paymentStatus)
    )
    const revenue = paidOrders.reduce((s, o) => s + o.totalAmount, 0)
    const pendingRevenue = pendingPayOrders.reduce((s, o) => s + o.totalAmount, 0)
    const aov = paidOrders.length > 0 ? revenue / paidOrders.length : 0
    const lowStock = products.filter((p) => p.stockQty <= 10)
    const openOrders = orders.filter((o) =>
      ['confirmed', 'processing'].includes(o.orderStatus)
    ).length
    return {
      revenue,
      pendingRevenue,
      aov,
      totalOrders: orders.length,
      paidCount: paidOrders.length,
      pendingPaymentCount: pendingPayOrders.length,
      failedOrRefundedCount: failedOrRefundedOrders.length,
      openOrders,
      activeProducts: products.filter((p) => p.isActive).length,
      customerCount: usersList.filter((u) => u.role === 'customer').length,
      lowStockList: lowStock,
    }
  }, [orders, products, usersList])

  const salesAnalytics = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const todayEnd = new Date(today)
    todayEnd.setHours(23, 59, 59, 999)

    let startMs: number | null = null
    let endMs: number | null = todayEnd.getTime()

    if (analyticsRange === 'today') {
      startMs = today.getTime()
    } else if (analyticsRange === '7d') {
      const s = new Date(today)
      s.setDate(today.getDate() - 6)
      startMs = s.getTime()
    } else if (analyticsRange === '30d') {
      const s = new Date(today)
      s.setDate(today.getDate() - 29)
      startMs = s.getTime()
    } else if (analyticsRange === 'custom') {
      if (analyticsFrom) {
        const s = new Date(`${analyticsFrom}T00:00:00`)
        if (!Number.isNaN(s.getTime())) startMs = s.getTime()
      }
      if (analyticsTo) {
        const e = new Date(`${analyticsTo}T23:59:59.999`)
        if (!Number.isNaN(e.getTime())) endMs = e.getTime()
      } else {
        endMs = null
      }
    } else {
      startMs = null
      endMs = null
    }

    const filtered = orders.filter((o) => {
      const t = new Date(o.createdAt).getTime()
      if (startMs !== null && t < startMs) return false
      if (endMs !== null && t > endMs) return false
      return true
    })

    // Build chart buckets (daily for <= 14 days, otherwise last 7-10 daily/grouped buckets in range)
    const days: Array<{ key: string; label: string; revenue: number; orders: number }> = []
    const rangeStartDate = startMs !== null
      ? new Date(startMs)
      : filtered.length > 0
        ? new Date(Math.min(...filtered.map((o) => new Date(o.createdAt).getTime())))
        : new Date(today.getTime() - 6 * 86400000)
    rangeStartDate.setHours(0, 0, 0, 0)
    const rangeEndDate = endMs !== null ? new Date(endMs) : new Date(todayEnd)
    rangeEndDate.setHours(0, 0, 0, 0)

    const diffDays = Math.max(
      1,
      Math.round((rangeEndDate.getTime() - rangeStartDate.getTime()) / 86400000) + 1
    )

    if (diffDays <= 14) {
      for (let i = 0; i < diffDays; i += 1) {
        const d = new Date(rangeStartDate)
        d.setDate(rangeStartDate.getDate() + i)
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
          d.getDate()
        ).padStart(2, '0')}`
        const label =
          diffDays <= 7
            ? d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })
            : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        days.push({ key, label, revenue: 0, orders: 0 })
      }
    } else {
      // Group into up to 10 equal-ish day buckets
      const bucketCount = 10
      const step = Math.ceil(diffDays / bucketCount)
      for (let i = 0; i < diffDays; i += step) {
        const d = new Date(rangeStartDate)
        d.setDate(rangeStartDate.getDate() + i)
        const key = `bucket-${i}`
        const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        days.push({ key, label, revenue: 0, orders: 0 })
      }
    }

    const dayMap = new Map(days.map((d) => [d.key, d]))
    const stepDays = diffDays <= 14 ? 1 : Math.ceil(diffDays / 10)

    const productSalesMap = new Map<
      string,
      { name: string; brand: string; units: number; revenue: number }
    >()

    let periodRevenue = 0
    let periodOrders = 0

    for (const o of filtered) {
      const created = new Date(o.createdAt)
      if (o.orderStatus !== 'cancelled') {
        periodOrders += 1
        if (o.paymentStatus === 'paid') {
          periodRevenue += o.totalAmount
        }
      }

      let bucket: { key: string; label: string; revenue: number; orders: number } | undefined
      if (diffDays <= 14) {
        const key = `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, '0')}-${String(
          created.getDate()
        ).padStart(2, '0')}`
        bucket = dayMap.get(key)
      } else {
        const cDay = new Date(created)
        cDay.setHours(0, 0, 0, 0)
        const offset = Math.max(
          0,
          Math.floor((cDay.getTime() - rangeStartDate.getTime()) / 86400000)
        )
        const bucketIdx = Math.floor(offset / stepDays) * stepDays
        bucket = dayMap.get(`bucket-${bucketIdx}`)
      }

      if (bucket && o.orderStatus !== 'cancelled') {
        bucket.orders += 1
        if (o.paymentStatus === 'paid') {
          bucket.revenue += o.totalAmount
        }
      }

      if (o.orderStatus !== 'cancelled' && o.paymentStatus === 'paid') {
        for (const item of o.items) {
          const itemKey = `${item.productId}-${item.productName}`
          const existing = productSalesMap.get(itemKey) || {
            name: item.productName,
            brand: item.brandName,
            units: 0,
            revenue: 0,
          }
          existing.units += item.quantity
          existing.revenue += item.lineTotal
          productSalesMap.set(itemKey, existing)
        }
      }
    }

    const maxDayRevenue = Math.max(1, ...days.map((d) => d.revenue))
    const topProducts = Array.from(productSalesMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)

    const statusCounts: Array<{ status: OrderStatus; label: string; count: number }> = [
      { status: 'confirmed', label: 'Confirmed', count: 0 },
      { status: 'processing', label: 'Processing', count: 0 },
      { status: 'shipped', label: 'Shipped', count: 0 },
      { status: 'delivered', label: 'Delivered', count: 0 },
      { status: 'pending_payment', label: 'Pending Pay', count: 0 },
      { status: 'cancelled', label: 'Cancelled', count: 0 },
    ]
    const statusMap = new Map(statusCounts.map((s) => [s.status, s]))
    for (const o of filtered) {
      const entry = statusMap.get(o.orderStatus)
      if (entry) entry.count += 1
    }

    return {
      days,
      maxDayRevenue,
      periodRevenue,
      periodOrders,
      filteredTotalCount: filtered.length,
      topProducts,
      statusCounts,
    }
  }, [orders, analyticsRange, analyticsFrom, analyticsTo])

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase()
    return products.filter((p) => {
      if (productFilter === 'low_stock' && p.stockQty > 10) return false
      if (productFilter === 'inactive' && p.isActive) return false
      if (!q) return true
      return `${p.name} ${p.sku} ${p.brandName} ${p.categoryName}`.toLowerCase().includes(q)
    })
  }, [products, productQuery, productFilter])

  const totalProductPages = Math.max(1, Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE))
  const paginatedProducts = useMemo(() => {
    const safePage = Math.min(productPage, totalProductPages)
    const start = (safePage - 1) * PRODUCTS_PER_PAGE
    return filteredProducts.slice(start, start + PRODUCTS_PER_PAGE)
  }, [filteredProducts, productPage, totalProductPages])

  useEffect(() => {
    setProductPage(1)
  }, [productQuery, productFilter])

  const filteredOrders = useMemo(() => {
    const q = orderQuery.trim().toLowerCase()
    return [...orders]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .filter((o) => {
        if (orderStatusFilter !== 'all' && o.orderStatus !== orderStatusFilter) return false
        if (!q) return true
        return `${o.orderNumber} ${o.customerName} ${o.customerEmail} ${o.customerPhone}`
          .toLowerCase()
          .includes(q)
      })
  }, [orders, orderQuery, orderStatusFilter])

  const totalOrderPages = Math.max(1, Math.ceil(filteredOrders.length / ORDERS_PER_PAGE))
  const paginatedOrders = useMemo(() => {
    const safePage = Math.min(orderPage, totalOrderPages)
    const start = (safePage - 1) * ORDERS_PER_PAGE
    return filteredOrders.slice(start, start + ORDERS_PER_PAGE)
  }, [filteredOrders, orderPage, totalOrderPages])

  useEffect(() => {
    setOrderPage(1)
  }, [orderQuery, orderStatusFilter])

  const registeredCustomers = useMemo(
    () => usersList.filter((u) => u.role === 'customer'),
    [usersList]
  )

  useEffect(() => {
    if (!bannerMsg) return
    const timer = window.setTimeout(() => setBannerMsg(''), 5000)
    return () => window.clearTimeout(timer)
  }, [bannerMsg])

  useEffect(() => {
    if (!errorMsg) return
    const timer = window.setTimeout(() => setErrorMsg(''), 5000)
    return () => window.clearTimeout(timer)
  }, [errorMsg])

  const filteredPayments = useMemo(() => {
    const q = paymentQuery.trim().toLowerCase()
    return orders.filter((o) => {
      if (paymentFilter !== 'all' && o.paymentStatus !== paymentFilter) return false
      if (!q) return true
      return `${o.orderNumber} ${o.customerName} ${o.customerEmail} ${o.razorpayOrderId || ''} ${o.razorpayPaymentId || ''}`
        .toLowerCase()
        .includes(q)
    })
  }, [orders, paymentQuery, paymentFilter])

  function notify(msg: string) {
    setErrorMsg('')
    setBannerMsg(msg)
  }

  function fail(msg: string) {
    setBannerMsg('')
    setErrorMsg(msg)
  }

  async function handleRefreshAll() {
    setRefreshing(true)
    try {
      const [prodRes, ordRes, custRes, brandRes, catRes, setRes, mediaRes] = await Promise.all([
        fetch('/api/admin/products'),
        fetch('/api/admin/orders'),
        fetch('/api/admin/customers'),
        fetch('/api/admin/brands'),
        fetch('/api/admin/categories'),
        fetch('/api/admin/settings'),
        fetch('/api/admin/upload'),
      ])
      if (prodRes.ok) setProducts(((await prodRes.json()) as { products: Product[] }).products)
      if (ordRes.ok) setOrders(((await ordRes.json()) as { orders: Order[] }).orders)
      if (custRes.ok) {
        const d = (await custRes.json()) as {
          users: Array<User & { orderCount: number; totalSpent: number }>
          emailLogs: EmailLog[]
        }
        setUsersList(d.users)
        setEmailLogs(d.emailLogs)
      }
      if (brandRes.ok) setBrands(((await brandRes.json()) as { brands: Brand[] }).brands)
      if (catRes.ok) setCategories(((await catRes.json()) as { categories: Category[] }).categories)
      if (setRes.ok) setSettings(((await setRes.json()) as { settings: StoreSettings }).settings)
      if (mediaRes.ok) setMediaAssets(((await mediaRes.json()) as { assets: MediaAsset[] }).assets)
      notify('Synced latest live data from MySQL/TiDB.')
    } finally {
      setRefreshing(false)
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    setUser(null)
    router.replace('/')
    router.refresh()
  }

  function requestLogoutConfirm() {
    setConfirmDialog({
      title: 'Sign Out of Admin Console?',
      message: 'Are you sure you want to sign out of the Moto Master Admin Console?',
      confirmLabel: 'Sign Out',
      tone: 'danger',
      onConfirm: handleLogout,
    })
  }

  async function compressProductImageToWebp(file: File, maxDim = 1200): Promise<File> {
    if (
      typeof window === 'undefined' ||
      file.type.includes('svg') ||
      file.type.includes('gif') ||
      (file.type === 'image/webp' && file.size <= 350 * 1024)
    ) {
      return file
    }

    return new Promise((resolve) => {
      const objectUrl = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        try {
          const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1))
          const targetW = Math.max(1, Math.round((img.naturalWidth || maxDim) * scale))
          const targetH = Math.max(1, Math.round((img.naturalHeight || maxDim) * scale))

          const canvas = document.createElement('canvas')
          canvas.width = targetW
          canvas.height = targetH
          const ctx = canvas.getContext('2d')
          if (!ctx) {
            URL.revokeObjectURL(objectUrl)
            resolve(file)
            return
          }
          ctx.clearRect(0, 0, targetW, targetH)
          ctx.drawImage(img, 0, 0, targetW, targetH)
          canvas.toBlob(
            (blob) => {
              URL.revokeObjectURL(objectUrl)
              if (!blob || (file.type === 'image/webp' && blob.size >= file.size)) {
                resolve(file)
                return
              }
              const baseName = file.name.replace(/\.[^/.]+$/, '') || 'product'
              resolve(new File([blob], `${baseName}.webp`, { type: 'image/webp' }))
            },
            'image/webp',
            0.84
          )
        } catch {
          URL.revokeObjectURL(objectUrl)
          resolve(file)
        }
      }
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl)
        resolve(file)
      }
      img.src = objectUrl
    })
  }

  async function handleCloudinaryUpload(
    file: File,
    folder: string,
    onSuccess: (url: string) => void
  ) {
    const MAX_BANNER_BYTES = 5 * 1024 * 1024
    if (folder.includes('banners') && file.size > MAX_BANNER_BYTES) {
      fail('Banner image must be 5 MB or smaller.')
      return
    }
    setUploadingImage(true)
    setErrorMsg('')
    try {
      const uploadFile = folder.includes('products') || folder.includes('about')
        ? await compressProductImageToWebp(file, 1200)
        : folder.includes('categories')
          ? await compressProductImageToWebp(file, 800)
          : file
      const formData = new FormData()
      formData.append('file', uploadFile)
      formData.append('folder', folder)
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      })
      const data = (await res.json()) as {
        url?: string
        asset?: MediaAsset
        error?: string
      }
      if (!res.ok || !data.url) {
        throw new Error(data.error || 'Upload failed')
      }
      if (data.asset) {
        setMediaAssets((prev) => [data.asset!, ...prev])
      }
      onSuccess(data.url)
      notify(
        folder.includes('products')
          ? 'Product image compressed to WebP and uploaded.'
          : 'Image uploaded and saved to media library.'
      )
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Image upload failed.')
    } finally {
      setUploadingImage(false)
    }
  }

  function appendProductImageUrl(url: string) {
    setEditingProduct((prev) => {
      if (!prev) return null
      const current = getProductImageList(prev)
      if (current.length >= MAX_PRODUCT_IMAGES || current.includes(url)) {
        return prev
      }
      const nextList = [...current, url].slice(0, MAX_PRODUCT_IMAGES)
      return {
        ...prev,
        primaryImageUrl: nextList[0] || url,
        galleryUrls: nextList,
      }
    })
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault()
    if (!editingProduct) return
    setErrorMsg('')

    const parsedWeight = editingProduct.weight.trim() ? Number(editingProduct.weight) : null
    if (
      editingProduct.shippingType === 'weight_based' &&
      (parsedWeight === null || !Number.isFinite(parsedWeight) || parsedWeight <= 0)
    ) {
      setErrorMsg('Please enter a positive product weight for Weight-Based Shipping.')
      return
    }

    setSavingProduct(true)

    const payload = {
      name: editingProduct.name,
      sku: editingProduct.sku,
      subtitle: editingProduct.subtitle,
      brandId: Number(editingProduct.brandId),
      categoryId: editingProduct.categoryId ? Number(editingProduct.categoryId) : null,
      price: Number(editingProduct.price),
      compareAtPrice: editingProduct.compareAtPrice
        ? Number(editingProduct.compareAtPrice)
        : null,
      packCount: editingProduct.packCount ? Number(editingProduct.packCount) : null,
      volumeLabel: editingProduct.volumeLabel,
      sizeVariants: editingProduct.sizeVariants
        .filter((v) => v.sizeLabel.trim() && Number(v.price) > 0)
        .map((v): ProductSizeVariant => ({
          id: v.id,
          sizeLabel: v.sizeLabel.trim(),
          price: Number(v.price),
          compareAtPrice: v.compareAtPrice ? Number(v.compareAtPrice) : null,
          sku: v.sku.trim(),
          stockQty: v.stockQty !== '' ? Math.max(0, Number(v.stockQty)) : 25,
        })),
      cutLevel: editingProduct.cutLevel !== '' ? Number(editingProduct.cutLevel) : null,
      glossLevel: editingProduct.glossLevel !== '' ? Number(editingProduct.glossLevel) : null,
      description: editingProduct.description,
      howToUse: editingProduct.howToUse,
      primaryImageUrl: editingProduct.primaryImageUrl.trim(),
      galleryUrls: getProductImageList(editingProduct),
      stockQty: Number(editingProduct.stockQty),
      isNewArrival: editingProduct.isNewArrival,
      isBestSeller: editingProduct.isBestSeller,
      bestSellerRank: editingProduct.bestSellerRank
        ? Number(editingProduct.bestSellerRank)
        : null,
      isFeatured: editingProduct.isFeatured,
      isActive: editingProduct.isActive,
      shippingType: editingProduct.shippingType,
      weight: editingProduct.shippingType === 'weight_based' ? parsedWeight : null,
      weightUnit: editingProduct.weightUnit,
    }

    try {
      const isEdit = Boolean(editingProduct.id)
      const res = await fetch(
        isEdit ? `/api/admin/products/${editingProduct.id}` : '/api/admin/products',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      )
      const data = (await res.json()) as { product?: Product; error?: string }
      if (!res.ok || !data.product) {
        throw new Error(data.error || 'Failed to save product.')
      }
      if (isEdit) {
        setProducts((prev) => prev.map((p) => (p.id === data.product!.id ? data.product! : p)))
        const mediaRes = await fetch('/api/admin/upload')
        if (mediaRes.ok) setMediaAssets(((await mediaRes.json()) as { assets: MediaAsset[] }).assets)
        notify(`Updated "${data.product.name}".`)
      } else {
        setProducts((prev) => [...prev, data.product!])
        notify(`Created "${data.product.name}".`)
      }
      setEditingProduct(null)
      router.refresh()
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Unable to save product.')
    } finally {
      setSavingProduct(false)
    }
  }

  function handleDeleteProduct(product: Product) {
    setConfirmDialog({
      title: 'Remove Product?',
      message: `Delete "${product.name}" and clean up its unused images? This action cannot be undone.`,
      confirmLabel: 'Delete Product',
      tone: 'danger',
      onConfirm: async () => {
        setDeletingProductId(product.id)
        try {
          const res = await fetch(`/api/admin/products/${product.id}`, { method: 'DELETE' })
          const data = (await res.json().catch(() => ({}))) as { deleted?: boolean; error?: string }
          if (!res.ok || !data.deleted) {
            fail(data.error || `Failed to delete "${product.name}".`)
            return
          }
          setProducts((prev) => prev.filter((p) => p.id !== product.id))
          if (editingProduct?.id === product.id) {
            setEditingProduct(null)
          }
          const mediaRes = await fetch('/api/admin/upload')
          if (mediaRes.ok) setMediaAssets(((await mediaRes.json()) as { assets: MediaAsset[] }).assets)
          notify(`Deleted "${product.name}" and cleaned up unused images.`)
          router.refresh()
        } catch (err) {
          fail(err instanceof Error ? err.message : `Failed to delete "${product.name}".`)
        } finally {
          setDeletingProductId(null)
        }
      },
    })
  }

  function handleDeleteMediaAsset(asset: MediaAsset) {
    setConfirmDialog({
      title: 'Remove Media Asset?',
      message: `Delete "${asset.publicId}" from media storage and database?`,
      confirmLabel: 'Delete Image',
      tone: 'danger',
      onConfirm: async () => {
        const res = await fetch(`/api/admin/media/${asset.id}`, { method: 'DELETE' })
        const data = (await res.json()) as { deleted?: boolean; error?: string }
        if (res.ok && data.deleted) {
          setMediaAssets((prev) => prev.filter((m) => m.id !== asset.id))
          notify(`Deleted "${asset.publicId}" from media storage and database.`)
        } else {
          fail(data.error || 'Failed to delete media asset.')
        }
      },
    })
  }

  async function handleUpdateOrder(order: Order) {
    const draft = orderDrafts[order.id] || {
      status: order.orderStatus,
      paymentStatus: order.paymentStatus,
      carrier: order.trackingCarrier || '',
      tracking: order.trackingNumber || '',
      notify: true,
    }
    setUpdatingOrderId(order.id)
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderStatus: draft.status,
          paymentStatus: draft.paymentStatus,
          trackingCarrier: draft.carrier || null,
          trackingNumber: draft.tracking || null,
          notifyCustomer: draft.notify,
        }),
      })
      const data = (await res.json()) as {
        order?: Order
        emailResult?: { status: string; messageId?: string | null; error?: string | null } | null
        emailLogs?: EmailLog[]
        error?: string
      }
      if (!res.ok || !data.order) {
        fail(data.error || 'Failed to update order')
        return
      }
      setOrders((prev) => prev.map((o) => (o.id === order.id ? data.order! : o)))
      if (data.emailLogs) {
        setEmailLogs(data.emailLogs)
      }
      const statusLabel = data.order.orderStatus.replace('_', ' ')
      if (!draft.notify || !data.emailResult) {
        notify(`Updated ${order.orderNumber} to "${statusLabel}".`)
      } else if (data.emailResult.status === 'sent') {
        notify(
          `Updated ${order.orderNumber} to "${statusLabel}" · Email sent to ${data.order.customerEmail}.`
        )
      } else {
        fail(
          `Order ${order.orderNumber} updated to "${statusLabel}", but email could not be sent: ${data.emailResult.error || data.emailResult.status}`
        )
      }
    } finally {
      setUpdatingOrderId(null)
    }
  }

  async function persistBannerPatch(
    patch: Partial<StoreSettings>,
    successMsg: string,
    scope: 'hero' | 'offer' | 'general' = 'general'
  ) {
    const setBusy =
      scope === 'hero'
        ? setSavingHeroBanners
        : scope === 'offer'
          ? setSavingOfferBanner
          : setSavingSettings
    setBusy(true)
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      })
      const data = (await res.json().catch(() => ({}))) as {
        settings?: StoreSettings
        error?: string
      }
      if (!res.ok || !data.settings) {
        fail(data.error || 'Failed to save banner.')
        return
      }
      setSettings(data.settings)
      setStoreSettings(data.settings)
      const mediaRes = await fetch('/api/admin/upload')
      if (mediaRes.ok) setMediaAssets(((await mediaRes.json()) as { assets: MediaAsset[] }).assets)
      notify(successMsg)
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault()
    setSavingSettings(true)
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeName: settings.storeName,
          tagline: settings.tagline,
          currencyCode: settings.currencyCode,
          currencySymbol: settings.currencySymbol,
          freeShippingThreshold: settings.freeShippingThreshold,
          shippingFee: settings.shippingFee,
          nonWeightShippingEnabled: settings.nonWeightShippingEnabled,
          nonWeightFixedCharge: settings.nonWeightFixedCharge,
          nonWeightFreeShippingThreshold: settings.nonWeightFreeShippingThreshold,
          weightPricingMode: settings.weightPricingMode,
          weightBaseGrams: settings.weightBaseGrams,
          weightBaseCharge: settings.weightBaseCharge,
          weightAdditionalKgCharge: settings.weightAdditionalKgCharge,
          weightShippingSlabs: settings.weightShippingSlabs,
          headerBadgeText: settings.headerBadgeText,
          supportEmail: settings.supportEmail,
          dispatchHours: settings.dispatchHours,
          footerBadgeText: settings.footerBadgeText,
          aboutText: settings.aboutText,
          aboutImageUrl: settings.aboutImageUrl?.trim() || null,
          storeAddress: settings.storeAddress,
          socialLinks: settings.socialLinks,
        }),
      })
      const data = (await res.json()) as { settings?: StoreSettings; error?: string }
      if (!res.ok || !data.settings) {
        fail(data.error || 'Failed to save settings')
        return
      }
      setSettings(data.settings)
      setStoreSettings(data.settings)
      notify('Store settings updated in database.')
      router.refresh()
    } finally {
      setSavingSettings(false)
    }
  }

  async function handleAddBrand(e: React.FormEvent) {
    e.preventDefault()
    if (!newBrandName.trim() || addingBrand) return
    setAddingBrand(true)
    try {
      const res = await fetch('/api/admin/brands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newBrandName.trim(),
          logoUrl: newBrandLogoUrl.trim() || null,
        }),
      })
      const data = (await res.json().catch(() => ({}))) as { brand?: Brand; error?: string }
      if (!res.ok || !data.brand) {
        fail(data.error || 'Failed to create brand.')
        return
      }
      setBrands((prev) => [...prev, data.brand!])
      setNewBrandName('')
      setNewBrandLogoUrl('')
      notify(`Added brand "${data.brand.name}".`)
      router.refresh()
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Failed to create brand.')
    } finally {
      setAddingBrand(false)
    }
  }

  async function handleUpdateBrandLogo(brand: Brand, logoUrl: string | null) {
    const res = await fetch(`/api/admin/brands/${brand.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ logoUrl }),
    })
    const data = (await res.json()) as { brand?: Brand; error?: string }
    if (res.ok && data.brand) {
      setBrands((prev) => prev.map((b) => (b.id === brand.id ? data.brand! : b)))
      notify(`Updated logo for "${data.brand.name}".`)
    } else {
      fail(data.error || 'Failed to update brand logo')
    }
  }

  async function handleToggleBrand(brand: Brand) {
    const res = await fetch(`/api/admin/brands/${brand.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !brand.isActive }),
    })
    const data = (await res.json()) as { brand?: Brand; error?: string }
    if (res.ok && data.brand) {
      setBrands((prev) => prev.map((b) => (b.id === brand.id ? data.brand! : b)))
      notify(`${data.brand.name} is now ${data.brand.isActive ? 'active' : 'hidden'}.`)
    } else {
      fail(data.error || 'Failed to update brand')
    }
  }

  function handleDeleteBrand(brand: Brand) {
    const linkedProducts = products.filter((p) => p.brandId === brand.id)
    const prompt =
      linkedProducts.length > 0
        ? `Brand "${brand.name}" has ${linkedProducts.length} product(s). Delete "${brand.name}" AND its ${linkedProducts.length} product(s) (along with unused images)?`
        : `Delete brand "${brand.name}" and any unused logo?`

    setConfirmDialog({
      title: 'Remove Brand?',
      message: prompt,
      confirmLabel: 'Delete Brand',
      tone: 'danger',
      onConfirm: async () => {
        setDeletingBrandId(brand.id)
        try {
          const url =
            linkedProducts.length > 0
              ? `/api/admin/brands/${brand.id}?cascade=true`
              : `/api/admin/brands/${brand.id}`
          const res = await fetch(url, { method: 'DELETE' })
          const data = (await res.json().catch(() => ({}))) as {
            deleted?: boolean
            deletedProductIds?: number[]
            error?: string
          }
      if (!res.ok || !data.deleted) {
        fail(data.error || `Cannot delete brand "${brand.name}".`)
        return
      }
      const deletedSet = new Set(data.deletedProductIds || [])
      setBrands((prev) => prev.filter((b) => b.id !== brand.id))
      if (deletedSet.size > 0) {
        setProducts((prev) => prev.filter((p) => !deletedSet.has(p.id)))
      }
      const mediaRes = await fetch('/api/admin/upload')
      if (mediaRes.ok) setMediaAssets(((await mediaRes.json()) as { assets: MediaAsset[] }).assets)
      notify(
        deletedSet.size > 0
          ? `Deleted brand "${brand.name}" and ${deletedSet.size} linked product(s).`
          : `Deleted brand "${brand.name}".`
      )
      router.refresh()
    } catch (err) {
      fail(err instanceof Error ? err.message : `Cannot delete brand "${brand.name}".`)
        } finally {
          setDeletingBrandId(null)
        }
      },
    })
  }

  function startEditCategory(cat: Category) {
    setEditingCategoryId(cat.id)
    setNewCategoryType(cat.parentId ? 'sub' : 'main')
    setNewCategoryParentId(cat.parentId ?? '')
    setNewCategoryName(cat.name)
    setNewCategoryDesc(cat.description ?? '')
    setNewCategoryImageUrl(cat.imageUrl ?? '')
  }

  function cancelEditCategory() {
    setEditingCategoryId(null)
    setNewCategoryName('')
    setNewCategoryDesc('')
    setNewCategoryImageUrl('')
    setNewCategoryType('main')
    setNewCategoryParentId('')
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault()
    if (!newCategoryName.trim() || addingCategory) return
    if (newCategoryType === 'sub' && !newCategoryParentId) {
      fail('Please select a Main Category for this subcategory.')
      return
    }
    setAddingCategory(true)
    try {
      const isEdit = editingCategoryId !== null
      const res = await fetch(
        isEdit ? `/api/admin/categories/${editingCategoryId}` : '/api/admin/categories',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: newCategoryName.trim(),
            parentId: newCategoryType === 'sub' ? Number(newCategoryParentId) : null,
            description: newCategoryDesc.trim() || null,
            imageUrl: newCategoryType === 'main' ? newCategoryImageUrl.trim() || null : null,
          }),
        }
      )
      const data = (await res.json().catch(() => ({}))) as { category?: Category; error?: string }
      if (res.ok && data.category) {
        if (isEdit) {
          setCategories((prev) =>
            prev.map((c) => (c.id === data.category!.id ? data.category! : c))
          )
          notify(`Updated "${data.category.name}".`)
        } else {
          setCategories((prev) => [...prev, data.category!])
          notify(
            data.category.parentId
              ? `Added subcategory "${data.category.name}".`
              : `Added main category "${data.category.name}".`
          )
        }
        cancelEditCategory()
        router.refresh()
      } else {
        fail(data.error || (isEdit ? 'Failed to update category.' : 'Failed to add category.'))
      }
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Failed to save category.')
    } finally {
      setAddingCategory(false)
    }
  }

  async function handleUpdateCategoryImage(cat: Category, imageUrl: string | null) {
    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageUrl }),
    })
    const data = (await res.json().catch(() => ({}))) as { category?: Category; error?: string }
    if (res.ok && data.category) {
      setCategories((prev) => prev.map((c) => (c.id === cat.id ? data.category! : c)))
      const mediaRes = await fetch('/api/admin/upload')
      if (mediaRes.ok) setMediaAssets(((await mediaRes.json()) as { assets: MediaAsset[] }).assets)
      notify(`Updated image for "${data.category.name}".`)
      router.refresh()
    } else {
      fail(data.error || 'Failed to update category image.')
    }
  }

  async function handleToggleCategory(cat: Category) {
    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !cat.isActive }),
    })
    const data = (await res.json()) as { category?: Category; error?: string }
    if (res.ok && data.category) {
      setCategories((prev) => prev.map((c) => (c.id === cat.id ? data.category! : c)))
      notify(`${data.category.name} is now ${data.category.isActive ? 'active' : 'hidden'}.`)
    } else {
      fail(data.error || 'Failed to update category')
    }
  }

  async function executeDeleteCategory(
    cat: Category,
    mode: { cascade?: boolean; reassignTo?: number | null }
  ) {
    setDeletingCategoryId(cat.id)
    try {
      const qs = mode.reassignTo
        ? `?reassignTo=${mode.reassignTo}`
        : mode.cascade
          ? '?cascade=true'
          : ''
      const res = await fetch(`/api/admin/categories/${cat.id}${qs}`, { method: 'DELETE' })
      const data = (await res.json().catch(() => ({}))) as {
        deleted?: boolean
        deletedProductIds?: number[]
        reassignedTo?: number | null
        movedCount?: number
        error?: string
      }
      if (!res.ok || !data.deleted) {
        fail(data.error || `Cannot delete category "${cat.name}".`)
        return
      }
      const subIds = new Set(categories.filter((c) => c.parentId === cat.id).map((c) => c.id))
      setCategories((prev) => prev.filter((c) => c.id !== cat.id && c.parentId !== cat.id))
      if (data.reassignedTo) {
        const target = categories.find((c) => c.id === data.reassignedTo)
        if (target) {
          setProducts((prev) =>
            prev.map((p) =>
              p.categoryId === cat.id || (p.categoryId !== null && subIds.has(p.categoryId))
                ? {
                    ...p,
                    categoryId: target.id,
                    categoryName: target.name,
                    categorySlug: target.slug,
                  }
                : p
            )
          )
        }
      } else if (data.deletedProductIds && data.deletedProductIds.length > 0) {
        const deletedSet = new Set(data.deletedProductIds)
        setProducts((prev) => prev.filter((p) => !deletedSet.has(p.id)))
      } else {
        setProducts((prev) =>
          prev.map((p) =>
            p.categoryId === cat.id || (p.categoryId !== null && subIds.has(p.categoryId))
              ? { ...p, categoryId: null, categoryName: 'Uncategorized', categorySlug: '' }
              : p
          )
        )
      }
      const mediaRes = await fetch('/api/admin/upload')
      if (mediaRes.ok) setMediaAssets(((await mediaRes.json()) as { assets: MediaAsset[] }).assets)
      setCategoryDeleteModal(null)
      notify(
        data.reassignedTo && data.movedCount
          ? `Moved ${data.movedCount} product(s) and deleted category "${cat.name}".`
          : data.deletedProductIds && data.deletedProductIds.length > 0
            ? `Deleted category "${cat.name}" and ${data.deletedProductIds.length} product(s).`
            : `Deleted category "${cat.name}".`
      )
      router.refresh()
    } catch (err) {
      fail(err instanceof Error ? err.message : `Cannot delete category "${cat.name}".`)
    } finally {
      setDeletingCategoryId(null)
    }
  }

  function handleDeleteCategory(cat: Category) {
    const linkedProducts = products.filter((p) => p.categoryId === cat.id)
    if (linkedProducts.length === 0) {
      setConfirmDialog({
        title: 'Remove Category?',
        message: `Are you sure you want to delete category "${cat.name}"?`,
        confirmLabel: 'Delete Category',
        tone: 'danger',
        onConfirm: async () => {
          await executeDeleteCategory(cat, {})
        },
      })
      return
    }
    const otherCats = categories.filter((c) => c.id !== cat.id)
    setCategoryDeleteModal({
      category: cat,
      linkedCount: linkedProducts.length,
      reassignToId: otherCats[0]?.id ?? null,
    })
  }

  async function executePaymentAction(
    order: Order,
    action: 'verify_razorpay' | 'mark_paid' | 'mark_failed'
  ) {
    setSyncingPaymentId(order.id)
    try {
      const res = await fetch('/api/admin/payments/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: order.id, action }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        order?: Order
        message?: string
        error?: string
      }
      if (!res.ok) {
        fail(data.error || 'Failed to update payment status.')
        return
      }
      if (data.order) {
        setOrders((prev) => prev.map((o) => (o.id === order.id ? data.order! : o)))
      }
      notify(data.message || `Updated payment status for ${order.orderNumber}.`)
      router.refresh()
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Unable to check payment.')
    } finally {
      setSyncingPaymentId(null)
    }
  }

  function handlePaymentAction(
    order: Order,
    action: 'verify_razorpay' | 'mark_paid' | 'mark_failed'
  ) {
    if (action === 'mark_paid') {
      setConfirmDialog({
        title: 'Confirm Payment as Succeeded?',
        message: `Mark payment for ${order.orderNumber} (${order.customerName}) as Succeeded? This confirms the order and triggers confirmation email.`,
        confirmLabel: 'Mark Paid',
        tone: 'primary',
        onConfirm: async () => {
          await executePaymentAction(order, action)
        },
      })
      return
    }
    void executePaymentAction(order, action)
  }

  async function handleUpdateUserRole(userId: number, role: 'customer' | 'admin') {
    setUpdatingRoleId(userId)
    try {
      const res = await fetch('/api/admin/customers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        users?: Array<User & { orderCount: number; totalSpent: number }>
        error?: string
      }
      if (!res.ok) {
        fail(data.error || 'Failed to update user role.')
        return
      }
      if (data.users) {
        setUsersList(data.users)
      }
      notify(`Updated MySQL user role to "${role}".`)
      router.refresh()
    } finally {
      setUpdatingRoleId(null)
    }
  }

  async function handleVerifyBrevo() {
    setTestingBrevo(true)
    try {
      const res = await fetch('/api/admin/brevo/test')
      const data = await res.json()
      if (!res.ok) {
        fail(data.error || 'Failed to verify Brevo API key')
        return
      }
      setBrevoStatus(data)
      if (data.connected && data.senderVerified) {
        notify(
          `Brevo connected (${data.accountEmail}) · Sender "${data.senderEmail}" verified.`
        )
      } else {
        fail(data.error || 'Brevo connection needs attention.')
      }
    } finally {
      setTestingBrevo(false)
    }
  }

  async function handleSendBrevoTest(e: React.FormEvent) {
    e.preventDefault()
    if (!testEmailTo.trim()) return
    setTestingBrevo(true)
    try {
      const res = await fetch('/api/admin/brevo/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toEmail: testEmailTo.trim() }),
      })
      const data = (await res.json()) as {
        error?: string
        result?: { messageId?: string | null; status?: string }
        emailLogs?: EmailLog[]
      }
      if (data.emailLogs) {
        setEmailLogs(data.emailLogs)
      }
      if (!res.ok) {
        fail(data.error || 'Failed to send test email via Brevo.')
        return
      }
      notify(
        `Brevo test email sent to ${testEmailTo.trim()}${
          data.result?.messageId ? ` (${data.result.messageId})` : ''
        }.`
      )
    } finally {
      setTestingBrevo(false)
    }
  }

  const navItems: Array<{ key: AdminTab; label: string; icon: IconName; badge?: number }> = [
    { key: 'overview', label: 'Overview', icon: 'shield' },
    { key: 'products', label: 'Products', icon: 'box', badge: products.length },
    { key: 'categories', label: 'Categories', icon: 'filter', badge: categories.length },
    { key: 'brands', label: 'Shop by Brand', icon: 'heart', badge: brands.length },
    { key: 'banners', label: 'Hero & Offer Banners', icon: 'upload' },
    {
      key: 'orders',
      label: 'Orders',
      icon: 'bag',
      badge: stats.openOrders > 0 ? stats.openOrders : orders.length,
    },
    {
      key: 'payments',
      label: 'Payments',
      icon: 'shield',
      badge: stats.pendingPaymentCount > 0 ? stats.pendingPaymentCount : undefined,
    },
    { key: 'customers', label: 'Customers', icon: 'user', badge: stats.customerCount },
    { key: 'shipping', label: 'Shipping & Weight', icon: 'box' },
    { key: 'settings', label: 'Settings', icon: 'filter' },
  ]

  return (
    <div className="admin-font min-h-dvh bg-[#f4f6f9] text-ink lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      {/* Desktop Left Sidebar */}
      <aside className="hidden bg-navy text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-hidden lg:border-r lg:border-white/10">
        <div className="flex shrink-0 flex-col items-center border-b border-white/10 px-5 py-4 text-center">
          <Link href="/" aria-label="View storefront" className="inline-block">
            <Logo src={settings.logoUrl} />
          </Link>
          <p className="mt-2.5 text-[11px] font-bold tracking-[.18em] text-[#c6dfff] uppercase">
            Admin Console
          </p>
        </div>

        <nav
          aria-label="Admin navigation"
          className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {navItems.map((item) => {
            const active = tab === item.key
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`flex min-h-10 w-full items-center justify-between px-3.5 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-brand text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon name={item.icon} size={17} />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`inline-flex min-w-6 items-center justify-center rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      active
                        ? 'bg-white text-brand'
                        : 'bg-brand/25 text-[#93c5fd]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="shrink-0 space-y-3 border-t border-white/10 p-4">
          <div className="text-xs">
            <p className="font-bold text-white">{currentUser.name}</p>
            <p className="truncate text-slate-400">{currentUser.email}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/"
              className="inline-flex min-h-10 items-center justify-center border border-white/20 text-xs font-semibold text-white hover:bg-white/10"
            >
              Storefront
            </Link>
            <button
              type="button"
              onClick={requestLogoutConfirm}
              className="min-h-10 bg-white/10 text-xs font-semibold text-white hover:bg-white/20"
            >
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-col">
        {/* Mobile & Tablet Top Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white lg:hidden">
          <div className="flex items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                aria-label="Open admin menu"
                onClick={() => setMobileNavOpen(true)}
                className="inline-flex size-10 shrink-0 items-center justify-center border border-slate-200 bg-[#f8fafc] text-ink hover:border-brand"
              >
                <Icon name="menu" size={19} />
              </button>
              <Link href="/" aria-label="View storefront" className="shrink-0">
                <Logo src={settings.logoUrl} />
              </Link>
              <span className="hidden bg-navy px-2 py-0.5 text-[10px] font-bold tracking-widest text-white uppercase sm:inline-block">
                Admin
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  setSkuManual(false)
                  setEditingProduct(emptyProductForm(brands, categories))
                }}
                className="inline-flex min-h-9 items-center gap-1 bg-brand px-2.5 text-xs font-bold text-white hover:bg-navy sm:px-3"
              >
                <Icon name="plus" size={14} />
                <span className="hidden xs:inline sm:inline">Add</span>
              </button>
              <Link
                href="/"
                className="inline-flex min-h-9 items-center border border-slate-300 px-2.5 text-xs font-semibold"
              >
                Store
              </Link>
              <button
                type="button"
                onClick={requestLogoutConfirm}
                className="min-h-9 bg-ink px-2.5 text-xs font-semibold text-white sm:px-3"
              >
                Sign out
              </button>
            </div>
          </div>

          <nav className="flex gap-1 overflow-x-auto border-t border-slate-100 px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`flex min-h-10 shrink-0 items-center gap-1.5 border-b-2 px-2.5 text-xs font-bold ${
                  tab === item.key
                    ? 'border-brand text-brand'
                    : 'border-transparent text-neutral-600'
                }`}
              >
                <Icon name={item.icon} size={14} />
                {item.label}
              </button>
            ))}
          </nav>
        </header>

        {/* Mobile Admin Slide-Over Drawer (compact ~80vw width, not full screen) */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/50 animate-fade-in"
              onClick={() => setMobileNavOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 flex h-dvh w-[80vw] max-w-[300px] flex-col justify-between overflow-y-auto border-r border-white/15 bg-navy text-white shadow-2xl animate-drawer-left">
              <div>
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
                  <div className="bg-white px-2 py-1">
                    <Logo src={settings.logoUrl} />
                  </div>
                  <button
                    type="button"
                    aria-label="Close admin menu"
                    onClick={() => setMobileNavOpen(false)}
                    className="inline-flex size-10 items-center justify-center text-white hover:bg-white/10"
                  >
                    <Icon name="close" size={19} />
                  </button>
                </div>
                <nav aria-label="Mobile admin navigation" className="space-y-1 p-3">
                  {navItems.map((item) => {
                    const active = tab === item.key
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          setTab(item.key)
                          setMobileNavOpen(false)
                        }}
                        className={`flex min-h-11 w-full items-center justify-between px-3 text-sm font-semibold transition-colors ${
                          active
                            ? 'bg-brand text-white'
                            : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Icon name={item.icon} size={17} />
                          {item.label}
                        </span>
                        {item.badge !== undefined && (
                          <span
                            className={`inline-flex min-w-6 items-center justify-center rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              active
                                ? 'bg-white text-brand'
                                : 'bg-brand/25 text-[#93c5fd]'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </nav>
              </div>
              <div className="space-y-2 border-t border-white/10 p-4 text-xs">
                <p className="font-bold text-white">{currentUser.name}</p>
                <p className="truncate text-slate-400">{currentUser.email}</p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false)
                      void handleRefreshAll()
                    }}
                    className="min-h-9 border border-white/20 text-xs font-semibold text-white hover:bg-white/10"
                  >
                    Refresh DB
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false)
                      requestLogoutConfirm()
                    }}
                    className="min-h-9 bg-white/10 text-xs font-semibold text-white hover:bg-white/20"
                  >
                    Sign out
                  </button>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* Desktop Sub-header Bar */}
        <div className="sticky top-0 z-30 hidden border-b border-slate-200 bg-white/95 px-8 py-4 backdrop-blur-xs lg:flex lg:items-center lg:justify-between">
          <div>
            <p className="text-[11px] font-bold tracking-[.17em] text-brand uppercase">
              {settings.storeName}
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              {navItems.find((n) => n.key === tab)?.label}
            </h1>
          </div>
        </div>

        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6 lg:p-8">
          {bannerMsg && (
            <div className="mb-5 flex items-center justify-between gap-3 border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-950">
              <span className="flex items-center gap-2">
                <Icon name="check" size={16} />
                {bannerMsg}
              </span>
              <button
                type="button"
                onClick={() => setBannerMsg('')}
                className="text-xs font-bold underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="mb-5 flex items-center justify-between gap-3 border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg('')}
                className="text-xs font-bold underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* TAB 1: OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              {/* KPI Grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                <div className="border-t-2 border-t-brand border border-slate-200 bg-white p-4">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Paid Revenue
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-bold sm:text-3xl">
                    {money(stats.revenue)}
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    {stats.paidCount} verified payments
                  </p>
                </div>

                <div className="border-t-2 border-t-ink border border-slate-200 bg-white p-4">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Orders
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-bold sm:text-3xl">
                    {stats.totalOrders}
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    {stats.openOrders} awaiting dispatch
                  </p>
                </div>

                <div className="border-t-2 border-t-slate-400 border border-slate-200 bg-white p-4">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Avg. Order Value
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-bold sm:text-3xl">
                    {money(Math.round(stats.aov))}
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">Paid checkouts</p>
                </div>

                <div className="border-t-2 border-t-emerald-600 border border-slate-200 bg-white p-4">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Active Products
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-bold sm:text-3xl">
                    {stats.activeProducts}
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    {brands.length} brands · {categories.length} categories
                  </p>
                </div>

                <div className="col-span-2 border-t-2 border-t-amber-500 border border-slate-200 bg-white p-4 sm:col-span-1">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Low Stock (&le;10)
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-bold text-brand sm:text-3xl">
                    {stats.lowStockList.length}
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">Items to restock soon</p>
                </div>
              </div>

              {/* Sales Analytics Section */}
              <section className="border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <h2 className="font-display text-lg font-bold">Sales Analytics</h2>
                    <p className="text-xs text-neutral-500">
                      Paid revenue trend, order pipeline, and top-selling products by date range.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <div className="inline-flex flex-wrap border border-slate-300 bg-[#f8fafc] p-0.5 font-bold">
                      {(
                        [
                          ['today', 'Today'],
                          ['7d', '7 Days'],
                          ['30d', '30 Days'],
                          ['all', 'All Time'],
                          ['custom', 'Custom'],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setAnalyticsRange(key)}
                          className={`px-2.5 py-1 transition-colors ${
                            analyticsRange === key
                              ? 'bg-ink text-white'
                              : 'text-neutral-600 hover:text-ink'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    {analyticsRange === 'custom' && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          type="date"
                          aria-label="Analytics start date"
                          value={analyticsFrom}
                          onChange={(e) => setAnalyticsFrom(e.target.value)}
                          className="min-h-8 border border-slate-300 bg-white px-2 text-xs"
                        />
                        <span className="text-neutral-400">to</span>
                        <input
                          type="date"
                          aria-label="Analytics end date"
                          value={analyticsTo}
                          onChange={(e) => setAnalyticsTo(e.target.value)}
                          className="min-h-8 border border-slate-300 bg-white px-2 text-xs"
                        />
                      </div>
                    )}
                    <div className="border border-slate-200 bg-[#f8fafc] px-3 py-1.5">
                      <span className="text-neutral-500">Paid Revenue: </span>
                      <strong className="text-brand">{money(salesAnalytics.periodRevenue)}</strong>{' '}
                      <span className="text-neutral-500">({salesAnalytics.periodOrders} orders)</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid gap-6 lg:grid-cols-12">
                  {/* Revenue Bar Chart */}
                  <div className="lg:col-span-5">
                    <p className="mb-3 text-xs font-bold tracking-wider text-neutral-500 uppercase">
                      Paid Revenue Trend
                    </p>
                    <div className="flex h-48 items-end gap-2 border border-slate-200 bg-[#f8fafc] p-3">
                      {salesAnalytics.days.map((day) => {
                        const pct =
                          day.revenue > 0
                            ? Math.max(8, Math.round((day.revenue / salesAnalytics.maxDayRevenue) * 100))
                            : 0
                        return (
                          <div
                            key={day.key}
                            className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                            title={`${day.label}: ${money(day.revenue)} (${day.orders} orders)`}
                          >
                            <span className="text-[10px] font-semibold text-neutral-600 opacity-0 transition-opacity group-hover:opacity-100">
                              {day.orders}
                            </span>
                            <div className="flex w-full flex-1 items-end">
                              <div
                                style={{ height: `${pct}%` }}
                                className={`w-full transition-all ${
                                  day.revenue > 0
                                    ? 'bg-brand group-hover:bg-navy'
                                    : 'h-1 bg-slate-200'
                                }`}
                              />
                            </div>
                            <span className="truncate text-[10px] font-semibold text-neutral-600">
                              {day.label.split(' ')[0]}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Order Pipeline Breakdown */}
                  <div className="lg:col-span-3">
                    <p className="mb-3 text-xs font-bold tracking-wider text-neutral-500 uppercase">
                      Order Status Breakdown
                    </p>
                    <div className="space-y-2.5 border border-slate-200 bg-[#f8fafc] p-3.5">
                      {salesAnalytics.statusCounts.map((row) => {
                        const share =
                          salesAnalytics.filteredTotalCount > 0
                            ? Math.round((row.count / salesAnalytics.filteredTotalCount) * 100)
                            : 0
                        return (
                          <div key={row.status} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-ink">{row.label}</span>
                              <span className="text-neutral-600">
                                <strong>{row.count}</strong> ({share}%)
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden bg-slate-200">
                              <div
                                style={{ width: `${share}%` }}
                                className="h-full bg-brand transition-all"
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Top Selling Products */}
                  <div className="lg:col-span-4">
                    <p className="mb-3 text-xs font-bold tracking-wider text-neutral-500 uppercase">
                      Top Selling Products
                    </p>
                    {salesAnalytics.topProducts.length === 0 ? (
                      <p className="border border-dashed border-slate-200 bg-[#f8fafc] p-6 text-center text-xs text-neutral-500">
                        Paid order items will appear here as sales come in.
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-200 border border-slate-200 bg-[#f8fafc] text-xs">
                        {salesAnalytics.topProducts.map((item, idx) => (
                          <li
                            key={`${item.name}-${idx}`}
                            className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-bold text-ink">
                                #{idx + 1} {item.name}
                              </p>
                              <p className="text-[11px] text-neutral-500">
                                {item.brand} · {item.units} {item.units === 1 ? 'unit' : 'units'} sold
                              </p>
                            </div>
                            <span className="shrink-0 font-bold text-brand">
                              {money(item.revenue)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </section>

              {/* Recent Orders + Low Stock */}
              <div className="grid gap-6 lg:grid-cols-12">
                <section className="border border-slate-200 bg-white p-5 lg:col-span-7">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold">Recent Orders</h2>
                    <button
                      type="button"
                      onClick={() => setTab('orders')}
                      className="text-xs font-bold text-brand hover:underline"
                    >
                      Manage all orders →
                    </button>
                  </div>
                  {orders.length === 0 ? (
                    <p className="border border-dashed border-slate-200 bg-[#f8fafc] p-6 text-center text-sm text-neutral-600">
                      No orders yet. Orders placed via Guest or Account Checkout appear here.
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-200 text-sm">
                      {orders.slice(0, 5).map((o) => (
                        <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold">{o.orderNumber}</span>
                              <span className="bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase">
                                {o.checkoutType}
                              </span>
                            </div>
                            <p className="text-xs text-neutral-600">
                              {o.customerName} · {o.items.length}{' '}
                              {o.items.length === 1 ? 'item' : 'items'}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold">
                              {formatMoney(
                                o.totalAmount,
                                o.currencyCode,
                                o.currencyCode === 'USD' ? '$' : '₹'
                              )}
                            </p>
                            <span
                              className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase ${
                                ORDER_STATUS_STYLE[o.orderStatus]
                              }`}
                            >
                              {o.orderStatus.replace('_', ' ')}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="border border-slate-200 bg-white p-5 lg:col-span-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold">Stock Watch</h2>
                    <button
                      type="button"
                      onClick={() => setTab('products')}
                      className="text-xs font-bold text-brand hover:underline"
                    >
                      Open products →
                    </button>
                  </div>
                  {stats.lowStockList.length === 0 ? (
                    <p className="border border-dashed border-slate-200 bg-[#f8fafc] p-6 text-center text-sm text-neutral-600">
                      All products have healthy inventory (&gt; 10 units).
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-200 text-sm">
                      {stats.lowStockList.slice(0, 5).map((p) => (
                        <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <Photo
                              src={p.primaryImageUrl}
                              alt={p.name}
                              className="size-9 shrink-0 bg-[#f3f4f6] object-contain p-1"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-semibold">{p.name}</p>
                              <p className="text-xs text-neutral-500">{p.sku}</p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                              {p.stockQty} left
                            </span>
                            <button
                              type="button"
                              onClick={() => setEditingProduct(toProductForm(p))}
                              className="border border-slate-300 px-2 py-1 text-xs font-semibold hover:border-brand"
                            >
                              Restock
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </div>
          )}

          {/* TAB 2: PRODUCTS */}
          {tab === 'products' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-white p-4">
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <div className="relative w-full min-w-0 sm:min-w-[220px] sm:max-w-xs sm:flex-1">
                    <input
                      type="search"
                      value={productQuery}
                      onChange={(e) => setProductQuery(e.target.value)}
                      placeholder="Search product name, SKU, brand..."
                      className="min-h-10 w-full border border-slate-300 bg-[#f8fafc] px-3 text-sm focus:border-brand focus:bg-white"
                    />
                  </div>
                  <div className="flex gap-1">
                    {(
                      [
                        ['all', 'All'],
                        ['low_stock', 'Low Stock'],
                        ['inactive', 'Inactive'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setProductFilter(key)}
                        className={`min-h-10 px-3 text-xs font-bold ${
                          productFilter === key
                            ? 'bg-ink text-white'
                            : 'border border-slate-200 bg-white text-neutral-700 hover:border-ink'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('categories')}
                    className="inline-flex min-h-10 items-center gap-1.5 border border-slate-300 bg-white px-3.5 text-xs font-bold text-ink hover:border-brand"
                  >
                    + Categories ({categories.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSkuManual(false)
                      setEditingProduct(emptyProductForm(brands, categories))
                    }}
                    className="inline-flex min-h-10 items-center gap-2 bg-brand px-4 text-xs font-bold text-white hover:bg-navy"
                  >
                    <Icon name="plus" size={16} /> Add Product
                  </button>
                </div>
              </div>

              {/* Mobile Card List */}
              <div className="grid gap-3 md:hidden">
                {paginatedProducts.map((p) => (
                  <article key={p.id} className="border border-slate-200 bg-white p-4">
                    <div className="flex gap-3">
                      <Photo
                        src={p.primaryImageUrl}
                        alt={p.name}
                        className="size-16 shrink-0 bg-[#f3f4f6] object-contain p-1.5"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-brand uppercase">
                          {p.brandName} · {p.categoryName}
                        </p>
                        <p className="font-display text-base font-bold">{p.name}</p>
                        <p className="font-mono text-xs text-neutral-500">
                          {p.sku} · {p.volumeLabel}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                      <div className="flex items-center gap-3">
                        <span className="font-bold">{money(p.price)}</span>
                        <span
                          className={`px-2 py-0.5 text-xs font-bold ${
                            p.stockQty <= 5
                              ? 'bg-red-100 text-red-800'
                              : 'bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          Stock: {p.stockQty}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSkuManual(true)
                            setEditingProduct(toProductForm(p))
                          }}
                          className="border border-slate-300 px-3 py-1.5 text-xs font-semibold"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={deletingProductId === p.id}
                          onClick={() => handleDeleteProduct(p)}
                          className="border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 disabled:opacity-50"
                        >
                          {deletingProductId === p.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto border border-slate-200 bg-white md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-[#f8fafc] text-[11px] font-bold tracking-wider text-neutral-600 uppercase">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">SKU</th>
                      <th className="px-4 py-3">Brand / Category</th>
                      <th className="px-4 py-3">Price</th>
                      <th className="px-4 py-3">Stock</th>
                      <th className="px-4 py-3">Visibility &amp; Badges</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {paginatedProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-[#f8fafc]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Photo
                              src={p.primaryImageUrl}
                              alt={p.name}
                              className="size-11 shrink-0 bg-[#f3f4f6] object-contain p-1"
                            />
                            <div>
                              <p className="font-bold">{p.name}</p>
                              <p className="text-xs text-neutral-500">
                                {p.volumeLabel} ·{' '}
                                {p.shippingType === 'weight_based'
                                  ? `Weight (${p.weight ?? 0} ${p.weightUnit})`
                                  : 'Non-Weight Shipping'}
                              </p>
                              {p.shippingReviewRequired && (
                                <span className="mt-1 inline-block bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                  Needs Shipping Review
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-neutral-600">{p.sku}</td>
                        <td className="px-4 py-3 text-xs">
                          <span className="font-semibold text-brand">{p.brandName}</span> ·{' '}
                          {p.categoryName}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-bold">{money(p.price)}</span>
                          {p.compareAtPrice && p.compareAtPrice > p.price && (
                            <span className="ml-1.5 text-xs text-neutral-400 line-through">
                              {money(p.compareAtPrice)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 text-xs font-bold ${
                              p.stockQty <= 5
                                ? 'bg-red-100 text-red-800'
                                : p.stockQty <= 10
                                  ? 'bg-amber-100 text-amber-900'
                                  : 'bg-emerald-50 text-emerald-800'
                            }`}
                          >
                            {p.stockQty}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <div className="flex flex-wrap gap-1">
                            {!p.isActive && (
                              <span className="bg-neutral-200 px-1.5 py-0.5 font-semibold">
                                Inactive
                              </span>
                            )}
                            {p.isFeatured && (
                              <span className="bg-navy px-1.5 py-0.5 font-semibold text-white">
                                Featured
                              </span>
                            )}
                            {p.isNewArrival && (
                              <span className="bg-blue-50 px-1.5 py-0.5 font-semibold text-brand">
                                New
                              </span>
                            )}
                            {p.isBestSeller && (
                              <span className="bg-slate-100 px-1.5 py-0.5 font-semibold">
                                Best Seller
                              </span>
                            )}
                            {p.packCount && p.packCount > 1 && (
                              <span className="bg-slate-100 px-1.5 py-0.5 font-semibold">
                                {p.packCount}-Pack
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-2">
                            <Link
                              href={`/products/${p.slug}`}
                              target="_blank"
                              className="border border-slate-200 px-2.5 py-1 text-xs font-semibold text-neutral-600 hover:border-ink hover:text-ink"
                            >
                              View
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                setSkuManual(true)
                                setEditingProduct(toProductForm(p))
                              }}
                              className="border border-slate-300 px-2.5 py-1 text-xs font-semibold hover:border-brand"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={deletingProductId === p.id}
                              onClick={() => handleDeleteProduct(p)}
                              className="border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                            >
                              {deletingProductId === p.id ? 'Deleting...' : 'Delete'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {filteredProducts.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-white px-4 py-3 text-xs">
                  <p className="text-neutral-600">
                    Showing{' '}
                    <strong className="text-ink">
                      {(Math.min(productPage, totalProductPages) - 1) * PRODUCTS_PER_PAGE + 1}
                    </strong>
                    –
                    <strong className="text-ink">
                      {Math.min(
                        Math.min(productPage, totalProductPages) * PRODUCTS_PER_PAGE,
                        filteredProducts.length
                      )}
                    </strong>{' '}
                    of <strong className="text-ink">{filteredProducts.length}</strong> products
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={productPage <= 1}
                      onClick={() => setProductPage((p) => Math.max(1, p - 1))}
                      className="min-h-8 border border-slate-300 bg-white px-2.5 font-semibold text-ink hover:border-brand disabled:opacity-40"
                    >
                      Previous
                    </button>
                    {Array.from({ length: totalProductPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={`prod-page-${pageNum}`}
                        type="button"
                        onClick={() => setProductPage(pageNum)}
                        className={`min-h-8 min-w-8 border px-2 font-bold ${
                          Math.min(productPage, totalProductPages) === pageNum
                            ? 'border-ink bg-ink text-white'
                            : 'border-slate-200 bg-white text-neutral-700 hover:border-brand'
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={productPage >= totalProductPages}
                      onClick={() => setProductPage((p) => Math.min(totalProductPages, p + 1))}
                      className="min-h-8 border border-slate-300 bg-white px-2.5 font-semibold text-ink hover:border-brand disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2A: CATEGORIES */}
          {tab === 'categories' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="border border-slate-200 bg-white p-5 lg:col-span-7">
                <div className="border-b border-slate-200 pb-3">
                  <h2 className="font-display text-xl font-bold">
                    Main Categories &amp; Subcategories ({categories.length})
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Main categories support image upload and appear on Shop by Category. Subcategories belong to a main category and do not require images.
                  </p>
                </div>
                {categories.length === 0 ? (
                  <p className="mt-4 border border-dashed border-slate-200 bg-[#f8fafc] p-6 text-center text-sm text-neutral-500">
                    No categories yet. Add your first Main Category using the form on the right.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-slate-200 text-sm">
                    {categories
                      .filter((c) => c.parentId === null)
                      .map((mainCat) => {
                        const subCats = categories.filter((s) => s.parentId === mainCat.id)
                        return (
                          <li key={mainCat.id} className="py-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-3">
                                {mainCat.imageUrl ? (
                                  <Photo
                                    src={mainCat.imageUrl}
                                    alt={mainCat.name}
                                    className="h-12 w-16 shrink-0 border border-slate-200 bg-[#fafafa] object-contain p-1"
                                  />
                                ) : (
                                  <span className="grid h-12 w-16 shrink-0 place-items-center border border-slate-200 bg-[#fafafa] text-[10px] font-bold text-neutral-400">
                                    {mainCat.name.slice(0, 4).toUpperCase()}
                                  </span>
                                )}
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={`block truncate font-display text-base font-bold ${
                                        !mainCat.isActive ? 'text-neutral-400 line-through' : ''
                                      }`}
                                    >
                                      {mainCat.name}
                                    </span>
                                    <span className="bg-navy px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
                                      Main
                                    </span>
                                  </div>
                                  <span className="block truncate font-mono text-xs text-neutral-400">
                                    /category/{mainCat.slug}
                                  </span>
                                  {mainCat.description && (
                                    <span className="block truncate text-xs text-neutral-600">
                                      {mainCat.description}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                <label className="cursor-pointer border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold hover:border-brand">
                                  {mainCat.imageUrl ? 'Change Image' : 'Add Image'}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="sr-only"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0]
                                      if (file) {
                                        void handleCloudinaryUpload(
                                          file,
                                          'motomaster/categories',
                                          (url) => {
                                            void handleUpdateCategoryImage(mainCat, url)
                                          }
                                        )
                                      }
                                      e.target.value = ''
                                    }}
                                  />
                                </label>
                                {mainCat.imageUrl && (
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateCategoryImage(mainCat, null)}
                                    className="border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-neutral-600 hover:border-ink"
                                  >
                                    Clear
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => startEditCategory(mainCat)}
                                  className="border border-slate-300 px-2.5 py-1.5 text-xs font-semibold hover:border-brand"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleCategory(mainCat)}
                                  className="border border-slate-200 px-2.5 py-1.5 text-xs font-semibold hover:border-brand"
                                >
                                  {mainCat.isActive ? 'Hide' : 'Show'}
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingCategoryId === mainCat.id}
                                  onClick={() => handleDeleteCategory(mainCat)}
                                  className="border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                                >
                                  {deletingCategoryId === mainCat.id ? 'Deleting...' : 'Delete'}
                                </button>
                              </div>
                            </div>

                            {/* Nested Subcategories (no image upload) */}
                            {subCats.length > 0 && (
                              <ul className="mt-3 space-y-2 border-l-2 border-slate-200 pl-4">
                                {subCats.map((sub) => (
                                  <li
                                    key={sub.id}
                                    className="flex flex-wrap items-center justify-between gap-2 bg-[#f8fafc] px-3 py-2"
                                  >
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-2">
                                        <span className="text-neutral-400">↳</span>
                                        <span
                                          className={`truncate font-semibold ${
                                            !sub.isActive ? 'text-neutral-400 line-through' : 'text-ink'
                                          }`}
                                        >
                                          {sub.name}
                                        </span>
                                        <span className="bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-neutral-700 uppercase">
                                          Sub
                                        </span>
                                      </div>
                                      <span className="block truncate pl-4 font-mono text-[11px] text-neutral-400">
                                        /category/{sub.slug}
                                      </span>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => startEditCategory(sub)}
                                        className="border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold hover:border-brand"
                                      >
                                        Edit
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleCategory(sub)}
                                        className="border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold hover:border-brand"
                                      >
                                        {sub.isActive ? 'Hide' : 'Show'}
                                      </button>
                                      <button
                                        type="button"
                                        disabled={deletingCategoryId === sub.id}
                                        onClick={() => handleDeleteCategory(sub)}
                                        className="border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                                      >
                                        {deletingCategoryId === sub.id ? 'Deleting...' : 'Delete'}
                                      </button>
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </li>
                        )
                      })}
                  </ul>
                )}
              </div>

              <form
                onSubmit={handleAddCategory}
                className="h-fit space-y-4 border border-slate-200 bg-white p-5 lg:col-span-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-bold">
                    {editingCategoryId !== null
                      ? newCategoryType === 'main'
                        ? 'Edit Main Category'
                        : 'Edit Subcategory'
                      : newCategoryType === 'main'
                        ? 'Add Main Category'
                        : 'Add Subcategory'}
                  </h2>
                  {editingCategoryId !== null && (
                    <button
                      type="button"
                      onClick={cancelEditCategory}
                      className="border border-slate-300 px-2.5 py-1 text-xs font-semibold text-neutral-600 hover:border-ink hover:text-ink"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <div>
                  <span className="mb-1.5 block text-sm font-semibold">Category Type *</span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setNewCategoryType('main')}
                      className={`min-h-10 border px-3 text-xs font-bold transition-colors ${
                        newCategoryType === 'main'
                          ? 'border-brand bg-brand text-white'
                          : 'border-slate-300 bg-white text-ink hover:border-brand'
                      }`}
                    >
                      Main Category
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewCategoryType('sub')
                        setNewCategoryImageUrl('')
                        const firstMain = categories.find((c) => c.parentId === null)
                        if (firstMain && !newCategoryParentId) {
                          setNewCategoryParentId(firstMain.id)
                        }
                      }}
                      className={`min-h-10 border px-3 text-xs font-bold transition-colors ${
                        newCategoryType === 'sub'
                          ? 'border-brand bg-brand text-white'
                          : 'border-slate-300 bg-white text-ink hover:border-brand'
                      }`}
                    >
                      Subcategory
                    </button>
                  </div>
                </div>

                {newCategoryType === 'sub' && (
                  <label className="block text-sm">
                    <span className="mb-1 block font-semibold">Select Main Category *</span>
                    <select
                      required
                      value={newCategoryParentId}
                      onChange={(e) =>
                        setNewCategoryParentId(e.target.value ? Number(e.target.value) : '')
                      }
                      className="min-h-10 w-full border border-slate-300 bg-white px-3"
                    >
                      <option value="">Choose Main Category...</option>
                      {categories
                        .filter((c) => c.parentId === null && c.id !== editingCategoryId)
                        .map((main) => (
                          <option key={main.id} value={main.id}>
                            {main.name}
                          </option>
                        ))}
                    </select>
                    {categories.filter((c) => c.parentId === null).length === 0 && (
                      <span className="mt-1 block text-xs text-amber-700">
                        Create at least one Main Category before adding subcategories.
                      </span>
                    )}
                  </label>
                )}

                <label className="block text-sm">
                  <span className="mb-1 block font-semibold">
                    {newCategoryType === 'main' ? 'Main Category Name *' : 'Subcategory Name *'}
                  </span>
                  <input
                    required
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder={
                      newCategoryType === 'main'
                        ? 'e.g. Car Care Products'
                        : 'e.g. Glass Cleaners'
                    }
                    className="min-h-10 w-full border border-slate-300 px-3"
                  />
                </label>

                <label className="block text-sm">
                  <span className="mb-1 block font-semibold">Short Description (Optional)</span>
                  <input
                    value={newCategoryDesc}
                    onChange={(e) => setNewCategoryDesc(e.target.value)}
                    placeholder="e.g. Heavy-cut & finishing pads for DA polishers."
                    className="min-h-10 w-full border border-slate-300 px-3"
                  />
                </label>

                {newCategoryType === 'main' && (
                  <div className="space-y-2">
                    <span className="block text-sm font-semibold">
                      Main Category Image (Optional)
                    </span>
                    <ImageDropzone
                      label="Drag & drop Main Category Image here"
                      hint="Automatically compressed to WebP (800×800 max)"
                      disabled={uploadingImage}
                      onFiles={(files) => {
                        if (files[0]) {
                          void handleCloudinaryUpload(files[0], 'motomaster/categories', (url) => {
                            setNewCategoryImageUrl(url)
                          })
                        }
                      }}
                    />
                    {newCategoryImageUrl && (
                      <div className="flex items-center justify-between gap-2 border border-slate-200 bg-[#f8fafc] p-2 text-xs">
                        <div className="flex min-w-0 items-center gap-2">
                          <Photo
                            src={newCategoryImageUrl}
                            alt="New category preview"
                            className="h-9 w-12 shrink-0 bg-white object-contain p-1"
                          />
                          <span className="truncate font-mono text-[11px] text-neutral-600">
                            {newCategoryImageUrl}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setNewCategoryImageUrl('')}
                          className="text-xs font-bold text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={
                    addingCategory ||
                    uploadingImage ||
                    (newCategoryType === 'sub' && !newCategoryParentId)
                  }
                  className={`${DARK_BTN} w-full bg-brand hover:bg-navy disabled:opacity-60`}
                >
                  {addingCategory
                    ? 'Saving...'
                    : uploadingImage
                      ? 'Uploading Image...'
                      : editingCategoryId !== null
                        ? 'Save Changes'
                        : newCategoryType === 'main'
                          ? 'Add Main Category'
                          : 'Add Subcategory'}
                </button>
              </form>
            </div>
          )}

          {/* TAB 2B: SHOP BY BRAND */}
          {tab === 'brands' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="border border-slate-200 bg-white p-5 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                  <div>
                    <h2 className="font-display text-xl font-bold">
                      Shop by Brand ({brands.length})
                    </h2>
                    <p className="text-xs text-neutral-500">
                      Logos uploaded here automatically slide in the storefront Shop by Brand
                      marquee.
                    </p>
                  </div>
                </div>
                <ul className="mt-3 divide-y divide-slate-100 text-sm">
                  {brands.map((b) => (
                    <li key={b.id} className="py-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          {b.logoUrl ? (
                            <Photo
                              src={b.logoUrl}
                              alt={b.name}
                              className="h-12 w-24 shrink-0 border border-slate-200 bg-[#fafafa] object-contain p-1.5"
                            />
                          ) : (
                            <span className="grid h-12 w-24 shrink-0 place-items-center border border-slate-200 bg-[#fafafa] text-xs font-bold text-neutral-400">
                              {b.name.toUpperCase()}
                            </span>
                          )}
                          <div className="min-w-0">
                            <span
                              className={`block truncate font-display text-base font-bold ${
                                !b.isActive ? 'text-neutral-400 line-through' : ''
                              }`}
                            >
                              {b.name}
                            </span>
                            <span className="font-mono text-xs text-neutral-400">{b.slug}</span>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <label className="cursor-pointer border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold hover:border-brand">
                            {b.logoUrl ? 'Change Logo' : 'Add Logo'}
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0]
                                if (file) {
                                  void handleCloudinaryUpload(file, 'motomaster/brands', (url) => {
                                    void handleUpdateBrandLogo(b, url)
                                  })
                                }
                                e.target.value = ''
                              }}
                            />
                          </label>
                          {b.logoUrl && (
                            <button
                              type="button"
                              onClick={() => handleUpdateBrandLogo(b, null)}
                              className="border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-neutral-600 hover:border-ink"
                            >
                              Clear
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleBrand(b)}
                            className="border border-slate-200 px-2.5 py-1.5 text-xs font-semibold hover:border-brand"
                          >
                            {b.isActive ? 'Hide' : 'Show'}
                          </button>
                          <button
                            type="button"
                            disabled={deletingBrandId === b.id}
                            onClick={() => handleDeleteBrand(b)}
                            className="border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                          >
                            {deletingBrandId === b.id ? 'Deleting...' : 'Delete'}
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <form
                onSubmit={handleAddBrand}
                className="h-fit space-y-4 border border-slate-200 bg-white p-5 lg:col-span-5"
              >
                <h2 className="font-display text-xl font-bold">Add New Brand</h2>
                <label className="block text-sm">
                  <span className="mb-1 block font-semibold">Brand Name *</span>
                  <input
                    required
                    value={newBrandName}
                    onChange={(e) => setNewBrandName(e.target.value)}
                    placeholder="e.g. Koch-Chemie"
                    className="min-h-10 w-full border border-slate-300 px-3"
                  />
                </label>

                <div className="space-y-2">
                  <span className="block text-sm font-semibold">Brand Logo Image (Optional)</span>
                  <ImageDropzone
                    label="Drag & drop Brand Logo here"
                    hint="Auto-slides in the storefront Shop by Brand marquee"
                    disabled={uploadingImage}
                    onFiles={(files) => {
                      if (files[0]) {
                        void handleCloudinaryUpload(files[0], 'motomaster/brands', (url) => {
                          setNewBrandLogoUrl(url)
                        })
                      }
                    }}
                  />
                  {newBrandLogoUrl && (
                    <div className="flex items-center justify-between gap-2 border border-slate-200 bg-[#f8fafc] p-2 text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        <Photo
                          src={newBrandLogoUrl}
                          alt="New brand logo"
                          className="h-9 w-16 shrink-0 bg-white object-contain p-1"
                        />
                        <span className="truncate font-mono text-[11px] text-neutral-600">
                          {newBrandLogoUrl}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setNewBrandLogoUrl('')}
                        className="text-xs font-bold text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={addingBrand || uploadingImage}
                  className={`${DARK_BTN} w-full bg-brand hover:bg-navy disabled:opacity-60`}
                >
                  {addingBrand ? 'Adding Brand...' : uploadingImage ? 'Uploading Logo...' : 'Add Brand'}
                </button>
              </form>
            </div>
          )}

          {/* TAB 2B: HERO & OFFER BANNERS */}
          {tab === 'banners' && (() => {
            const heroBanners: HeroBannerSlide[] =
              settings.heroBanners && settings.heroBanners.length > 0
                ? settings.heroBanners
                : [
                    {
                      id: 'hero-1',
                      eyebrow: settings.heroEyebrow,
                      title: settings.heroTitle,
                      subtitle: settings.heroSubtitle,
                      desktopImageUrl: settings.heroImageUrl.split(',')[0]?.trim() || '',
                      mobileImageUrl: settings.heroMobileImageUrl?.split(',')[0]?.trim() || null,
                    },
                  ]

            const activeSlideIdx = Math.min(heroPreviewSlide, Math.max(0, heroBanners.length - 1))
            const activeBanner = heroBanners[activeSlideIdx] || heroBanners[0]

            const setBannersState = (nextBanners: HeroBannerSlide[]) => {
              const first = nextBanners[0]
              setSettings((prev) => ({
                ...prev,
                heroBanners: nextBanners,
                heroEyebrow: first ? first.eyebrow : prev.heroEyebrow,
                heroTitle: first ? first.title : prev.heroTitle,
                heroSubtitle: first ? first.subtitle : prev.heroSubtitle,
                heroImageUrl: nextBanners
                  .map((b) => b.desktopImageUrl.trim())
                  .filter(Boolean)
                  .join(', '),
                heroMobileImageUrl:
                  nextBanners
                    .map((b) => b.mobileImageUrl?.trim() || '')
                    .filter(Boolean)
                    .join(', ') || null,
              }))
            }

            const updateSlide = (idx: number, patch: Partial<HeroBannerSlide>) => {
              const next = heroBanners.map((b, i) => (i === idx ? { ...b, ...patch } : b))
              setBannersState(next)
            }

            const addNewHeroBanner = () => {
              const newSlide: HeroBannerSlide = {
                id: `hero-${Date.now()}`,
                eyebrow: '',
                title: '',
                subtitle: '',
                desktopImageUrl: '',
                mobileImageUrl: null,
                categorySlug: null,
              }
              const next = [...heroBanners, newSlide]
              setBannersState(next)
              setHeroPreviewSlide(next.length - 1)
            }

            const removeHeroBanner = (idx: number) => {
              if (heroBanners.length <= 1) return
              const next = heroBanners.filter((_, i) => i !== idx)
              setBannersState(next)
              setHeroPreviewSlide(Math.max(0, Math.min(activeSlideIdx, next.length - 1)))
              void persistBannerPatch({ heroBanners: next }, 'Hero banner removed.', 'hero')
            }

            const moveHeroBanner = (idx: number, dir: -1 | 1) => {
              const target = idx + dir
              if (target < 0 || target >= heroBanners.length) return
              const next = [...heroBanners]
              ;[next[idx], next[target]] = [next[target], next[idx]]
              setBannersState(next)
              setHeroPreviewSlide(target)
              void persistBannerPatch({ heroBanners: next }, 'Hero banner order updated.', 'hero')
            }

            return (
              <div className="space-y-6">
                {/* 1. HERO BANNERS (Full Width, First) */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (heroBanners.some((b) => !b.desktopImageUrl.trim() || !b.title.trim())) {
                      fail('Each hero banner must have a Title and a Desktop Banner Image.')
                      return
                    }
                    void persistBannerPatch({ heroBanners }, 'Hero banners saved.', 'hero')
                  }}
                  className="space-y-6 border border-slate-200 bg-white p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                    <div>
                      <h2 className="font-display text-xl font-bold">
                        Hero Banners ({heroBanners.length})
                      </h2>
                      <p className="text-xs text-neutral-500">
                        Select a banner tab below or add a new hero banner with its own images and content.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addNewHeroBanner}
                      className="inline-flex min-h-9 items-center gap-1.5 bg-brand px-3.5 text-xs font-bold text-white hover:bg-navy"
                    >
                      <Icon name="plus" size={14} /> New Hero Banner
                    </button>
                  </div>

                  {/* Clean Banner 1 / Banner 2 / Banner 3 Tab Bar */}
                  <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
                    {heroBanners.map((banner, idx) => {
                      const isSelected = idx === activeSlideIdx
                      return (
                        <div
                          key={banner.id}
                          className={`inline-flex items-center border text-xs font-bold transition-colors ${
                            isSelected
                              ? 'border-brand bg-brand text-white'
                              : 'border-slate-300 bg-[#f8fafc] text-ink hover:border-brand'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setHeroPreviewSlide(idx)}
                            className="px-3.5 py-2"
                          >
                            Banner {idx + 1}
                          </button>
                          {heroBanners.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeHeroBanner(idx)}
                              aria-label={`Delete Banner ${idx + 1}`}
                              title={`Delete Banner ${idx + 1}`}
                              className={`border-l px-2 py-2 text-[11px] transition-colors ${
                                isSelected
                                  ? 'border-white/25 text-white/90 hover:bg-red-600 hover:text-white'
                                  : 'border-slate-300 text-neutral-500 hover:bg-red-50 hover:text-red-600'
                              }`}
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      )
                    })}
                  </div>

                  {/* Active Banner Content Fields */}
                  <div className="grid gap-4 md:grid-cols-3">
                    <label className="block text-sm">
                      <span className="mb-1 block font-semibold">Hero Eyebrow</span>
                      <input
                        value={activeBanner.eyebrow}
                        onChange={(e) => updateSlide(activeSlideIdx, { eyebrow: e.target.value })}
                        placeholder="e.g. PROFESSIONAL DETAILING"
                        className="min-h-10 w-full border border-slate-300 px-3"
                      />
                    </label>
                    <label className="block text-sm">
                      <span className="mb-1 block font-semibold">Hero Title *</span>
                      <input
                        required
                        value={activeBanner.title}
                        onChange={(e) => updateSlide(activeSlideIdx, { title: e.target.value })}
                        placeholder="e.g. Mirror Gloss Finish"
                        className="min-h-10 w-full border border-slate-300 px-3"
                      />
                    </label>
                    <label className="block text-sm">
                      <span className="mb-1 block font-semibold">Hero Subtitle</span>
                      <input
                        value={activeBanner.subtitle}
                        onChange={(e) => updateSlide(activeSlideIdx, { subtitle: e.target.value })}
                        placeholder="Short description for this banner..."
                        className="min-h-10 w-full border border-slate-300 px-3"
                      />
                    </label>
                  </div>

                  {/* Linked Category for Shop Now / Shop the collection */}
                  <div className="flex flex-col gap-3 border border-slate-200 bg-[#f8fafc] p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-bold tracking-wider text-ink uppercase">
                        Linked Category (&ldquo;Shop Now&rdquo; Button)
                      </p>
                      <p className="mt-0.5 text-[11px] text-neutral-500">
                        Clicking &ldquo;Shop Now&rdquo; on this banner opens the Shop page filtered by this category.
                      </p>
                    </div>
                    <select
                      aria-label="Linked category for hero banner"
                      value={activeBanner.categorySlug ?? ''}
                      onChange={(e) =>
                        updateSlide(activeSlideIdx, {
                          categorySlug: e.target.value || null,
                        })
                      }
                      className="min-h-10 w-full border border-slate-300 bg-white px-3 text-sm font-medium text-ink focus:border-brand focus:outline-none sm:w-72"
                    >
                      <option value="">All Categories (/shop)</option>
                      {categories
                        .filter((cat) => !cat.parentId)
                        .map((cat) => (
                          <option key={cat.id} value={cat.slug}>
                            {cat.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  {/* Active Slide Desktop & Mobile Images (Image shows in its current place) */}
                  <div className="grid gap-6 lg:grid-cols-2">
                    {/* Desktop Image */}
                    <div className="space-y-3 border border-slate-200 bg-[#f8fafc] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-xs font-bold tracking-wider text-ink uppercase">
                            Banner {activeSlideIdx + 1} — Desktop Image *
                          </h3>
                          <p className="text-[11px] text-neutral-500">
                            Wide banner shown on desktop &amp; tablet screens.
                          </p>
                        </div>
                        {activeBanner.desktopImageUrl && (
                          <button
                            type="button"
                            onClick={() => updateSlide(activeSlideIdx, { desktopImageUrl: '' })}
                            className="border border-red-200 bg-white px-2 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50"
                          >
                            Delete Image
                          </button>
                        )}
                      </div>

                      {activeBanner.desktopImageUrl ? (
                        <div className="space-y-2.5">
                          <div className="relative aspect-[16/7] w-full overflow-hidden border border-slate-200 bg-slate-900 text-white">
                            <Photo
                              src={activeBanner.desktopImageUrl}
                              alt={activeBanner.title || `Banner ${activeSlideIdx + 1} desktop`}
                              className="h-full w-full object-cover"
                            />
                            <div className="pointer-events-none absolute inset-0 bg-linear-to-r from-black/80 via-black/35 to-transparent" />
                            <div className="absolute inset-x-4 bottom-3 space-y-0.5">
                              {activeBanner.eyebrow && (
                                <p className="text-[10px] font-bold tracking-[.18em] text-[#c6dfff] uppercase">
                                  {activeBanner.eyebrow}
                                </p>
                              )}
                              {activeBanner.title && (
                                <p className="font-display text-lg leading-tight font-bold">
                                  {activeBanner.title}
                                </p>
                              )}
                            </div>
                          </div>
                          <ImageDropzone
                            label="Upload a different Desktop image"
                            hint="Max 5 MB · Replaces the current Desktop image."
                            disabled={uploadingImage || savingHeroBanners}
                            onFiles={(files) => {
                              if (files[0]) {
                                void handleCloudinaryUpload(files[0], 'motomaster/banners', (url) => {
                                  const next = heroBanners.map((b, i) =>
                                    i === activeSlideIdx ? { ...b, desktopImageUrl: url } : b
                                  )
                                  setBannersState(next)
                                  void persistBannerPatch(
                                    { heroBanners: next },
                                    `Banner ${activeSlideIdx + 1} desktop image updated.`,
                                    'hero'
                                  )
                                })
                              }
                            }}
                          />
                        </div>
                      ) : (
                        <ImageDropzone
                          label="Drag & drop Desktop Banner image"
                          hint="Max 5 MB · Original quality. Uploads and shows here."
                          disabled={uploadingImage || savingHeroBanners}
                          onFiles={(files) => {
                            if (files[0]) {
                              void handleCloudinaryUpload(files[0], 'motomaster/banners', (url) => {
                                const next = heroBanners.map((b, i) =>
                                  i === activeSlideIdx ? { ...b, desktopImageUrl: url } : b
                                )
                                setBannersState(next)
                                void persistBannerPatch(
                                  { heroBanners: next },
                                  `Banner ${activeSlideIdx + 1} desktop image uploaded.`,
                                  'hero'
                                )
                              })
                            }
                          }}
                        />
                      )}

                      <label className="block text-xs">
                        <span className="mb-1 block font-semibold">Desktop Image URL</span>
                        <input
                          required
                          value={activeBanner.desktopImageUrl}
                          onChange={(e) =>
                            updateSlide(activeSlideIdx, { desktopImageUrl: e.target.value })
                          }
                          placeholder="Enter image URL"
                          className="min-h-9 w-full border border-slate-300 bg-white px-3 font-mono text-[11px]"
                        />
                      </label>
                    </div>

                    {/* Mobile Image */}
                    <div className="space-y-3 border border-slate-200 bg-[#f8fafc] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-xs font-bold tracking-wider text-ink uppercase">
                            Banner {activeSlideIdx + 1} — Mobile Image (Optional)
                          </h3>
                          <p className="text-[11px] text-neutral-500">
                            Shown on mobile (&lt; 640px). Falls back to Desktop image if blank.
                          </p>
                        </div>
                        {activeBanner.mobileImageUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = heroBanners.map((b, i) =>
                                i === activeSlideIdx ? { ...b, mobileImageUrl: null } : b
                              )
                              setBannersState(next)
                              void persistBannerPatch(
                                { heroBanners: next },
                                `Banner ${activeSlideIdx + 1} mobile image deleted.`,
                                'hero'
                              )
                            }}
                            className="border border-red-200 bg-white px-2 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50"
                          >
                            Delete Image
                          </button>
                        )}
                      </div>

                      {activeBanner.mobileImageUrl ? (
                        <div className="space-y-2.5">
                          <div className="relative mx-auto aspect-[4/3] w-full max-w-[300px] overflow-hidden border border-slate-200 bg-slate-900 text-white">
                            <Photo
                              src={activeBanner.mobileImageUrl}
                              alt={activeBanner.title || `Banner ${activeSlideIdx + 1} mobile`}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <ImageDropzone
                            label="Upload a different Mobile image"
                            hint="Max 5 MB · Replaces the current Mobile image."
                            disabled={uploadingImage || savingHeroBanners}
                            onFiles={(files) => {
                              if (files[0]) {
                                void handleCloudinaryUpload(files[0], 'motomaster/banners', (url) => {
                                  const next = heroBanners.map((b, i) =>
                                    i === activeSlideIdx ? { ...b, mobileImageUrl: url } : b
                                  )
                                  setBannersState(next)
                                  void persistBannerPatch(
                                    { heroBanners: next },
                                    `Banner ${activeSlideIdx + 1} mobile image updated.`,
                                    'hero'
                                  )
                                })
                              }
                            }}
                          />
                        </div>
                      ) : (
                        <ImageDropzone
                          label="Drag & drop Mobile Banner image"
                          hint="Max 5 MB · 4:3 or 3:4 recommended for mobile."
                          disabled={uploadingImage || savingHeroBanners}
                          onFiles={(files) => {
                            if (files[0]) {
                              void handleCloudinaryUpload(files[0], 'motomaster/banners', (url) => {
                                const next = heroBanners.map((b, i) =>
                                  i === activeSlideIdx ? { ...b, mobileImageUrl: url } : b
                                )
                                setBannersState(next)
                                void persistBannerPatch(
                                  { heroBanners: next },
                                  `Banner ${activeSlideIdx + 1} mobile image uploaded.`,
                                  'hero'
                                )
                              })
                            }
                          }}
                        />
                      )}

                      <label className="block text-xs">
                        <span className="mb-1 block font-semibold">Mobile Image URL</span>
                        <input
                          value={activeBanner.mobileImageUrl ?? ''}
                          onChange={(e) =>
                            updateSlide(activeSlideIdx, {
                              mobileImageUrl: e.target.value || null,
                            })
                          }
                          placeholder="Optional — leave blank to use Desktop image"
                          className="min-h-9 w-full border border-slate-300 bg-white px-3 font-mono text-[11px]"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                    <button
                      type="button"
                      onClick={addNewHeroBanner}
                      className="inline-flex min-h-10 items-center gap-1.5 border border-brand bg-white px-4 text-xs font-bold text-brand hover:bg-brand hover:text-white"
                    >
                      <Icon name="plus" size={15} /> New Hero Banner
                    </button>
                    <button
                      type="submit"
                      disabled={savingHeroBanners || uploadingImage}
                      className={`${DARK_BTN} bg-brand px-6 hover:bg-navy`}
                    >
                      {savingHeroBanners ? 'Saving Hero Banners...' : 'Save Hero Banners'}
                    </button>
                  </div>
                </form>

                {/* 2. OFFER BANNER (Full Width, Bottom) */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    void persistBannerPatch(
                      {
                        offerImageUrl: settings.offerImageUrl,
                        offerMobileImageUrl: settings.offerMobileImageUrl?.trim() || null,
                        offerProductSlug: settings.offerProductSlug?.trim() || null,
                      },
                      'Offer banner saved.',
                      'offer'
                    )
                  }}
                  className="space-y-6 border border-slate-200 bg-white p-5 sm:p-6"
                >
                  <div className="border-b border-slate-200 pb-4">
                    <h2 className="font-display text-xl font-bold">Offer Banner</h2>
                    <p className="text-xs text-neutral-500">
                      Mid-page promotional offer banner images for Desktop &amp; Mobile screens.
                    </p>
                  </div>

                  {/* Separate Desktop & Mobile Previews + Uploaders */}
                  <div className="grid gap-6 lg:grid-cols-2">
                    {/* Desktop Offer Banner */}
                    <div className="space-y-3 border border-slate-200 bg-[#f8fafc] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold tracking-wider text-ink uppercase">
                          Desktop Offer Banner
                        </p>
                        {settings.offerImageUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setSettings((prev) => ({ ...prev, offerImageUrl: '' }))
                              void persistBannerPatch(
                                { offerImageUrl: '' },
                                'Desktop offer banner image deleted.',
                                'offer'
                              )
                            }}
                            className="border border-red-200 bg-white px-2 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50"
                          >
                            Delete Image
                          </button>
                        )}
                      </div>
                      <div className="relative aspect-[16/7] w-full overflow-hidden border border-slate-200 bg-white">
                        {settings.offerImageUrl ? (
                          <Photo
                            src={settings.offerImageUrl}
                            alt="Desktop offer banner preview"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="grid h-full w-full place-items-center text-xs text-neutral-400">
                            No Desktop Offer image uploaded
                          </div>
                        )}
                        <span className="absolute top-2.5 right-2.5 bg-black/70 px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
                          Desktop
                        </span>
                      </div>
                      <ImageDropzone
                        label="Drag & drop Desktop Offer Banner image"
                        hint="Max 5 MB · Original quality. Uploads and saves immediately."
                        disabled={uploadingImage || savingOfferBanner}
                        onFiles={(files) => {
                          if (files[0]) {
                            void handleCloudinaryUpload(files[0], 'motomaster/banners', (url) => {
                              setSettings((prev) => ({ ...prev, offerImageUrl: url }))
                              void persistBannerPatch(
                                { offerImageUrl: url },
                                'Desktop offer banner image uploaded and saved.',
                                'offer'
                              )
                            })
                          }
                        }}
                      />
                      <label className="block text-xs">
                        <span className="mb-1 block font-semibold">Desktop Offer Image URL</span>
                        <input
                          value={settings.offerImageUrl}
                          onChange={(e) =>
                            setSettings({ ...settings, offerImageUrl: e.target.value })
                          }
                          placeholder="Enter image URL"
                          className="min-h-9 w-full border border-slate-300 bg-white px-3 font-mono text-[11px]"
                        />
                      </label>
                    </div>

                    {/* Mobile Offer Banner */}
                    <div className="space-y-3 border border-slate-200 bg-[#f8fafc] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold tracking-wider text-ink uppercase">
                            Mobile Offer Banner (Optional)
                          </p>
                          <p className="text-[11px] text-neutral-500">
                            Shown on mobile (&lt; 640px). Leave blank to use Desktop image.
                          </p>
                        </div>
                        {settings.offerMobileImageUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setSettings((prev) => ({ ...prev, offerMobileImageUrl: null }))
                              void persistBannerPatch(
                                { offerMobileImageUrl: null },
                                'Mobile offer image cleared (using desktop fallback).',
                                'offer'
                              )
                            }}
                            className="border border-red-200 bg-white px-2 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50"
                          >
                            Clear Mobile Image
                          </button>
                        )}
                      </div>

                      <div className="relative mx-auto aspect-[4/3] w-full max-w-[320px] overflow-hidden border border-slate-200 bg-white">
                        {(settings.offerMobileImageUrl || settings.offerImageUrl) && (
                          <Photo
                            src={settings.offerMobileImageUrl || settings.offerImageUrl}
                            alt="Mobile offer banner preview"
                            className="h-full w-full object-cover"
                          />
                        )}
                        <span className="absolute top-2.5 right-2.5 bg-black/70 px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
                          {settings.offerMobileImageUrl
                            ? 'Mobile Custom'
                            : 'Mobile (Desktop Fallback)'}
                        </span>
                      </div>

                      <ImageDropzone
                        label="Drag & drop Mobile Offer Banner image"
                        hint="Max 5 MB · Original quality. Uploads and updates mobile banner immediately."
                        disabled={uploadingImage || savingOfferBanner}
                        onFiles={(files) => {
                          if (files[0]) {
                            void handleCloudinaryUpload(files[0], 'motomaster/banners', (url) => {
                              setSettings((prev) => ({ ...prev, offerMobileImageUrl: url }))
                              void persistBannerPatch(
                                { offerMobileImageUrl: url },
                                'Mobile offer banner image uploaded and saved.',
                                'offer'
                              )
                            })
                          }
                        }}
                      />

                      <label className="block text-xs">
                        <span className="mb-1 block font-semibold">Mobile Offer Image URL</span>
                        <input
                          value={settings.offerMobileImageUrl ?? ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              offerMobileImageUrl: e.target.value || null,
                            })
                          }
                          placeholder="Optional — leave blank to use Desktop image on mobile"
                          className="min-h-9 w-full border border-slate-300 bg-white px-3 font-mono text-[11px]"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="border border-slate-200 bg-[#f8fafc] p-4">
                    <p className="text-xs font-bold tracking-wider text-ink uppercase">
                      Linked Product (&ldquo;Shop Now&rdquo; Button)
                    </p>
                    <p className="mt-0.5 text-[11px] text-neutral-500">
                      Filter by category and select the product that the Offer Banner&apos;s
                      &ldquo;Shop Now&rdquo; button opens. Leave blank to link to all products.
                    </p>
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      <label className="block text-xs">
                        <span className="mb-1 block font-semibold">Category</span>
                        <select
                          value={offerCategoryFilter}
                          onChange={(e) => setOfferCategoryFilter(e.target.value)}
                          className="min-h-10 w-full border border-slate-300 bg-white px-3 text-xs"
                        >
                          <option value="">All Categories</option>
                          {categories
                            .filter((cat) => !cat.parentId)
                            .map((cat) => (
                              <option key={cat.id} value={String(cat.id)}>
                                {cat.name}
                              </option>
                            ))}
                        </select>
                      </label>
                      <label className="block text-xs">
                        <span className="mb-1 block font-semibold">Product</span>
                        <select
                          value={settings.offerProductSlug ?? ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              offerProductSlug: e.target.value || null,
                            })
                          }
                          className="min-h-10 w-full border border-slate-300 bg-white px-3 text-xs"
                        >
                          <option value="">All Products (/shop)</option>
                          {products
                            .filter((p) => {
                              if (!offerCategoryFilter) return true
                              const selectedId = Number(offerCategoryFilter)
                              if (p.categoryId === selectedId) return true
                              const prodCat = categories.find((c) => c.id === p.categoryId)
                              return prodCat?.parentId === selectedId
                            })
                            .map((p) => (
                              <option key={p.id} value={p.slug}>
                                {p.name}
                              </option>
                            ))}
                        </select>
                      </label>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingOfferBanner || uploadingImage}
                      className={`${DARK_BTN} bg-brand px-6 hover:bg-navy`}
                    >
                      {savingOfferBanner ? 'Saving Offer Banner...' : 'Save Offer Banner'}
                    </button>
                  </div>
                </form>
              </div>
            )
          })()}

          {/* TAB 3: ORDERS */}
          {tab === 'orders' && (
            <div className="space-y-4">
              {/* Orders Overview Boxes */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="border border-slate-200 border-t-2 border-t-brand bg-white p-4">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Total Orders
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-ink">
                    {stats.totalOrders}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    {stats.paidCount} paid · {stats.pendingPaymentCount} pending
                  </p>
                </div>
                <div className="border border-slate-200 border-t-2 border-t-amber-500 bg-white p-4">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Open / Processing
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-ink">
                    {stats.openOrders}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">Confirmed or packing</p>
                </div>
                <div className="border border-slate-200 border-t-2 border-t-emerald-600 bg-white p-4">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Shipped &amp; Delivered
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-ink">
                    {orders.filter((o) => ['shipped', 'delivered'].includes(o.orderStatus)).length}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">Fulfilled orders</p>
                </div>
                <div className="border border-slate-200 border-t-2 border-t-navy bg-white p-4">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Paid Revenue
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-ink">
                    {money(stats.revenue)}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    Pending: {money(stats.pendingRevenue)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-white p-4">
                <input
                  type="search"
                  value={orderQuery}
                  onChange={(e) => setOrderQuery(e.target.value)}
                  placeholder="Search order #, customer name, email or phone..."
                  className="min-h-10 w-full border border-slate-300 bg-[#f8fafc] px-3 text-sm sm:max-w-xs"
                />
                <div className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
                  {(
                    [
                      ['all', 'All'],
                      ['confirmed', 'Confirmed'],
                      ['processing', 'Processing'],
                      ['shipped', 'Shipped'],
                      ['delivered', 'Delivered'],
                      ['pending_payment', 'Pending Pay'],
                      ['cancelled', 'Cancelled'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setOrderStatusFilter(key)}
                      className={`min-h-9 shrink-0 px-3 text-xs font-bold ${
                        orderStatusFilter === key
                          ? 'bg-ink text-white'
                          : 'border border-slate-200 bg-white text-neutral-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <p className="border border-slate-200 bg-white p-8 text-center text-sm text-neutral-600">
                  No orders match the current filter.
                </p>
              ) : (
                <div className="space-y-4">
                  {paginatedOrders.map((order) => {
                    const draft = orderDrafts[order.id] || {
                      status: order.orderStatus,
                      paymentStatus: order.paymentStatus,
                      carrier: order.trackingCarrier || '',
                      tracking: order.trackingNumber || '',
                      notify: true,
                    }
                    return (
                      <article key={order.id} className="border border-slate-200 bg-white p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-lg font-bold">
                                {order.orderNumber}
                              </span>
                              <span className="bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase">
                                {order.checkoutType}
                              </span>
                              <span
                                className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  order.paymentStatus === 'paid'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                Pay: {order.paymentStatus}
                              </span>
                              <span
                                className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  ORDER_STATUS_STYLE[order.orderStatus]
                                }`}
                              >
                                {order.orderStatus.replace('_', ' ')}
                              </span>
                            </div>
                            <p className="mt-1.5 text-sm font-semibold">{order.customerName}</p>
                            <p className="text-xs text-neutral-600">
                              {order.customerEmail} · {order.customerPhone}
                            </p>
                            <p className="text-xs text-neutral-500">
                              {order.shippingLine1}
                              {order.shippingLine2 ? `, ${order.shippingLine2}` : ''},{' '}
                              {order.shippingCity}, {order.shippingState} {order.shippingPostalCode}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-display text-2xl font-bold">
                              {formatMoney(
                                order.totalAmount,
                                order.currencyCode,
                                order.currencyCode === 'USD' ? '$' : '₹'
                              )}
                            </p>
                            <p className="text-xs text-neutral-500">
                              {new Date(order.createdAt).toLocaleString()}
                            </p>
                            {order.razorpayPaymentId && (
                              <p className="mt-1 font-mono text-[11px] text-neutral-500">
                                {order.razorpayPaymentId}
                              </p>
                            )}
                          </div>
                        </div>

                        <ul className="my-3 divide-y divide-slate-100 text-sm">
                          {order.items.map((item) => (
                            <li key={item.id} className="flex items-center justify-between gap-3 py-2">
                              <div className="flex items-center gap-3">
                                <Photo
                                  src={item.imageUrl}
                                  alt={item.productName}
                                  className="size-10 bg-[#f3f4f6] object-contain p-1"
                                />
                                <span>
                                  <strong>{item.brandName}</strong> {item.productName} ×{' '}
                                  {item.quantity}
                                </span>
                              </div>
                              <span className="font-bold">
                                {formatMoney(
                                  item.lineTotal,
                                  order.currencyCode,
                                  order.currencyCode === 'USD' ? '$' : '₹'
                                )}
                              </span>
                            </li>
                          ))}
                        </ul>

                        {order.orderNotes && (
                          <p className="mb-3 border-l-2 border-brand bg-[#f8fafc] px-3 py-2 text-xs text-neutral-700">
                            <strong>Customer Note:</strong> {order.orderNotes}
                          </p>
                        )}

                        <div className="mt-4 grid gap-2.5 border-t border-slate-200 bg-[#f8fafc] p-3.5 sm:grid-cols-2 lg:grid-cols-6">
                          <select
                            value={draft.status}
                            onChange={(e) =>
                              setOrderDrafts((prev) => ({
                                ...prev,
                                [order.id]: {
                                  ...draft,
                                  status: e.target.value as OrderStatus,
                                },
                              }))
                            }
                            className="min-h-10 border border-slate-300 bg-white px-2.5 text-xs font-semibold"
                          >
                            <option value="pending_payment">Pending Payment</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="processing">Processing</option>
                            <option value="shipped">Shipped</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                          <select
                            value={draft.paymentStatus}
                            onChange={(e) =>
                              setOrderDrafts((prev) => ({
                                ...prev,
                                [order.id]: {
                                  ...draft,
                                  paymentStatus: e.target.value as PaymentStatus,
                                },
                              }))
                            }
                            className="min-h-10 border border-slate-300 bg-white px-2.5 text-xs font-semibold"
                          >
                            <option value="pending">Pay: Pending</option>
                            <option value="paid">Pay: Paid</option>
                            <option value="failed">Pay: Failed</option>
                            <option value="refunded">Pay: Refunded</option>
                          </select>
                          <input
                            value={draft.carrier}
                            onChange={(e) =>
                              setOrderDrafts((prev) => ({
                                ...prev,
                                [order.id]: { ...draft, carrier: e.target.value },
                              }))
                            }
                            placeholder="Courier (e.g. Delhivery)"
                            className="min-h-10 border border-slate-300 bg-white px-2.5 text-xs"
                          />
                          <input
                            value={draft.tracking}
                            onChange={(e) =>
                              setOrderDrafts((prev) => ({
                                ...prev,
                                [order.id]: { ...draft, tracking: e.target.value },
                              }))
                            }
                            placeholder="Tracking Number"
                            className="min-h-10 border border-slate-300 bg-white px-2.5 text-xs"
                          />
                          <label className="flex min-h-10 items-center gap-2 px-1 text-xs font-medium">
                            <input
                              type="checkbox"
                              checked={draft.notify}
                              onChange={(e) =>
                                setOrderDrafts((prev) => ({
                                  ...prev,
                                  [order.id]: { ...draft, notify: e.target.checked },
                                }))
                              }
                              className="size-4 accent-brand"
                            />
                            Send Order Update Email
                          </label>
                          <button
                            type="button"
                            disabled={updatingOrderId === order.id}
                            onClick={() => handleUpdateOrder(order)}
                            className="min-h-10 bg-brand px-4 text-xs font-bold text-white hover:bg-navy disabled:opacity-50"
                          >
                            {updatingOrderId === order.id ? 'Updating...' : 'Update Order'}
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}

              {filteredOrders.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-white px-4 py-3 text-xs">
                  <p className="text-neutral-600">
                    Showing{' '}
                    <strong className="text-ink">
                      {(Math.min(orderPage, totalOrderPages) - 1) * ORDERS_PER_PAGE + 1}
                    </strong>
                    –
                    <strong className="text-ink">
                      {Math.min(
                        Math.min(orderPage, totalOrderPages) * ORDERS_PER_PAGE,
                        filteredOrders.length
                      )}
                    </strong>{' '}
                    of <strong className="text-ink">{filteredOrders.length}</strong> orders
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={orderPage <= 1}
                      onClick={() => setOrderPage((p) => Math.max(1, p - 1))}
                      className="min-h-8 border border-slate-300 bg-white px-2.5 font-semibold text-ink hover:border-brand disabled:opacity-40"
                    >
                      Previous
                    </button>
                    {Array.from({ length: totalOrderPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={`ord-page-${pageNum}`}
                        type="button"
                        onClick={() => setOrderPage(pageNum)}
                        className={`min-h-8 min-w-8 border px-2 font-bold ${
                          Math.min(orderPage, totalOrderPages) === pageNum
                            ? 'border-ink bg-ink text-white'
                            : 'border-slate-200 bg-white text-neutral-700 hover:border-brand'
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={orderPage >= totalOrderPages}
                      onClick={() => setOrderPage((p) => Math.min(totalOrderPages, p + 1))}
                      className="min-h-8 border border-slate-300 bg-white px-2.5 font-semibold text-ink hover:border-brand disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3B: RAZORPAY PAYMENTS */}
          {tab === 'payments' && (
            <div className="space-y-5">
              {/* Payment KPI Summary Cards */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                <button
                  type="button"
                  onClick={() => setPaymentFilter('paid')}
                  className={`border border-slate-200 border-t-2 border-t-emerald-600 bg-white p-4 text-left transition-colors hover:bg-[#f8fafc] ${
                    paymentFilter === 'paid' ? 'ring-2 ring-emerald-600' : ''
                  }`}
                >
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Payment Succeeded
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-bold text-emerald-700 sm:text-3xl">
                    {stats.paidCount}
                  </p>
                  <p className="mt-1 text-xs text-neutral-600">
                    {money(stats.revenue)} captured
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentFilter('pending')}
                  className={`border border-slate-200 border-t-2 border-t-amber-500 bg-white p-4 text-left transition-colors hover:bg-[#f8fafc] ${
                    paymentFilter === 'pending' ? 'ring-2 ring-amber-500' : ''
                  }`}
                >
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Pending Payment
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-bold text-amber-700 sm:text-3xl">
                    {stats.pendingPaymentCount}
                  </p>
                  <p className="mt-1 text-xs text-neutral-600">
                    {money(stats.pendingRevenue)} awaiting capture
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentFilter('failed')}
                  className={`border border-slate-200 border-t-2 border-t-red-500 bg-white p-4 text-left transition-colors hover:bg-[#f8fafc] ${
                    paymentFilter === 'failed' ? 'ring-2 ring-red-500' : ''
                  }`}
                >
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Failed / Refunded
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-bold text-ink sm:text-3xl">
                    {stats.failedOrRefundedCount}
                  </p>
                  <p className="mt-1 text-xs text-neutral-600">Review retries &amp; refunds</p>
                </button>

                <div className="border border-slate-200 border-t-2 border-t-brand bg-white p-4">
                  <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
                    Gateway Mode
                  </p>
                  <p className="mt-1.5 font-display text-xl font-bold text-ink sm:text-2xl">
                    {integrations.razorpay ? 'Gateway Live' : 'Sandbox Demo'}
                  </p>
                  <p className="mt-1 text-xs text-neutral-600">
                    {integrations.razorpay
                      ? 'API signature + live verify enabled'
                      : 'Gateway keys pending in .env'}
                  </p>
                </div>
              </div>

              {/* Filters & Search */}
              <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-white p-4">
                <input
                  type="search"
                  value={paymentQuery}
                  onChange={(e) => setPaymentQuery(e.target.value)}
                  placeholder="Search order #, payment/order ID, customer..."
                  className="min-h-10 w-full border border-slate-300 bg-[#f8fafc] px-3 text-sm sm:max-w-sm"
                />
                <div className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
                  {(
                    [
                      ['all', `All (${orders.length})`],
                      ['paid', `Succeeded (${stats.paidCount})`],
                      ['pending', `Pending (${stats.pendingPaymentCount})`],
                      ['failed', 'Failed'],
                      ['refunded', 'Refunded'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPaymentFilter(key)}
                      className={`min-h-9 shrink-0 px-3 text-xs font-bold ${
                        paymentFilter === key
                          ? 'bg-ink text-white'
                          : 'border border-slate-200 bg-white text-neutral-700 hover:border-ink'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Transactions List */}
              {filteredPayments.length === 0 ? (
                <p className="border border-slate-200 bg-white p-8 text-center text-sm text-neutral-600">
                  No transactions match the selected filter.
                </p>
              ) : (
                <>
                  {/* Mobile Card View */}
                  <div className="grid gap-3 md:hidden">
                    {filteredPayments.map((order) => {
                      const isLiveRp =
                        Boolean(order.razorpayOrderId) &&
                        !order.razorpayOrderId?.startsWith('order_demo_')
                      return (
                        <article
                          key={order.id}
                          className="space-y-3 border border-slate-200 bg-white p-4 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                            <div className="min-w-0">
                              <p className="font-display text-base font-bold">{order.orderNumber}</p>
                              <p className="text-[11px] text-neutral-500">
                                {new Date(order.createdAt).toLocaleString()}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-display text-base font-bold">
                                {formatMoney(
                                  order.totalAmount,
                                  order.currencyCode,
                                  order.currencyCode === 'USD' ? '$' : '₹'
                                )}
                              </p>
                              <span
                                className={`mt-1 inline-block px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  order.paymentStatus === 'paid'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : order.paymentStatus === 'pending'
                                      ? 'bg-amber-100 text-amber-900'
                                      : order.paymentStatus === 'failed'
                                        ? 'bg-red-100 text-red-800'
                                        : 'bg-slate-200 text-slate-800'
                                }`}
                              >
                                {order.paymentStatus === 'paid' ? 'Succeeded' : order.paymentStatus}
                              </span>
                            </div>
                          </div>

                          <div className="space-y-1 text-neutral-700">
                            <p className="font-semibold text-ink">{order.customerName}</p>
                            <p className="truncate text-neutral-500">{order.customerEmail}</p>
                            <p className="truncate font-mono text-[11px] text-neutral-600">
                              Order ID: {order.razorpayOrderId || '—'}
                            </p>
                            <p className="truncate font-mono text-[11px] text-neutral-600">
                              Payment ID: {order.razorpayPaymentId || 'Pending'}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {order.paymentStatus !== 'paid' &&
                              integrations.razorpay &&
                              isLiveRp && (
                                <button
                                  type="button"
                                  disabled={syncingPaymentId === order.id}
                                  onClick={() => handlePaymentAction(order, 'verify_razorpay')}
                                  className="min-h-9 flex-1 border border-brand px-2.5 text-[11px] font-bold text-brand hover:bg-brand hover:text-white disabled:opacity-50"
                                >
                                  {syncingPaymentId === order.id
                                    ? 'Checking...'
                                    : 'Verify Payment'}
                                </button>
                              )}
                            {order.paymentStatus !== 'paid' && (
                              <button
                                type="button"
                                disabled={syncingPaymentId === order.id}
                                onClick={() => handlePaymentAction(order, 'mark_paid')}
                                className="min-h-9 flex-1 bg-emerald-700 px-2.5 text-[11px] font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                              >
                                Mark Succeeded
                              </button>
                            )}
                            {order.paymentStatus === 'pending' && (
                              <button
                                type="button"
                                disabled={syncingPaymentId === order.id}
                                onClick={() => handlePaymentAction(order, 'mark_failed')}
                                className="min-h-9 border border-red-200 px-2.5 text-[11px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                              >
                                Mark Failed
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setOrderQuery(order.orderNumber)
                                setOrderStatusFilter('all')
                                setTab('orders')
                              }}
                              className="min-h-9 border border-slate-300 px-3 text-[11px] font-semibold hover:border-ink"
                            >
                              View Order
                            </button>
                          </div>
                        </article>
                      )
                    })}
                  </div>

                  {/* Desktop Table View */}
                  <div className="hidden overflow-x-auto border border-slate-200 bg-white md:block">
                    <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="border-b border-slate-200 bg-[#f8fafc] text-[11px] font-bold tracking-wider text-neutral-600 uppercase">
                      <tr>
                        <th className="px-4 py-3">Order &amp; Date</th>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Transaction IDs</th>
                        <th className="px-4 py-3">Payment Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredPayments.map((order) => {
                        const isLiveRp =
                          Boolean(order.razorpayOrderId) &&
                          !order.razorpayOrderId?.startsWith('order_demo_')
                        return (
                          <tr key={order.id} className="hover:bg-[#f8fafc]">
                            <td className="px-4 py-3 align-top">
                              <p className="font-display font-bold">{order.orderNumber}</p>
                              <p className="text-[11px] text-neutral-500">
                                {new Date(order.createdAt).toLocaleString()}
                              </p>
                              <span className="mt-1 inline-block bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase">
                                {order.paymentProvider === 'razorpay' ? 'Online' : 'Demo'} ·{' '}
                                {order.checkoutType}
                              </span>
                            </td>
                            <td className="px-4 py-3 align-top">
                              <p className="font-semibold">{order.customerName}</p>
                              <p className="text-xs text-neutral-500">{order.customerEmail}</p>
                              <p className="text-xs text-neutral-500">{order.customerPhone}</p>
                            </td>
                            <td className="px-4 py-3 align-top font-bold">
                              {formatMoney(
                                order.totalAmount,
                                order.currencyCode,
                                order.currencyCode === 'USD' ? '$' : '₹'
                              )}
                            </td>
                            <td className="px-4 py-3 align-top font-mono text-[11px] text-neutral-600">
                              <p>
                                Order: {order.razorpayOrderId || <span className="text-neutral-400">—</span>}
                              </p>
                              <p className="mt-0.5">
                                Pay: {order.razorpayPaymentId || <span className="text-neutral-400">Pending</span>}
                              </p>
                            </td>
                            <td className="px-4 py-3 align-top">
                              <span
                                className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  order.paymentStatus === 'paid'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : order.paymentStatus === 'pending'
                                      ? 'bg-amber-100 text-amber-900'
                                      : order.paymentStatus === 'failed'
                                        ? 'bg-red-100 text-red-800'
                                        : 'bg-slate-200 text-slate-800'
                                }`}
                              >
                                {order.paymentStatus === 'paid'
                                  ? 'Succeeded'
                                  : order.paymentStatus}
                              </span>
                              <p className="mt-1 text-[11px] text-neutral-500">
                                Order: {order.orderStatus.replace('_', ' ')}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-right align-top">
                              <div className="inline-flex flex-wrap justify-end gap-1.5">
                                {order.paymentStatus !== 'paid' &&
                                  integrations.razorpay &&
                                  isLiveRp && (
                                    <button
                                      type="button"
                                      disabled={syncingPaymentId === order.id}
                                      onClick={() => handlePaymentAction(order, 'verify_razorpay')}
                                      className="border border-brand px-2.5 py-1 text-[11px] font-bold text-brand hover:bg-brand hover:text-white disabled:opacity-50"
                                    >
                                      {syncingPaymentId === order.id
                                        ? 'Checking...'
                                        : 'Verify Payment'}
                                    </button>
                                  )}
                                {order.paymentStatus !== 'paid' && (
                                  <button
                                    type="button"
                                    disabled={syncingPaymentId === order.id}
                                    onClick={() => handlePaymentAction(order, 'mark_paid')}
                                    className="bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                                  >
                                    Mark Succeeded
                                  </button>
                                )}
                                {order.paymentStatus === 'pending' && (
                                  <button
                                    type="button"
                                    disabled={syncingPaymentId === order.id}
                                    onClick={() => handlePaymentAction(order, 'mark_failed')}
                                    className="border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                                  >
                                    Mark Failed
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOrderQuery(order.orderNumber)
                                    setOrderStatusFilter('all')
                                    setTab('orders')
                                  }}
                                  className="border border-slate-300 px-2.5 py-1 text-[11px] font-semibold hover:border-ink"
                                >
                                  View Order
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 4: CUSTOMERS & EMAIL LOGS */}
          {tab === 'customers' && (
            <div className="space-y-6">
              <section className="border border-slate-200 bg-white p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                  <div>
                    <h2 className="font-display text-xl font-bold">
                      Registered Customers ({registeredCustomers.length})
                    </h2>
                    <p className="text-xs text-neutral-500">
                      Customer accounts registered on the storefront with order history and total spend.
                    </p>
                  </div>
                </div>

                {registeredCustomers.length === 0 ? (
                  <p className="border border-dashed border-slate-200 bg-[#f8fafc] p-8 text-center text-sm text-neutral-600">
                    No registered customers yet.
                  </p>
                ) : (
                  <>
                    {/* Mobile Customers List */}
                    <div className="grid gap-3 md:hidden">
                      {registeredCustomers.map((u) => (
                        <div
                          key={u.id}
                          className="flex flex-col gap-2 border border-slate-200 bg-[#f8fafc] p-3.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-ink">{u.name}</p>
                            <p className="truncate text-neutral-500">{u.email}</p>
                          </div>
                          <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-[11px] text-neutral-600">
                            <span>
                              Orders: <strong>{u.orderCount}</strong>
                            </span>
                            <span>
                              Spent: <strong className="text-ink">{money(u.totalSpent)}</strong>
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Customers Table */}
                    <div className="hidden overflow-x-auto md:block">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="border-b border-slate-200 bg-[#f8fafc] text-[11px] uppercase">
                          <tr>
                            <th className="px-4 py-3">Customer</th>
                            <th className="px-4 py-3">Phone</th>
                            <th className="px-4 py-3">Orders</th>
                            <th className="px-4 py-3">Total Spent</th>
                            <th className="px-4 py-3">Joined</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {registeredCustomers.map((u) => (
                            <tr key={u.id} className="hover:bg-[#f8fafc]">
                              <td className="px-4 py-3">
                                <p className="font-bold text-ink">{u.name}</p>
                                <p className="text-xs text-neutral-500">{u.email}</p>
                              </td>
                              <td className="px-4 py-3 text-xs text-neutral-600">
                                {u.phone || '—'}
                              </td>
                              <td className="px-4 py-3 font-semibold">{u.orderCount}</td>
                              <td className="px-4 py-3 font-bold text-ink">
                                {money(u.totalSpent)}
                              </td>
                              <td className="px-4 py-3 text-xs text-neutral-500">
                                {new Date(u.createdAt).toLocaleDateString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </section>
            </div>
          )}

          {/* TAB: SHIPPING & WEIGHT SETTINGS */}
          {tab === 'shipping' && (
            <div className="w-full space-y-6">
              <form
                onSubmit={handleSaveSettings}
                className="space-y-6 border border-slate-200 bg-white p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <h2 className="font-display text-xl font-bold">Shipping &amp; Weight Pricing</h2>
                    <p className="text-xs text-neutral-500">
                      Configure weight-based delivery charges (base weight + per additional kg) and non-weight shipping rules.
                    </p>
                  </div>
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="min-h-10 bg-brand px-5 text-xs font-bold text-white hover:bg-navy disabled:opacity-50"
                  >
                    {savingSettings ? 'Saving...' : 'Save Shipping Settings'}
                  </button>
                </div>

                {/* Weight-Based Shipping Section */}
                <div className="space-y-4 border border-slate-200 bg-[#f8fafc] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-ink">Weight-Based Shipping Rate</h3>
                      <p className="text-xs text-neutral-500">
                        Set the base charge up to a weight limit (e.g. 1 kg) and the extra charge for every additional kg.
                      </p>
                    </div>
                    <select
                      value={settings.weightPricingMode}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          weightPricingMode: e.target.value as WeightPricingMode,
                        })
                      }
                      className="min-h-9 border border-slate-300 bg-white px-3 text-xs font-semibold"
                    >
                      <option value="per_kg">Up to Base KG + Per Additional KG (Recommended)</option>
                      <option value="slabs">Custom Weight Slabs</option>
                    </select>
                  </div>

                  {settings.weightPricingMode === 'per_kg' ? (
                    <div className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-3">
                        <label className="block text-sm">
                          <span className="mb-1 block font-semibold">Base Weight Limit (kg)</span>
                          <input
                            type="number"
                            min={0.1}
                            step="0.1"
                            value={Number((settings.weightBaseGrams / 1000).toFixed(2))}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                weightBaseGrams: Math.max(
                                  100,
                                  Math.round(Number(e.target.value || 1) * 1000)
                                ),
                              })
                            }
                            className="min-h-10 w-full border border-slate-300 bg-white px-3"
                          />
                          <span className="mt-1 block text-[11px] text-neutral-500">
                            e.g. 1 = Up to 1 kg ({settings.weightBaseGrams} g)
                          </span>
                        </label>
                        <label className="block text-sm">
                          <span className="mb-1 block font-semibold">
                            Base Price up to {Number((settings.weightBaseGrams / 1000).toFixed(2))} kg ({settings.currencySymbol})
                          </span>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={settings.weightBaseCharge}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                weightBaseCharge: Number(e.target.value),
                              })
                            }
                            className="min-h-10 w-full border border-slate-300 bg-white px-3"
                          />
                        </label>
                        <label className="block text-sm">
                          <span className="mb-1 block font-semibold">
                            Additional Every 1 kg Price ({settings.currencySymbol})
                          </span>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={settings.weightAdditionalKgCharge}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                weightAdditionalKgCharge: Number(e.target.value),
                              })
                            }
                            className="min-h-10 w-full border border-slate-300 bg-white px-3"
                          />
                        </label>
                      </div>

                      {/* Live Weight Breakdown & Test Calculator */}
                      <div className="grid gap-4 border border-slate-200 bg-white p-4 sm:grid-cols-2">
                        <div className="text-xs text-neutral-600">
                          <p className="mb-2 font-bold text-ink">Rate Schedule Preview</p>
                          <ul className="space-y-1">
                            {[1, 2, 3, 4].map((kg) => {
                              const grams = kg * 1000
                              const { weightShippingFee } = calculateWeightChargeForGrams(grams, settings)
                              const baseKg = Number((settings.weightBaseGrams / 1000).toFixed(2))
                              return (
                                <li key={kg} className="flex justify-between border-b border-slate-100 pb-1">
                                  <span>
                                    {kg === 1 ? `Up to ${baseKg} kg` : `Up to ${baseKg + (kg - 1)} kg`}
                                  </span>
                                  <strong className="text-ink">{money(weightShippingFee)}</strong>
                                </li>
                              )
                            })}
                          </ul>
                        </div>
                        <div className="space-y-2 border-t border-slate-100 pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
                          <p className="text-xs font-bold text-ink">Test Weight Delivery Calculator</p>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={0.1}
                              step="0.1"
                              value={testWeightKg}
                              onChange={(e) => setTestWeightKg(e.target.value)}
                              className="min-h-9 w-28 border border-slate-300 px-2.5 text-xs"
                            />
                            <span className="text-xs font-semibold text-neutral-600">kg</span>
                            <span className="ml-auto text-sm font-bold text-brand">
                              {money(
                                calculateWeightChargeForGrams(
                                  Math.max(0, Number(testWeightKg || 0) * 1000),
                                  settings
                                ).weightShippingFee
                              )}
                            </span>
                          </div>
                          <p className="text-[11px] text-neutral-500">
                            Cart &amp; Checkout automatically sum all weight-based product quantities and apply this rate.
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="border border-slate-200 bg-[#f8fafc] p-4">
                    <p className="text-xs font-bold tracking-wider text-ink uppercase">
                      Linked Product (&ldquo;Shop Now&rdquo; Button)
                    </p>
                    <p className="mt-0.5 text-[11px] text-neutral-500">
                      Filter by category and select the product that the Offer Banner&apos;s
                      &ldquo;Shop Now&rdquo; button opens. Leave blank to link to all products.
                    </p>
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      <label className="block text-xs">
                        <span className="mb-1 block font-semibold">Category</span>
                        <select
                          value={offerCategoryFilter}
                          onChange={(e) => setOfferCategoryFilter(e.target.value)}
                          className="min-h-10 w-full border border-slate-300 bg-white px-3 text-xs"
                        >
                          <option value="">All Categories</option>
                          {categories
                            .filter((cat) => !cat.parentId)
                            .map((cat) => (
                              <option key={cat.id} value={String(cat.id)}>
                                {cat.name}
                              </option>
                            ))}
                        </select>
                      </label>
                      <label className="block text-xs">
                        <span className="mb-1 block font-semibold">Product</span>
                        <select
                          value={settings.offerProductSlug ?? ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              offerProductSlug: e.target.value || null,
                            })
                          }
                          className="min-h-10 w-full border border-slate-300 bg-white px-3 text-xs"
                        >
                          <option value="">All Products (/shop)</option>
                          {products
                            .filter((p) => {
                              if (!offerCategoryFilter) return true
                              const selectedId = Number(offerCategoryFilter)
                              if (p.categoryId === selectedId) return true
                              const prodCat = categories.find((c) => c.id === p.categoryId)
                              return prodCat?.parentId === selectedId
                            })
                            .map((p) => (
                              <option key={p.id} value={p.slug}>
                                {p.name}
                              </option>
                            ))}
                        </select>
                      </label>
                    </div>
                  </div>

                  <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            setSettings({
                              ...settings,
                              weightShippingSlabs: [
                                ...settings.weightShippingSlabs,
                                {
                                  id: `slab-${Date.now().toString(36)}`,
                                  label: 'Custom Slab',
                                  minGrams: 0,
                                  maxGrams: null,
                                  charge: 149,
                                },
                              ],
                            })
                          }
                          className="border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-ink hover:border-brand hover:text-brand"
                        >
                          + Add Slab
                        </button>
                      </div>
                      <div className="space-y-2">
                        {settings.weightShippingSlabs.map((slab, idx) => (
                          <div
                            key={slab.id}
                            className="grid grid-cols-2 gap-2 border border-slate-200 bg-white p-2.5 sm:grid-cols-5 sm:items-end"
                          >
                            <label className="col-span-2 block text-xs sm:col-span-1">
                              <span className="mb-1 block font-semibold">Label</span>
                              <input
                                value={slab.label}
                                onChange={(e) => {
                                  const next = [...settings.weightShippingSlabs]
                                  next[idx] = { ...slab, label: e.target.value }
                                  setSettings({ ...settings, weightShippingSlabs: next })
                                }}
                                className="min-h-9 w-full border border-slate-300 px-2 text-xs"
                              />
                            </label>
                            <label className="block text-xs">
                              <span className="mb-1 block font-semibold">Min (g)</span>
                              <input
                                type="number"
                                min={0}
                                value={slab.minGrams}
                                onChange={(e) => {
                                  const next = [...settings.weightShippingSlabs]
                                  next[idx] = { ...slab, minGrams: Number(e.target.value) }
                                  setSettings({ ...settings, weightShippingSlabs: next })
                                }}
                                className="min-h-9 w-full border border-slate-300 px-2 text-xs"
                              />
                            </label>
                            <label className="block text-xs">
                              <span className="mb-1 block font-semibold">Max (g, blank = ∞)</span>
                              <input
                                type="number"
                                min={0}
                                value={slab.maxGrams ?? ''}
                                placeholder="∞"
                                onChange={(e) => {
                                  const next = [...settings.weightShippingSlabs]
                                  next[idx] = {
                                    ...slab,
                                    maxGrams: e.target.value === '' ? null : Number(e.target.value),
                                  }
                                  setSettings({ ...settings, weightShippingSlabs: next })
                                }}
                                className="min-h-9 w-full border border-slate-300 px-2 text-xs"
                              />
                            </label>
                            <label className="block text-xs">
                              <span className="mb-1 block font-semibold">
                                Charge ({settings.currencySymbol})
                              </span>
                              <input
                                type="number"
                                min={0}
                                step="0.01"
                                value={slab.charge}
                                onChange={(e) => {
                                  const next = [...settings.weightShippingSlabs]
                                  next[idx] = { ...slab, charge: Number(e.target.value) }
                                  setSettings({ ...settings, weightShippingSlabs: next })
                                }}
                                className="min-h-9 w-full border border-slate-300 px-2 text-xs"
                              />
                            </label>
                            <button
                              type="button"
                              disabled={settings.weightShippingSlabs.length <= 1}
                              onClick={() =>
                                setSettings({
                                  ...settings,
                                  weightShippingSlabs: settings.weightShippingSlabs.filter(
                                    (s) => s.id !== slab.id
                                  ),
                                })
                              }
                              className="min-h-9 border border-red-200 px-2 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-40"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Non-Weight-Based Shipping Section */}
                <div className="space-y-4 border border-slate-200 bg-[#f8fafc] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-ink">Non-Weight-Based Shipping</h3>
                      <p className="text-xs text-neutral-500">
                        Fixed shipping charge for non-weight products; free when eligible cart subtotal reaches threshold.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={settings.nonWeightShippingEnabled}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            nonWeightShippingEnabled: e.target.checked,
                          })
                        }
                      />
                      Enable Non-Weight Shipping
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm">
                      <span className="mb-1 block font-semibold">
                        Fixed Shipping Charge ({settings.currencySymbol})
                      </span>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        disabled={!settings.nonWeightShippingEnabled}
                        value={settings.nonWeightFixedCharge}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            nonWeightFixedCharge: Number(e.target.value),
                          })
                        }
                        className="min-h-10 w-full border border-slate-300 bg-white px-3 disabled:bg-slate-100"
                      />
                    </label>
                    <label className="block text-sm">
                      <span className="mb-1 block font-semibold">
                        Free Shipping Threshold ({settings.currencySymbol})
                      </span>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        disabled={!settings.nonWeightShippingEnabled}
                        value={settings.nonWeightFreeShippingThreshold}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            nonWeightFreeShippingThreshold: Number(e.target.value),
                          })
                        }
                        className="min-h-10 w-full border border-slate-300 bg-white px-3 disabled:bg-slate-100"
                      />
                    </label>
                  </div>

                  <div className="border border-slate-200 bg-white p-3 text-xs text-neutral-600">
                    <p className="font-semibold text-ink">Policy Preview:</p>
                    <p className="mt-1">
                      Below {settings.currencySymbol}
                      {settings.nonWeightFreeShippingThreshold}:{' '}
                      <strong>
                        {settings.nonWeightShippingEnabled
                          ? `${settings.currencySymbol}${settings.nonWeightFixedCharge}`
                          : 'FREE (Disabled)'}
                      </strong>{' '}
                      · {settings.currencySymbol}
                      {settings.nonWeightFreeShippingThreshold} or above: <strong>FREE</strong>
                    </p>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* TAB 5: SETTINGS & TAXONOMY */}
          {tab === 'settings' && (
            <div className="w-full">
              <form
                onSubmit={handleSaveSettings}
                className="space-y-6 border border-slate-200 bg-white p-6"
              >
                <div className="border-b border-slate-200 pb-3">
                  <h2 className="font-display text-xl font-bold">Storefront &amp; Currency Settings</h2>
                  <p className="text-xs text-neutral-500">
                    Configure store identity, currency, support contact, and storefront copy.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm">
                    <span className="mb-1 block font-semibold">Store Name</span>
                    <input
                      value={settings.storeName}
                      onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                      className="min-h-10 w-full border border-slate-300 px-3"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block font-semibold">Currency</span>
                    <select
                      value={settings.currencyCode}
                      onChange={(e) => {
                        const code = e.target.value === 'USD' ? 'USD' : 'INR'
                        setSettings({
                          ...settings,
                          currencyCode: code,
                          currencySymbol: code === 'USD' ? '$' : '₹',
                        })
                      }}
                      className="min-h-10 w-full border border-slate-300 bg-white px-3"
                    >
                      <option value="INR">INR (₹) — India</option>
                      <option value="USD">USD ($) — International</option>
                    </select>
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm">
                    <span className="mb-1 block font-semibold">Free Shipping Threshold</span>
                    <input
                      type="number"
                      value={settings.freeShippingThreshold}
                      onChange={(e) =>
                        setSettings({ ...settings, freeShippingThreshold: Number(e.target.value) })
                      }
                      className="min-h-10 w-full border border-slate-300 px-3"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block font-semibold">Standard Shipping Fee</span>
                    <input
                      type="number"
                      value={settings.shippingFee}
                      onChange={(e) =>
                        setSettings({ ...settings, shippingFee: Number(e.target.value) })
                      }
                      className="min-h-10 w-full border border-slate-300 px-3"
                    />
                  </label>
                </div>

                <label className="block text-sm">
                  <span className="mb-1 block font-semibold">Store Tagline</span>
                  <input
                    value={settings.tagline}
                    onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                    className="min-h-10 w-full border border-slate-300 px-3"
                  />
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm">
                    <span className="mb-1 block font-semibold">Support Email</span>
                    <input
                      type="email"
                      value={settings.supportEmail}
                      onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                      className="min-h-10 w-full border border-slate-300 px-3"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block font-semibold">Dispatch Hours</span>
                    <input
                      value={settings.dispatchHours}
                      onChange={(e) => setSettings({ ...settings, dispatchHours: e.target.value })}
                      className="min-h-10 w-full border border-slate-300 px-3"
                    />
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm">
                    <span className="mb-1 block font-semibold">Top Header Badge</span>
                    <input
                      value={settings.headerBadgeText}
                      onChange={(e) =>
                        setSettings({ ...settings, headerBadgeText: e.target.value })
                      }
                      className="min-h-10 w-full border border-slate-300 px-3"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block font-semibold">Footer Bottom Badge</span>
                    <input
                      value={settings.footerBadgeText}
                      onChange={(e) =>
                        setSettings({ ...settings, footerBadgeText: e.target.value })
                      }
                      className="min-h-10 w-full border border-slate-300 px-3"
                    />
                  </label>
                </div>

                {/* Separate About Page Section */}
                <div className="space-y-4 border-t border-slate-200 pt-5">
                  <div>
                    <h3 className="font-display text-lg font-bold text-ink">About Page</h3>
                    <p className="text-xs text-neutral-500">
                      Manage the story text and featured image displayed on your storefront&apos;s About page.
                    </p>
                  </div>

                  <label className="block text-sm">
                    <span className="mb-1 block font-semibold">About Page Story Copy</span>
                    <textarea
                      rows={4}
                      value={settings.aboutText}
                      onChange={(e) => setSettings({ ...settings, aboutText: e.target.value })}
                      className="w-full border border-slate-300 p-3"
                    />
                  </label>

                  <div className="space-y-3 border border-slate-200 bg-[#f8fafc] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-ink">About Page Image</p>
                        <p className="text-xs text-neutral-600">
                          Displayed on the About Moto Master page alongside your store story.
                        </p>
                      </div>
                      {settings.aboutImageUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setSettings((prev) => ({ ...prev, aboutImageUrl: null }))
                            void persistBannerPatch(
                              { aboutImageUrl: null },
                              'About page image cleared.'
                            )
                          }}
                          className="border border-red-200 bg-white px-2.5 py-1 text-xs font-bold text-red-600 hover:bg-red-50"
                        >
                          Remove Image
                        </button>
                      )}
                    </div>

                    {settings.aboutImageUrl && (
                      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white p-2">
                        <img
                          src={settings.aboutImageUrl}
                          alt="About page preview"
                          className="h-44 w-full rounded object-cover"
                        />
                      </div>
                    )}

                    <ImageDropzone
                      label="Drag & drop About Page image"
                      hint="Compressed to WebP and uploaded automatically"
                      disabled={uploadingImage || savingSettings}
                      onFiles={(files) => {
                        if (files[0]) {
                          void handleCloudinaryUpload(files[0], 'motomaster/about', (url) => {
                            setSettings((prev) => ({ ...prev, aboutImageUrl: url }))
                            void persistBannerPatch(
                              { aboutImageUrl: url },
                              'About page image uploaded and saved.'
                            )
                          })
                        }
                      }}
                    />

                    <label className="block text-xs">
                      <span className="mb-1 block font-semibold">About Image URL</span>
                      <input
                        value={settings.aboutImageUrl ?? ''}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            aboutImageUrl: e.target.value || null,
                          })
                        }
                        placeholder="Enter image URL"
                        className="min-h-9 w-full border border-slate-300 bg-white px-3 font-mono text-[11px]"
                      />
                    </label>
                  </div>
                </div>

                {/* Footer Address & Social Media Links */}
                <div className="space-y-4 border-t border-slate-200 pt-5">
                  <div>
                    <h3 className="font-display text-lg font-bold text-ink">
                      Footer Address &amp; Social Media
                    </h3>
                    <p className="text-xs text-neutral-500">
                      Enter your store address and social media links to display in the storefront footer. Leave any field blank to hide it.
                    </p>
                  </div>

                  <label className="block text-sm">
                    <span className="mb-1 block font-semibold">Store Address</span>
                    <textarea
                      rows={2}
                      value={settings.storeAddress ?? ''}
                      onChange={(e) => setSettings({ ...settings, storeAddress: e.target.value })}
                      placeholder="Enter store address..."
                      className="w-full border border-slate-300 p-3 text-sm"
                    />
                  </label>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm">
                      <span className="mb-1 block font-semibold">Instagram URL</span>
                      <input
                        type="url"
                        value={settings.socialLinks?.instagram ?? ''}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            socialLinks: {
                              ...(settings.socialLinks ?? {
                                instagram: '',
                                facebook: '',
                                youtube: '',
                                whatsapp: '',
                              }),
                              instagram: e.target.value,
                            },
                          })
                        }
                        placeholder="https://instagram.com/..."
                        className="min-h-10 w-full border border-slate-300 px-3"
                      />
                    </label>
                    <label className="block text-sm">
                      <span className="mb-1 block font-semibold">Facebook URL</span>
                      <input
                        type="url"
                        value={settings.socialLinks?.facebook ?? ''}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            socialLinks: {
                              ...(settings.socialLinks ?? {
                                instagram: '',
                                facebook: '',
                                youtube: '',
                                whatsapp: '',
                              }),
                              facebook: e.target.value,
                            },
                          })
                        }
                        placeholder="https://facebook.com/..."
                        className="min-h-10 w-full border border-slate-300 px-3"
                      />
                    </label>
                    <label className="block text-sm">
                      <span className="mb-1 block font-semibold">YouTube URL</span>
                      <input
                        type="url"
                        value={settings.socialLinks?.youtube ?? ''}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            socialLinks: {
                              ...(settings.socialLinks ?? {
                                instagram: '',
                                facebook: '',
                                youtube: '',
                                whatsapp: '',
                              }),
                              youtube: e.target.value,
                            },
                          })
                        }
                        placeholder="https://youtube.com/..."
                        className="min-h-10 w-full border border-slate-300 px-3"
                      />
                    </label>
                    <label className="block text-sm">
                      <span className="mb-1 block font-semibold">WhatsApp URL</span>
                      <input
                        type="url"
                        value={settings.socialLinks?.whatsapp ?? ''}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            socialLinks: {
                              ...(settings.socialLinks ?? {
                                instagram: '',
                                facebook: '',
                                youtube: '',
                                whatsapp: '',
                              }),
                              whatsapp: e.target.value,
                            },
                          })
                        }
                        placeholder="https://wa.me/..."
                        className="min-h-10 w-full border border-slate-300 px-3"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-[#f8fafc] p-4 text-sm">
                  <div>
                    <p className="font-semibold text-ink">
                      Hero &amp; Offer Banners + Website Logo
                    </p>
                    <p className="text-xs text-neutral-600">
                      The Moto Master Car Care logo is bundled statically for Vercel reliability.
                      Manage Hero &amp; Offer banner images in the dedicated Banners tab.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('banners')}
                    className="min-h-10 border border-brand bg-white px-4 text-xs font-bold text-brand hover:bg-brand hover:text-white"
                  >
                    Open Hero &amp; Offer Banners →
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className={`${DARK_BTN} bg-brand hover:bg-navy`}
                >
                  {savingSettings ? 'Saving...' : 'Save Store Settings'}
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Category Delete Options Modal (when products are assigned) */}
      {categoryDeleteModal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4">
          <div className="w-full max-w-md border border-slate-300 bg-white p-6 shadow-2xl">
            <p className="text-[11px] font-bold tracking-widest text-brand uppercase">
              Remove Category
            </p>
            <h2 className="mt-1 font-display text-xl font-bold">
              Delete &ldquo;{categoryDeleteModal.category.name}&rdquo;?
            </h2>
            <p className="mt-2 text-sm text-neutral-600">
              There {categoryDeleteModal.linkedCount === 1 ? 'is' : 'are'}{' '}
              <strong>{categoryDeleteModal.linkedCount}</strong>{' '}
              {categoryDeleteModal.linkedCount === 1 ? 'product' : 'products'} currently assigned to
              this category. Choose how you want to remove it:
            </p>

            {categories.filter((c) => c.id !== categoryDeleteModal.category.id).length > 0 && (
              <div className="mt-4 space-y-2 border border-slate-200 bg-[#f8fafc] p-3.5">
                <label className="block text-xs font-semibold text-neutral-700">
                  Move {categoryDeleteModal.linkedCount} product(s) to another category &amp; delete:
                </label>
                <select
                  value={categoryDeleteModal.reassignToId ?? ''}
                  onChange={(e) =>
                    setCategoryDeleteModal({
                      ...categoryDeleteModal,
                      reassignToId: Number(e.target.value),
                    })
                  }
                  className="min-h-10 w-full border border-slate-300 bg-white px-3 text-sm"
                >
                  {categories
                    .filter((c) => c.id !== categoryDeleteModal.category.id)
                    .map((other) => (
                      <option key={other.id} value={other.id}>
                        {other.name}
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  disabled={
                    deletingCategoryId === categoryDeleteModal.category.id ||
                    !categoryDeleteModal.reassignToId
                  }
                  onClick={() =>
                    void executeDeleteCategory(categoryDeleteModal.category, {
                      reassignTo: categoryDeleteModal.reassignToId,
                    })
                  }
                  className="min-h-10 w-full bg-brand px-4 text-xs font-bold text-white hover:bg-navy disabled:opacity-50"
                >
                  {deletingCategoryId === categoryDeleteModal.category.id
                    ? 'Moving & Deleting...'
                    : 'Move Products & Delete Category'}
                </button>
              </div>
            )}

            <div className="mt-3 space-y-2 border border-red-200 bg-red-50/50 p-3.5">
              <p className="text-xs text-red-900">
                Or permanently delete this category along with its {categoryDeleteModal.linkedCount}{' '}
                product(s) and unused images:
              </p>
              <button
                type="button"
                disabled={deletingCategoryId === categoryDeleteModal.category.id}
                onClick={() =>
                  void executeDeleteCategory(categoryDeleteModal.category, { cascade: true })
                }
                className="min-h-10 w-full bg-red-700 px-4 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-50"
              >
                {deletingCategoryId === categoryDeleteModal.category.id
                  ? 'Deleting...'
                  : `Delete Category & ${categoryDeleteModal.linkedCount} Product(s)`}
              </button>
            </div>

            <button
              type="button"
              disabled={deletingCategoryId === categoryDeleteModal.category.id}
              onClick={() => setCategoryDeleteModal(null)}
              className="mt-3 min-h-10 w-full border border-slate-300 text-xs font-semibold hover:border-ink"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Product Create / Edit Slide-Over Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 p-3 sm:p-6">
          <div className="mx-auto my-4 max-w-2xl border border-slate-300 bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <p className="text-[11px] font-bold tracking-widest text-brand uppercase">
                  Product Editor
                </p>
                <h2 className="font-display text-2xl font-bold">
                  {editingProduct.id ? 'Edit Product' : 'Add New Product'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('')
                  setEditingProduct(null)
                }}
                className="grid size-10 place-items-center hover:bg-neutral-100"
              >
                <Icon name="close" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-4 space-y-4 text-sm">
              {errorMsg && (
                <div
                  role="alert"
                  className="border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800"
                >
                  {errorMsg}
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block font-semibold">Product Name *</span>
                  <input
                    required
                    value={editingProduct.name}
                    onChange={(e) => {
                      const nextName = e.target.value
                      setEditingProduct({
                        ...editingProduct,
                        name: nextName,
                        sku:
                          !editingProduct.id && !skuManual
                            ? generateAutoSku(
                                nextName,
                                editingProduct.brandId,
                                editingProduct.packCount,
                                editingProduct.volumeLabel,
                                brands
                              )
                            : editingProduct.sku,
                      })
                    }}
                    className="min-h-10 w-full border border-slate-300 px-3"
                  />
                </label>
                <div className="block">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-semibold">SKU (Auto-generated) *</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSkuManual(false)
                        setEditingProduct({
                          ...editingProduct,
                          sku: generateAutoSku(
                            editingProduct.name,
                            editingProduct.brandId,
                            editingProduct.packCount,
                            editingProduct.volumeLabel,
                            brands
                          ),
                        })
                      }}
                      className="text-[11px] font-bold text-brand hover:underline"
                    >
                      Regenerate
                    </button>
                  </div>
                  <input
                    required
                    value={editingProduct.sku}
                    onChange={(e) => {
                      setSkuManual(true)
                      setEditingProduct({ ...editingProduct, sku: e.target.value })
                    }}
                    className="min-h-10 w-full border border-slate-300 px-3 font-mono text-xs"
                  />
                </div>
              </div>

              <label className="block">
                <span className="mb-1 block font-semibold">Subtitle *</span>
                <input
                  required
                  value={editingProduct.subtitle}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, subtitle: e.target.value })
                  }
                  className="min-h-10 w-full border border-slate-300 px-3"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block font-semibold">Brand *</span>
                  <select
                    value={editingProduct.brandId}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, brandId: Number(e.target.value) })
                    }
                    className="min-h-10 w-full border border-slate-300 bg-white px-3 text-sm"
                  >
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block font-semibold">Volume / Pack Label</span>
                  <input
                    value={editingProduct.volumeLabel}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, volumeLabel: e.target.value })
                    }
                    className="min-h-10 w-full border border-slate-300 px-3 text-sm"
                  />
                </label>
              </div>

              {(() => {
                const mainCategories = categories.filter((c) => c.parentId === null)
                const activeCat = editingProduct.categoryId
                  ? categories.find((c) => c.id === editingProduct.categoryId) ?? null
                  : null
                const selectedMainId = activeCat
                  ? activeCat.parentId ?? activeCat.id
                  : ''
                const selectedSubId =
                  activeCat && activeCat.parentId !== null ? activeCat.id : ''
                const availableSubs = selectedMainId
                  ? categories.filter((c) => c.parentId === selectedMainId)
                  : []

                return (
                  <div className="grid gap-4 border border-slate-200 bg-[#f8fafc] p-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1 block font-semibold">Main Category</span>
                      <select
                        value={selectedMainId}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            categoryId: e.target.value ? Number(e.target.value) : '',
                          })
                        }
                        className="min-h-10 w-full border border-slate-300 bg-white px-3 text-sm"
                      >
                        <option value="">Uncategorized</option>
                        {mainCategories.map((main) => (
                          <option key={main.id} value={main.id}>
                            {main.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1 block font-semibold">Subcategory</span>
                      <select
                        disabled={!selectedMainId || availableSubs.length === 0}
                        value={selectedSubId}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            categoryId: e.target.value
                              ? Number(e.target.value)
                              : selectedMainId,
                          })
                        }
                        className="min-h-10 w-full border border-slate-300 bg-white px-3 text-sm disabled:bg-slate-100 disabled:text-neutral-400"
                      >
                        <option value="">
                          {!selectedMainId
                            ? 'Select Main Category first'
                            : availableSubs.length === 0
                              ? 'No subcategories'
                              : 'None (Main Category only)'}
                        </option>
                        {availableSubs.map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )
              })()}

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1 block font-semibold">
                    Price ({settings.currencySymbol}) *
                  </span>
                  <input
                    required
                    type="number"
                    step="0.01"
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, price: e.target.value })
                    }
                    className="min-h-10 w-full border border-slate-300 px-3"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block font-semibold">MRP / Compare</span>
                  <input
                    type="number"
                    step="0.01"
                    value={editingProduct.compareAtPrice}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, compareAtPrice: e.target.value })
                    }
                    className="min-h-10 w-full border border-slate-300 px-3"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block font-semibold">Stock Qty *</span>
                  <input
                    required
                    type="number"
                    value={editingProduct.stockQty}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, stockQty: e.target.value })
                    }
                    className="min-h-10 w-full border border-slate-300 px-3"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block font-semibold">Pack Count (2=Duo)</span>
                  <input
                    type="number"
                    value={editingProduct.packCount}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, packCount: e.target.value })
                    }
                    placeholder="Empty = 1"
                    className="min-h-10 w-full border border-slate-300 px-3"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block font-semibold">Cut Level (0–10)</span>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={editingProduct.cutLevel}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, cutLevel: e.target.value })
                    }
                    className="min-h-10 w-full border border-slate-300 px-3"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block font-semibold">Gloss Level (0–10)</span>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={editingProduct.glossLevel}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, glossLevel: e.target.value })
                    }
                    className="min-h-10 w-full border border-slate-300 px-3"
                  />
                </label>
              </div>

              {/* Shipping Type & Weight Configuration */}
              <div className="space-y-3 border border-slate-200 bg-[#f8fafc] p-4">
                <div>
                  <p className="text-xs font-bold tracking-wider text-ink uppercase">
                    Shipping Configuration
                  </p>
                  <p className="text-[11px] text-neutral-500">
                    Choose whether shipping for this product is calculated by weight or flat non-weight rules.
                  </p>
                </div>
                <div
                  className={`grid gap-4 sm:items-end ${
                    editingProduct.shippingType === 'weight_based'
                      ? 'sm:grid-cols-[1.4fr_1fr_0.9fr]'
                      : 'sm:grid-cols-[minmax(240px,1fr)_1.2fr]'
                  }`}
                >
                  <label className="block">
                    <span className="mb-1 block font-semibold">Shipping Type *</span>
                    <select
                      value={editingProduct.shippingType}
                      onChange={(e) => {
                        const nextType = e.target.value as ShippingType
                        setEditingProduct({
                          ...editingProduct,
                          shippingType: nextType,
                          weight: nextType === 'non_weight_based' ? '' : editingProduct.weight,
                        })
                      }}
                      className="min-h-10 w-full border border-slate-300 bg-white px-3 text-sm"
                    >
                      <option value="non_weight_based">Non-Weight-Based Shipping</option>
                      <option value="weight_based">Weight-Based Shipping</option>
                    </select>
                  </label>

                  {editingProduct.shippingType === 'weight_based' ? (
                    <>
                      <label className="block">
                        <span className="mb-1 block font-semibold">Product Weight *</span>
                        <input
                          required
                          type="number"
                          min="0.001"
                          step="0.001"
                          placeholder="e.g. 500 or 1.5"
                          value={editingProduct.weight}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, weight: e.target.value })
                          }
                          className="min-h-10 w-full border border-slate-300 bg-white px-3 text-sm"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block font-semibold">Weight Unit *</span>
                        <select
                          value={editingProduct.weightUnit}
                          onChange={(e) =>
                            setEditingProduct({
                              ...editingProduct,
                              weightUnit: e.target.value as WeightUnit,
                            })
                          }
                          className="min-h-10 w-full border border-slate-300 bg-white px-3 text-sm"
                        >
                          <option value="g">Grams (g)</option>
                          <option value="kg">Kilograms (kg)</option>
                        </select>
                      </label>
                    </>
                  ) : (
                    <div className="flex min-h-10 items-center border border-slate-200 bg-white px-3 py-2 text-xs leading-snug text-neutral-600">
                      Product weight is not required. Eligible for non-weight fixed shipping (free above{' '}
                      {settings.currencySymbol}
                      {settings.nonWeightFreeShippingThreshold}).
                    </div>
                  )}
                </div>
              </div>

              {/* Sub-Variants for different ml / Litre sizes */}
              <div className="space-y-3 border border-slate-200 bg-[#f8fafc] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold tracking-wider text-ink uppercase">
                      Size Sub-Variants ({editingProduct.sizeVariants.length}) — ml / Litre
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      Optional: add bottle sizes (250 ml, 500 ml, 1 Litre, 5 Litre) with separate
                      prices &amp; stock.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['250 ml', '500 ml', '1 Litre', '5 Litre', ''].map((preset) => (
                      <button
                        key={preset || 'custom'}
                        type="button"
                        onClick={() => {
                          const label = preset || ''
                          const code = label.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || 'SIZE'
                          const id = `sv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`
                          setEditingProduct({
                            ...editingProduct,
                            sizeVariants: [
                              ...editingProduct.sizeVariants,
                              {
                                id,
                                sizeLabel: label,
                                price: editingProduct.price || '',
                                compareAtPrice: editingProduct.compareAtPrice || '',
                                sku: editingProduct.sku ? `${editingProduct.sku}-${code}` : '',
                                stockQty: editingProduct.stockQty || '25',
                              },
                            ],
                          })
                        }}
                        className="border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-ink transition-colors hover:border-brand hover:text-brand"
                      >
                        + {preset || 'Custom Size'}
                      </button>
                    ))}
                  </div>
                </div>

                {editingProduct.sizeVariants.length > 0 && (
                  <div className="space-y-2.5">
                    {editingProduct.sizeVariants.map((sv, idx) => (
                      <div
                        key={sv.id}
                        className="grid grid-cols-2 gap-2 border border-slate-200 bg-white p-3 sm:grid-cols-6 sm:items-end"
                      >
                        <label className="col-span-2 block text-xs sm:col-span-1">
                          <span className="mb-1 block font-semibold">Size *</span>
                          <input
                            required
                            value={sv.sizeLabel}
                            onChange={(e) => {
                              const next = [...editingProduct.sizeVariants]
                              next[idx] = { ...sv, sizeLabel: e.target.value }
                              setEditingProduct({ ...editingProduct, sizeVariants: next })
                            }}
                            placeholder="500 ml / 1 Ltr"
                            className="min-h-9 w-full border border-slate-300 px-2.5 text-xs"
                          />
                        </label>
                        <label className="block text-xs">
                          <span className="mb-1 block font-semibold">
                            Price ({settings.currencySymbol}) *
                          </span>
                          <input
                            required
                            type="number"
                            step="0.01"
                            value={sv.price}
                            onChange={(e) => {
                              const next = [...editingProduct.sizeVariants]
                              next[idx] = { ...sv, price: e.target.value }
                              setEditingProduct({ ...editingProduct, sizeVariants: next })
                            }}
                            className="min-h-9 w-full border border-slate-300 px-2.5 text-xs"
                          />
                        </label>
                        <label className="block text-xs">
                          <span className="mb-1 block font-semibold">MRP</span>
                          <input
                            type="number"
                            step="0.01"
                            value={sv.compareAtPrice}
                            onChange={(e) => {
                              const next = [...editingProduct.sizeVariants]
                              next[idx] = { ...sv, compareAtPrice: e.target.value }
                              setEditingProduct({ ...editingProduct, sizeVariants: next })
                            }}
                            className="min-h-9 w-full border border-slate-300 px-2.5 text-xs"
                          />
                        </label>
                        <label className="block text-xs">
                          <span className="mb-1 block font-semibold">Stock *</span>
                          <input
                            required
                            type="number"
                            min={0}
                            value={sv.stockQty}
                            onChange={(e) => {
                              const next = [...editingProduct.sizeVariants]
                              next[idx] = { ...sv, stockQty: e.target.value }
                              setEditingProduct({ ...editingProduct, sizeVariants: next })
                            }}
                            className="min-h-9 w-full border border-slate-300 px-2.5 text-xs"
                          />
                        </label>
                        <label className="block text-xs">
                          <span className="mb-1 block font-semibold">Variant SKU</span>
                          <input
                            value={sv.sku}
                            onChange={(e) => {
                              const next = [...editingProduct.sizeVariants]
                              next[idx] = { ...sv, sku: e.target.value }
                              setEditingProduct({ ...editingProduct, sizeVariants: next })
                            }}
                            placeholder="Auto"
                            className="min-h-9 w-full border border-slate-300 px-2.5 font-mono text-[11px]"
                          />
                        </label>
                        <div className="flex items-end">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct({
                                ...editingProduct,
                                sizeVariants: editingProduct.sizeVariants.filter(
                                  (item) => item.id !== sv.id
                                ),
                              })
                            }}
                            className="min-h-9 w-full border border-red-200 px-2 text-xs font-bold text-red-600 hover:bg-red-50"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Cloudinary Drag & Drop Upload + 4-Slot Gallery + Live Preview */}
              {(() => {
                const productImages = getProductImageList(editingProduct)
                const remainingSlots = MAX_PRODUCT_IMAGES - productImages.length
                return (
                  <div className="space-y-3 border border-slate-200 bg-[#f8fafc] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold tracking-wider text-ink uppercase">
                          Product Images ({productImages.length} / {MAX_PRODUCT_IMAGES})
                        </p>
                        <p className="text-[11px] text-neutral-500">
                          Upload up to 4 photos. Image 1 is the Primary cover; all photos appear in
                          the product gallery.
                        </p>
                      </div>
                      <span className="border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-neutral-700">
                        {remainingSlots === 0
                          ? '4 / 4 slots filled'
                          : `${remainingSlots} slot${remainingSlots === 1 ? '' : 's'} left`}
                      </span>
                    </div>

                    <ImageDropzone
                      label={
                        remainingSlots > 0
                          ? `Drag & drop product image(s) (${productImages.length}/${MAX_PRODUCT_IMAGES})`
                          : '4 of 4 product images added'
                      }
                      hint="Drop 1 to 4 photos at once to auto-fill empty slots"
                      multiple
                      disabled={uploadingImage || remainingSlots <= 0}
                      onFiles={(files) => {
                        if (remainingSlots <= 0) {
                          fail(`Maximum ${MAX_PRODUCT_IMAGES} images allowed per product.`)
                          return
                        }
                        const allowed = files.slice(0, remainingSlots)
                        if (files.length > allowed.length) {
                          notify(
                            `Uploading first ${allowed.length} file(s) — maximum ${MAX_PRODUCT_IMAGES} images per product.`
                          )
                        }
                        void (async () => {
                          for (let i = 0; i < allowed.length; i++) {
                            const file = allowed[i]
                            await handleCloudinaryUpload(
                              file,
                              'motomaster/products',
                              appendProductImageUrl
                            )
                          }
                        })()
                      }}
                    />

                    {/* 4 Interactive Image Slots */}
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {Array.from({ length: MAX_PRODUCT_IMAGES }, (_, slotIndex) => {
                        const slotUrl = productImages[slotIndex] || ''
                        const isPrimary = slotIndex === 0 && Boolean(slotUrl)
                        return (
                          <div
                            key={slotIndex}
                            className={`flex flex-col border bg-white p-2 ${
                              isPrimary ? 'border-brand ring-1 ring-brand' : 'border-slate-200'
                            }`}
                          >
                            <div className="mb-1.5 flex items-center justify-between gap-1">
                              <span
                                className={`px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                  isPrimary
                                    ? 'bg-brand text-white'
                                    : 'bg-slate-100 text-neutral-700'
                                }`}
                              >
                                {slotIndex === 0 ? 'Image 1 · Primary' : `Image ${slotIndex + 1}`}
                              </span>
                            </div>

                            {slotUrl ? (
                              <>
                                <div className="relative aspect-square w-full overflow-hidden border border-slate-100 bg-[#f3f4f6] p-1">
                                  <Photo
                                    src={slotUrl}
                                    alt={`Product image ${slotIndex + 1}`}
                                    className="size-full object-contain"
                                  />
                                </div>
                                <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[11px]">
                                  {!isPrimary && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const reordered = [
                                          slotUrl,
                                          ...productImages.filter((u) => u !== slotUrl),
                                        ].slice(0, MAX_PRODUCT_IMAGES)
                                        setEditingProduct({
                                          ...editingProduct,
                                          primaryImageUrl: slotUrl,
                                          galleryUrls: reordered,
                                        })
                                      }}
                                      className="font-semibold text-brand hover:underline"
                                    >
                                      Set Primary
                                    </button>
                                  )}
                                  <label className="cursor-pointer font-semibold text-neutral-700 hover:text-brand hover:underline">
                                    Replace
                                    <input
                                      type="file"
                                      accept="image/*"
                                      disabled={uploadingImage}
                                      className="sr-only"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0]
                                        e.target.value = ''
                                        if (!file) return
                                        void handleCloudinaryUpload(
                                          file,
                                          'motomaster/products',
                                          (newUrl) => {
                                            setEditingProduct((prev) => {
                                              if (!prev) return null
                                              const current = getProductImageList(prev)
                                              const updated = current.filter((u) => u !== newUrl)
                                              const targetIdx = Math.min(slotIndex, updated.length)
                                              if (slotUrl && current[slotIndex] === slotUrl) {
                                                const oldPos = updated.indexOf(slotUrl)
                                                if (oldPos !== -1) updated.splice(oldPos, 1, newUrl)
                                                else updated.splice(targetIdx, 0, newUrl)
                                              } else {
                                                updated.splice(targetIdx, 0, newUrl)
                                              }
                                              const finalList = updated.slice(0, MAX_PRODUCT_IMAGES)
                                              return {
                                                ...prev,
                                                primaryImageUrl: finalList[0] || newUrl,
                                                galleryUrls: finalList,
                                              }
                                            })
                                          }
                                        )
                                      }}
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const remaining = productImages.filter((u) => u !== slotUrl)
                                      setEditingProduct({
                                        ...editingProduct,
                                        primaryImageUrl: remaining[0] || '',
                                        galleryUrls: remaining,
                                      })
                                    }}
                                    className="font-bold text-red-600 hover:underline"
                                  >
                                    Remove
                                  </button>
                                </div>
                              </>
                            ) : (
                              <label
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => {
                                  e.preventDefault()
                                  e.stopPropagation()
                                  if (uploadingImage) return
                                  const file = Array.from(e.dataTransfer.files).find((f) =>
                                    f.type.startsWith('image/')
                                  )
                                  if (!file) return
                                  void handleCloudinaryUpload(
                                    file,
                                    'motomaster/products',
                                    appendProductImageUrl
                                  )
                                }}
                                className={`flex aspect-square w-full cursor-pointer flex-col items-center justify-center gap-1 border border-dashed border-slate-300 bg-[#f8fafc] p-2 text-center transition-colors hover:border-brand hover:bg-blue-50/40 ${
                                  uploadingImage ? 'pointer-events-none opacity-60' : ''
                                }`}
                              >
                                <Icon name="plus" size={18} />
                                <span className="text-[11px] font-semibold text-neutral-700">
                                  Add Image {slotIndex + 1}
                                </span>
                                <span className="text-[10px] text-neutral-500">Drop or click</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  disabled={uploadingImage}
                                  className="sr-only"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0]
                                    e.target.value = ''
                                    if (!file) return
                                    void handleCloudinaryUpload(
                                      file,
                                      'motomaster/products',
                                      appendProductImageUrl
                                    )
                                  }}
                                />
                              </label>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    <div className="grid gap-3 border-t border-slate-200 pt-3 sm:grid-cols-2">
                      <div className="min-w-0 space-y-1">
                        <span className="block text-xs font-semibold">
                          Primary Image URL (Image 1) *
                        </span>
                        <input
                          required
                          value={editingProduct.primaryImageUrl}
                          onChange={(e) => {
                            const nextPrimary = e.target.value
                            const prevPrimary = editingProduct.primaryImageUrl.trim()
                            const others = editingProduct.galleryUrls.filter(
                              (u) => u && u !== prevPrimary && u !== nextPrimary.trim()
                            )
                            setEditingProduct({
                              ...editingProduct,
                              primaryImageUrl: nextPrimary,
                              galleryUrls: [
                                ...(nextPrimary.trim() ? [nextPrimary.trim()] : []),
                                ...others,
                              ].slice(0, MAX_PRODUCT_IMAGES),
                            })
                          }}
                          placeholder="Enter image URL"
                          className="min-h-9 w-full border border-slate-300 bg-white px-2.5 font-mono text-xs"
                        />
                      </div>

                      <div className="min-w-0 space-y-1">
                        <span className="block text-xs font-semibold">
                          Add Image URL (Images 2–4)
                        </span>
                        <div className="flex gap-2">
                          <input
                            value={newGalleryUrl}
                            onChange={(e) => setNewGalleryUrl(e.target.value)}
                            disabled={remainingSlots <= 0}
                            placeholder={
                              remainingSlots <= 0
                                ? 'Maximum 4 images reached'
                                : 'Paste extra image URL...'
                            }
                            className="min-h-9 min-w-0 flex-1 border border-slate-300 bg-white px-2.5 font-mono text-xs disabled:bg-slate-100"
                          />
                          <button
                            type="button"
                            disabled={remainingSlots <= 0}
                            onClick={() => {
                              const url = newGalleryUrl.trim()
                              if (!url || remainingSlots <= 0) return
                              if (productImages.includes(url)) {
                                setNewGalleryUrl('')
                                return
                              }
                              const nextList = [...productImages, url].slice(0, MAX_PRODUCT_IMAGES)
                              setEditingProduct({
                                ...editingProduct,
                                primaryImageUrl: nextList[0] || url,
                                galleryUrls: nextList,
                              })
                              setNewGalleryUrl('')
                            }}
                            className="shrink-0 bg-ink px-3 text-xs font-bold text-white hover:bg-brand disabled:opacity-50"
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })()}

              <label className="block">
                <span className="mb-1 block font-semibold">Description *</span>
                <textarea
                  required
                  rows={3}
                  value={editingProduct.description}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description: e.target.value })
                  }
                  className="w-full border border-slate-300 p-3"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-semibold">How to Use *</span>
                <textarea
                  required
                  rows={2}
                  value={editingProduct.howToUse}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, howToUse: e.target.value })
                  }
                  className="w-full border border-slate-300 p-3"
                />
              </label>

              <div className="grid grid-cols-2 gap-2 border-t border-slate-200 pt-3 sm:grid-cols-4">
                <label className="flex items-center gap-2 border border-slate-200 p-2 font-medium">
                  <input
                    type="checkbox"
                    checked={editingProduct.isActive}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, isActive: e.target.checked })
                    }
                    className="accent-brand"
                  />
                  Active
                </label>
                <label className="flex items-center gap-2 border border-slate-200 p-2 font-medium">
                  <input
                    type="checkbox"
                    checked={editingProduct.isNewArrival}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, isNewArrival: e.target.checked })
                    }
                    className="accent-brand"
                  />
                  New Arrival
                </label>
                <label className="flex items-center gap-2 border border-slate-200 p-2 font-medium">
                  <input
                    type="checkbox"
                    checked={editingProduct.isBestSeller}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, isBestSeller: e.target.checked })
                    }
                    className="accent-brand"
                  />
                  Best Seller
                </label>
                <label className="flex items-center gap-2 border border-slate-200 p-2 font-medium">
                  <input
                    type="checkbox"
                    checked={editingProduct.isFeatured}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, isFeatured: e.target.checked })
                    }
                    className="accent-brand"
                  />
                  Hero Featured
                </label>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={savingProduct || uploadingImage}
                  className={`${DARK_BTN} flex-1 bg-brand hover:bg-navy disabled:opacity-60`}
                >
                  {savingProduct
                    ? 'Saving...'
                    : uploadingImage
                      ? 'Uploading Image...'
                      : 'Save Product'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('')
                    setEditingProduct(null)
                  }}
                  className="min-h-12 border border-slate-300 px-5 font-semibold hover:border-ink"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmDialog)}
        title={confirmDialog?.title ?? ''}
        message={confirmDialog?.message ?? ''}
        confirmLabel={confirmDialog?.confirmLabel ?? 'Confirm'}
        tone={confirmDialog?.tone ?? 'danger'}
        loading={confirmBusy}
        onCancel={() => {
          if (!confirmBusy) setConfirmDialog(null)
        }}
        onConfirm={async () => {
          if (!confirmDialog || confirmBusy) return
          setConfirmBusy(true)
          try {
            await confirmDialog.onConfirm()
          } finally {
            setConfirmBusy(false)
            setConfirmDialog(null)
          }
        }}
      />
    </div>
  )
}
