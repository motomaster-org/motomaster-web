'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Brand, Category, Product, ProductSizeVariant, StoreSettings, User } from '@/types/store'
import { formatMoney } from '@/lib/format'
import { calculateHybridShipping, type ShippingCalculationResult } from '@/lib/shipping'

export type StoreDrawerPanel =
  | null
  | 'search'
  | 'bag'
  | 'saved'
  | 'menu'
  | 'track'
  | 'about'
  | 'shipping'
  | 'privacy'
  | 'terms'
  | Product

export interface ResolvedBagLine {
  key: string
  product: Product
  variant: ProductSizeVariant | null
  quantity: number
  unitPrice: number
  sku: string
  sizeLabel: string
}

export function getBagEntryKey(productId: number, variantId?: string | null): string {
  return variantId ? `${productId}::${variantId}` : String(productId)
}

export function resolveBagLines(
  bag: Record<string, number>,
  products: Product[]
): ResolvedBagLine[] {
  const byId = new Map(products.map((p) => [p.id, p]))
  const lines: ResolvedBagLine[] = []
  for (const [key, qty] of Object.entries(bag)) {
    if (!Number.isInteger(qty) || qty <= 0) continue
    const [pidStr, variantId] = key.split('::')
    const product = byId.get(Number(pidStr))
    if (!product) continue
    const variant = variantId
      ? product.sizeVariants?.find((v) => v.id === variantId) ?? null
      : null
    lines.push({
      key,
      product,
      variant,
      quantity: qty,
      unitPrice: variant ? variant.price : product.price,
      sku: variant?.sku || product.sku,
      sizeLabel: variant?.sizeLabel || product.volumeLabel,
    })
  }
  return lines
}

export function calculateBagShipping(
  bagLines: ResolvedBagLine[],
  settings: StoreSettings
): ShippingCalculationResult {
  return calculateHybridShipping(
    bagLines.map((line) => ({
      unitPrice: line.unitPrice,
      quantity: line.quantity,
      shippingType: line.product.shippingType,
      weight: line.product.weight,
      weightUnit: line.product.weightUnit,
    })),
    settings
  )
}

interface StoreContextValue {
  settings: StoreSettings
  setSettings: (settings: StoreSettings) => void
  categories: Category[]
  brands: Brand[]
  user: User | null
  setUser: (user: User | null) => void
  bag: Record<string, number>
  updateBag: (product: Product, delta: number, variant?: ProductSizeVariant | null) => void
  setBagQuantity: (keyOrProductId: number | string, quantity: number) => void
  clearBag: () => void
  savedIds: number[]
  toggleSaved: (product: Product) => Promise<void>
  panel: StoreDrawerPanel
  setPanel: (panel: StoreDrawerPanel) => void
  loginOpen: boolean
  setLoginOpen: (open: boolean) => void
  statusMessage: string
  setStatusMessage: (msg: string) => void
  money: (amount: number) => string
  bagCount: number
}

const StoreContext = createContext<StoreContextValue | null>(null)

const BAG_STORAGE_KEY = 'motomaster_bag_v1'
const SAVED_STORAGE_KEY = 'motomaster_saved_v1'

export function StoreProvider({
  children,
  initialSettings,
  initialCategories = [],
  initialBrands = [],
  initialUser,
  initialWishlistIds,
}: {
  children: ReactNode
  initialSettings: StoreSettings
  initialCategories?: Category[]
  initialBrands?: Brand[]
  initialUser: User | null
  initialWishlistIds: number[]
}) {
  const [settings, setSettings] = useState<StoreSettings>(initialSettings)
  const [categories, setCategories] = useState<Category[]>(initialCategories)
  const [brands, setBrands] = useState<Brand[]>(initialBrands)

  useEffect(() => {
    setSettings(initialSettings)
  }, [initialSettings])

  useEffect(() => {
    setCategories(initialCategories)
  }, [initialCategories])

  useEffect(() => {
    setBrands(initialBrands)
  }, [initialBrands])

  const [user, setUser] = useState<User | null>(initialUser)
  const [bag, setBag] = useState<Record<string, number>>({})
  const [savedIds, setSavedIds] = useState<number[]>(initialWishlistIds)

  useEffect(() => {
    setUser(initialUser)
  }, [initialUser])

  useEffect(() => {
    if (initialUser) {
      setSavedIds(initialWishlistIds)
    }
  }, [initialUser, initialWishlistIds])
  const [panel, setPanel] = useState<StoreDrawerPanel>(null)
  const [loginOpen, setLoginOpen] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const rawBag = window.localStorage.getItem(BAG_STORAGE_KEY)
      if (rawBag) {
        const parsed = JSON.parse(rawBag) as Record<string, number>
        const clean: Record<string, number> = {}
        for (const [k, v] of Object.entries(parsed)) {
          const [pidStr, variantPart] = k.split('::')
          const id = Number(pidStr)
          const qty = Number(v)
          if (Number.isInteger(id) && id > 0 && Number.isInteger(qty) && qty > 0) {
            const normalizedKey = variantPart ? `${id}::${variantPart}` : String(id)
            clean[normalizedKey] = qty
          }
        }
        setBag(clean)
      }
      if (!initialUser) {
        const rawSaved = window.localStorage.getItem(SAVED_STORAGE_KEY)
        if (rawSaved) {
          const parsedSaved = JSON.parse(rawSaved) as number[]
          if (Array.isArray(parsedSaved)) {
            setSavedIds(parsedSaved.filter((n) => Number.isInteger(n) && n > 0))
          }
        }
      }
    } catch {
      // ignore malformed storage
    } finally {
      setHydrated(true)
    }
  }, [initialUser])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bag))
    } catch {
      // ignore quota errors
    }
  }, [bag, hydrated])

  useEffect(() => {
    if (!hydrated || user) return
    try {
      window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedIds))
    } catch {
      // ignore quota errors
    }
  }, [savedIds, hydrated, user])

  const updateBag = useCallback(
    (product: Product, delta: number, variant?: ProductSizeVariant | null) => {
      const targetVariant =
        variant !== undefined
          ? variant
          : product.sizeVariants && product.sizeVariants.length > 0
            ? product.sizeVariants[0]
            : null
      const entryKey = getBagEntryKey(product.id, targetVariant?.id)
      const stockLimit = Math.max(1, targetVariant ? targetVariant.stockQty : product.stockQty)
      setBag((current) => {
        const nextQty = Math.max(0, (current[entryKey] || 0) + delta)
        const next = { ...current }
        if (nextQty === 0) {
          delete next[entryKey]
        } else {
          next[entryKey] = Math.min(nextQty, stockLimit)
        }
        return next
      })
      const label = targetVariant ? `${product.name} (${targetVariant.sizeLabel})` : product.name
      setStatusMessage(`${label} ${delta > 0 ? 'added to' : 'removed from'} your shopping bag.`)
    },
    []
  )

  const setBagQuantity = useCallback((keyOrProductId: number | string, quantity: number) => {
    const key = String(keyOrProductId)
    setBag((current) => {
      const next = { ...current }
      if (quantity <= 0) {
        delete next[key]
      } else {
        next[key] = quantity
      }
      return next
    })
  }, [])

  const clearBag = useCallback(() => {
    setBag({})
  }, [])

  const toggleSaved = useCallback(
    async (product: Product) => {
      const alreadySaved = savedIds.includes(product.id)
      const optimistic = alreadySaved
        ? savedIds.filter((id) => id !== product.id)
        : [...savedIds, product.id]
      setSavedIds(optimistic)
      setStatusMessage(
        `${product.name} ${alreadySaved ? 'removed from' : 'saved to'} wishlist.`
      )

      if (user) {
        try {
          const res = await fetch('/api/account/wishlist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productId: product.id }),
          })
          if (res.ok) {
            const data = (await res.json()) as { wishlistIds: number[] }
            setSavedIds(data.wishlistIds)
          }
        } catch {
          // keep optimistic state
        }
      }
    },
    [savedIds, user]
  )

  const money = useCallback(
    (amount: number) => formatMoney(amount, settings.currencyCode, settings.currencySymbol),
    [settings.currencyCode, settings.currencySymbol]
  )

  const bagCount = useMemo(
    () => Object.values(bag).reduce((sum, qty) => sum + qty, 0),
    [bag]
  )

  const value = useMemo(
    () => ({
      settings,
      setSettings,
      categories,
      brands,
      user,
      setUser,
      bag,
      updateBag,
      setBagQuantity,
      clearBag,
      savedIds,
      toggleSaved,
      panel,
      setPanel,
      loginOpen,
      setLoginOpen,
      statusMessage,
      setStatusMessage,
      money,
      bagCount,
    }),
    [
      settings,
      categories,
      brands,
      user,
      bag,
      updateBag,
      setBagQuantity,
      clearBag,
      savedIds,
      toggleSaved,
      panel,
      loginOpen,
      statusMessage,
      money,
      bagCount,
    ]
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}

