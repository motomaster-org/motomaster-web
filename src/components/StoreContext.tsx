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
import type { Category, Product, StoreSettings, User } from '@/types/store'
import { formatMoney } from '@/lib/format'

export type StoreDrawerPanel =
  | null
  | 'search'
  | 'bag'
  | 'saved'
  | 'menu'
  | 'about'
  | 'shipping'
  | 'privacy'
  | 'terms'
  | Product

interface StoreContextValue {
  settings: StoreSettings
  setSettings: (settings: StoreSettings) => void
  categories: Category[]
  user: User | null
  setUser: (user: User | null) => void
  bag: Record<number, number>
  updateBag: (product: Product, delta: number) => void
  setBagQuantity: (productId: number, quantity: number) => void
  clearBag: () => void
  savedIds: number[]
  toggleSaved: (product: Product) => Promise<void>
  panel: StoreDrawerPanel
  setPanel: (panel: StoreDrawerPanel) => void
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
  initialUser,
  initialWishlistIds,
}: {
  children: ReactNode
  initialSettings: StoreSettings
  initialCategories?: Category[]
  initialUser: User | null
  initialWishlistIds: number[]
}) {
  const [settings, setSettings] = useState<StoreSettings>(initialSettings)
  const [categories, setCategories] = useState<Category[]>(initialCategories)

  useEffect(() => {
    setSettings(initialSettings)
  }, [initialSettings])

  useEffect(() => {
    setCategories(initialCategories)
  }, [initialCategories])

  const [user, setUser] = useState<User | null>(initialUser)
  const [bag, setBag] = useState<Record<number, number>>({})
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
  const [statusMessage, setStatusMessage] = useState('')
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const rawBag = window.localStorage.getItem(BAG_STORAGE_KEY)
      if (rawBag) {
        const parsed = JSON.parse(rawBag) as Record<string, number>
        const clean: Record<number, number> = {}
        for (const [k, v] of Object.entries(parsed)) {
          const id = Number(k)
          const qty = Number(v)
          if (Number.isInteger(id) && id > 0 && Number.isInteger(qty) && qty > 0) {
            clean[id] = qty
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

  const updateBag = useCallback((product: Product, delta: number) => {
    setBag((current) => {
      const nextQty = Math.max(0, (current[product.id] || 0) + delta)
      const next = { ...current }
      if (nextQty === 0) {
        delete next[product.id]
      } else {
        next[product.id] = Math.min(nextQty, Math.max(1, product.stockQty))
      }
      return next
    })
    setStatusMessage(
      `${product.name} ${delta > 0 ? 'added to' : 'removed from'} your shopping bag.`
    )
  }, [])

  const setBagQuantity = useCallback((productId: number, quantity: number) => {
    setBag((current) => {
      const next = { ...current }
      if (quantity <= 0) {
        delete next[productId]
      } else {
        next[productId] = quantity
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
      statusMessage,
      setStatusMessage,
      money,
      bagCount,
    }),
    [
      settings,
      categories,
      user,
      bag,
      updateBag,
      setBagQuantity,
      clearBag,
      savedIds,
      toggleSaved,
      panel,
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

