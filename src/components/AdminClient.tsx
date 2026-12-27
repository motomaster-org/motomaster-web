'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import type {
  Brand,
  Category,
  ContactStatus,
  ContactSubmission,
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
import { AdminTabProvider, type AdminOrderDraft } from './admin/AdminTabContext'
import {
  emptyProductForm,
  generateAutoSku,
  getProductImageList,
  ImageDropzone,
  MAX_PRODUCT_IMAGES,
  toProductForm,
} from './admin/helpers'
import type { AdminTab, IntegrationStatus, ProductFormState } from './admin/types'
import { BannersTab } from './admin/tabs/BannersTab'
import { BrandsTab } from './admin/tabs/BrandsTab'
import { CategoriesTab } from './admin/tabs/CategoriesTab'
import { ContactsTab } from './admin/tabs/ContactsTab'
import { CustomersTab } from './admin/tabs/CustomersTab'
import { OrdersTab } from './admin/tabs/OrdersTab'
import { OverviewTab } from './admin/tabs/OverviewTab'
import { PaymentsTab } from './admin/tabs/PaymentsTab'
import { ProductsTab } from './admin/tabs/ProductsTab'
import { SettingsTab } from './admin/tabs/SettingsTab'
import { ShippingTab } from './admin/tabs/ShippingTab'
export function AdminClient({
  currentUser,
  initialSettings,
  initialProducts,
  initialBrands,
  initialCategories,
  initialOrders,
  initialContacts,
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
  initialContacts: ContactSubmission[]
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
  const [contacts, setContacts] = useState<ContactSubmission[]>(initialContacts)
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
  const [orderDrafts, setOrderDrafts] = useState<Record<number, AdminOrderDraft>>({})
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
  const [editingBrandId, setEditingBrandId] = useState<number | null>(null)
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
      const [prodRes, ordRes, custRes, brandRes, catRes, setRes, mediaRes, contactRes] =
        await Promise.all([
          fetch('/api/admin/products'),
          fetch('/api/admin/orders'),
          fetch('/api/admin/customers'),
          fetch('/api/admin/brands'),
          fetch('/api/admin/categories'),
          fetch('/api/admin/settings'),
          fetch('/api/admin/upload'),
          fetch('/api/admin/contacts'),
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
      if (contactRes.ok) {
        setContacts(((await contactRes.json()) as { contacts: ContactSubmission[] }).contacts)
      }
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
          const removedUrls = new Set(
            [product.primaryImageUrl, ...(product.galleryUrls || [])].filter(Boolean)
          )
          if (removedUrls.size > 0) {
            setMediaAssets((prev) => prev.filter((a) => !removedUrls.has(a.url)))
          }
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
      cancelReason: '',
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
          cancelReason: draft.status === 'cancelled' ? draft.cancelReason?.trim() || null : null,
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
          locationUrl: settings.locationUrl ?? '',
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

  function startEditBrand(brand: Brand) {
    setEditingBrandId(brand.id)
    setNewBrandName(brand.name)
    setNewBrandLogoUrl(brand.logoUrl || '')
  }

  function cancelEditBrand() {
    setEditingBrandId(null)
    setNewBrandName('')
    setNewBrandLogoUrl('')
  }

  async function handleAddBrand(e: React.FormEvent) {
    e.preventDefault()
    if (!newBrandName.trim() || addingBrand) return
    setAddingBrand(true)
    const isEdit = editingBrandId !== null
    try {
      const res = await fetch(
        isEdit ? `/api/admin/brands/${editingBrandId}` : '/api/admin/brands',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: newBrandName.trim(),
            logoUrl: newBrandLogoUrl.trim() || null,
          }),
        }
      )
      const data = (await res.json().catch(() => ({}))) as { brand?: Brand; error?: string }
      if (!res.ok || !data.brand) {
        fail(data.error || (isEdit ? 'Failed to update brand.' : 'Failed to create brand.'))
        return
      }
      if (isEdit) {
        setBrands((prev) => prev.map((b) => (b.id === editingBrandId ? data.brand! : b)))
        notify(`Updated brand "${data.brand.name}".`)
      } else {
        setBrands((prev) => [...prev, data.brand!])
        notify(`Added brand "${data.brand.name}".`)
      }
      cancelEditBrand()
      router.refresh()
    } catch (err) {
      fail(
        err instanceof Error
          ? err.message
          : isEdit
            ? 'Failed to update brand.'
            : 'Failed to create brand.'
      )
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
      if (brand.logoUrl) {
        setMediaAssets((prev) => prev.filter((a) => a.url !== brand.logoUrl))
      }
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
      if (!imageUrl && cat.imageUrl) {
        setMediaAssets((prev) => prev.filter((a) => a.url !== cat.imageUrl))
      }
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
      if (cat.imageUrl) {
        setMediaAssets((prev) => prev.filter((a) => a.url !== cat.imageUrl))
      }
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
    {
      key: 'contacts',
      label: 'Messages',
      icon: 'user',
      badge: contacts.filter((c) => c.status === 'new').length || contacts.length || undefined,
    },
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

          <AdminTabProvider
            value={{
              currentUser,
              integrations,
              settings,
              setSettings,
              products,
              brands,
              categories,
              orders,
              contacts,
              usersList,
              emailLogs,
              mediaAssets,
              setTab,
              money,
              notify,
              fail,
              testWeightKg,
              setTestWeightKg,
              heroPreviewSlide,
              setHeroPreviewSlide,
              offerCategoryFilter,
              setOfferCategoryFilter,
              analyticsRange,
              setAnalyticsRange,
              analyticsFrom,
              setAnalyticsFrom,
              analyticsTo,
              setAnalyticsTo,
              productQuery,
              setProductQuery,
              productFilter,
              setProductFilter,
              productPage,
              setProductPage,
              editingProduct,
              setEditingProduct,
              setSkuManual,
              uploadingImage,
              orderQuery,
              setOrderQuery,
              orderStatusFilter,
              setOrderStatusFilter,
              orderPage,
              setOrderPage,
              orderDrafts,
              setOrderDrafts,
              updatingOrderId,
              paymentFilter,
              setPaymentFilter,
              paymentQuery,
              setPaymentQuery,
              syncingPaymentId,
              newBrandName,
              setNewBrandName,
              newBrandLogoUrl,
              setNewBrandLogoUrl,
              editingBrandId,
              setEditingBrandId,
              addingBrand,
              deletingBrandId,
              deletingProductId,
              newCategoryName,
              setNewCategoryName,
              newCategoryType,
              setNewCategoryType,
              newCategoryParentId,
              setNewCategoryParentId,
              newCategoryDesc,
              setNewCategoryDesc,
              newCategoryImageUrl,
              setNewCategoryImageUrl,
              editingCategoryId,
              setEditingCategoryId,
              addingCategory,
              deletingCategoryId,
              savingSettings,
              savingHeroBanners,
              savingOfferBanner,
              roleFilter,
              setRoleFilter,
              updatingRoleId,
              testEmailTo,
              setTestEmailTo,
              testingBrevo,
              brevoStatus,
              stats,
              salesAnalytics,
              filteredProducts,
              totalProductPages,
              paginatedProducts,
              filteredOrders,
              totalOrderPages,
              paginatedOrders,
              registeredCustomers,
              filteredPayments,
              PRODUCTS_PER_PAGE,
              ORDERS_PER_PAGE,
              handleCloudinaryUpload,
              handleDeleteProduct,
              handleDeleteMediaAsset,
              handleUpdateOrder,
              persistBannerPatch,
              handleSaveSettings,
              handleAddBrand,
              startEditBrand,
              cancelEditBrand,
              handleUpdateBrandLogo,
              handleToggleBrand,
              handleDeleteBrand,
              startEditCategory,
              cancelEditCategory,
              handleAddCategory,
              handleUpdateCategoryImage,
              handleToggleCategory,
              handleDeleteCategory,
              handlePaymentAction,
              handleUpdateUserRole,
              handleUpdateContactStatus: async (id: number, status: ContactStatus) => {
                try {
                  const res = await fetch(`/api/admin/contacts/${id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status }),
                  })
                  const data = (await res.json()) as {
                    contact?: ContactSubmission
                    error?: string
                  }
                  if (!res.ok || !data.contact) {
                    throw new Error(data.error || 'Failed to update message.')
                  }
                  setContacts((prev) => prev.map((c) => (c.id === id ? data.contact! : c)))
                  notify(`Message marked as ${status}.`)
                } catch (err) {
                  fail(err instanceof Error ? err.message : 'Failed to update message.')
                }
              },
              handleDeleteContact: (id: number) => {
                setConfirmDialog({
                  title: 'Delete Contact Message?',
                  message: 'This inquiry will be permanently removed from the admin inbox.',
                  confirmLabel: 'Delete',
                  tone: 'danger',
                  onConfirm: async () => {
                    const res = await fetch(`/api/admin/contacts/${id}`, { method: 'DELETE' })
                    if (!res.ok) {
                      const d = (await res.json()) as { error?: string }
                      throw new Error(d.error || 'Failed to delete message.')
                    }
                    setContacts((prev) => prev.filter((c) => c.id !== id))
                    notify('Contact message deleted.')
                  },
                })
              },
              handleVerifyBrevo,
              handleSendBrevoTest,
            }}
          >
            {tab === 'overview' && <OverviewTab />}
            {tab === 'products' && <ProductsTab />}
            {tab === 'categories' && <CategoriesTab />}
            {tab === 'brands' && <BrandsTab />}
            {tab === 'banners' && <BannersTab />}
            {tab === 'orders' && <OrdersTab />}
            {tab === 'payments' && <PaymentsTab />}
            {tab === 'customers' && <CustomersTab />}
            {tab === 'contacts' && <ContactsTab />}
            {tab === 'shipping' && <ShippingTab />}
            {tab === 'settings' && <SettingsTab />}
          </AdminTabProvider>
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
