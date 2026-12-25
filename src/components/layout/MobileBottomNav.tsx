'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { Category } from '@/types/store'
import { Icon } from '../Icons'
import { useStore } from '../StoreContext'

export function MobileBottomNav({
  pathname,
  navCategories,
}: {
  pathname: string
  navCategories: Category[]
}) {
  const { user, panel, setPanel, loginOpen, setLoginOpen, bagCount } = useStore()
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false)
  const [mobileCatClosing, setMobileCatClosing] = useState(false)

  function closeMobileCategories() {
    if (mobileCatClosing) return
    setMobileCatClosing(true)
    window.setTimeout(() => {
      setMobileCategoriesOpen(false)
      setMobileCatClosing(false)
    }, 220)
  }

  return (
    <>
      {pathname !== '/checkout' && (
        <nav
          aria-label="Mobile bottom navigation"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(16,27,42,0.06)] md:hidden"
        >
          <div className="grid h-14 grid-cols-5 items-center gap-1 py-1">
            {/* 1: Home */}
            <Link
              href="/"
              className={`flex h-full flex-col items-center justify-center gap-1 rounded-xl text-[10px] leading-none font-semibold transition-colors ${
                pathname === '/' && panel !== 'bag' && !mobileCategoriesOpen && !loginOpen
                  ? 'bg-brand/10 font-bold text-brand'
                  : 'text-neutral-600 hover:bg-slate-50 hover:text-ink'
              }`}
            >
              <Icon name="home" size={18} />
              <span>Home</span>
            </Link>

            {/* 2: Category */}
            <button
              type="button"
              onClick={() => setMobileCategoriesOpen(true)}
              className={`flex h-full flex-col items-center justify-center gap-1 rounded-xl text-[10px] leading-none font-semibold transition-colors ${
                (pathname.startsWith('/category/') || mobileCategoriesOpen) && panel !== 'bag'
                  ? 'bg-brand/10 font-bold text-brand'
                  : 'text-neutral-600 hover:bg-slate-50 hover:text-ink'
              }`}
            >
              <Icon name="filter" size={18} />
              <span>Category</span>
            </button>

            {/* 3: Cart (Center) */}
            <button
              type="button"
              onClick={() => setPanel('bag')}
              aria-label={`Shopping bag, ${bagCount} items`}
              className={`relative flex h-full flex-col items-center justify-center gap-1 rounded-xl text-[10px] leading-none font-semibold transition-colors ${
                panel === 'bag'
                  ? 'bg-brand/10 font-bold text-brand'
                  : 'text-neutral-600 hover:bg-slate-50 hover:text-ink'
              }`}
            >
              <span className="relative inline-flex">
                <Icon name="bag" size={18} />
                {bagCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 grid min-h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[9px] font-bold text-white ring-1 ring-white">
                    {bagCount}
                  </span>
                )}
              </span>
              <span>Cart</span>
            </button>

            {/* 4: Shop */}
            <Link
              href="/shop"
              className={`flex h-full flex-col items-center justify-center gap-1 rounded-xl text-[10px] leading-none font-semibold transition-colors ${
                pathname === '/shop' && panel !== 'bag' && !mobileCategoriesOpen && !loginOpen
                  ? 'bg-brand/10 font-bold text-brand'
                  : 'text-neutral-600 hover:bg-slate-50 hover:text-ink'
              }`}
            >
              <Icon name="box" size={18} />
              <span>Shop</span>
            </Link>

            {/* 5: Account */}
            {user ? (
              <Link
                href="/account"
                className={`flex h-full flex-col items-center justify-center gap-1 rounded-xl text-[10px] leading-none font-semibold transition-colors ${
                  pathname === '/account' && panel !== 'bag' && !mobileCategoriesOpen
                    ? 'bg-brand/10 font-bold text-brand'
                    : 'text-neutral-600 hover:bg-slate-50 hover:text-ink'
                }`}
              >
                <Icon name="user" size={18} />
                <span className="max-w-[52px] truncate">{user.name.split(' ')[0]}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setLoginOpen(true)}
                className={`flex h-full flex-col items-center justify-center gap-1 rounded-xl text-[10px] leading-none font-semibold transition-colors ${
                  loginOpen && panel !== 'bag' && !mobileCategoriesOpen
                    ? 'bg-brand/10 font-bold text-brand'
                    : 'text-neutral-600 hover:bg-slate-50 hover:text-ink'
                }`}
              >
                <Icon name="user" size={18} />
                <span>Account</span>
              </button>
            )}
          </div>
        </nav>
      )}

      {/* Mobile Bottom-to-Top Categories Sheet */}
      {mobileCategoriesOpen && (
        <div
          className={`fixed inset-0 z-[60] md:hidden ${
            mobileCatClosing ? 'animate-fade-out' : 'animate-fade-in'
          }`}
        >
          <div
            className="absolute inset-0 bg-black/50"
            onClick={closeMobileCategories}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-label="Browse Categories"
            className={`fixed inset-x-0 bottom-0 flex max-h-[80%] flex-col overflow-hidden rounded-t-2xl border-t border-slate-200 bg-white shadow-2xl ${
              mobileCatClosing ? 'animate-sheet-down' : 'animate-sheet-up'
            }`}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <span className="font-display text-base font-bold text-ink uppercase">
                Shop by Category
              </span>
              <button
                type="button"
                onClick={closeMobileCategories}
                aria-label="Close categories"
                className="inline-flex size-9 items-center justify-center text-ink hover:bg-neutral-100"
              >
                <Icon name="close" />
              </button>
            </div>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {navCategories.filter((c) => c.parentId === null).length === 0 ? (
                <p className="text-sm text-neutral-500">No categories configured yet.</p>
              ) : (
                navCategories
                  .filter((c) => c.parentId === null)
                  .map((main) => {
                    const subs = navCategories.filter((s) => s.parentId === main.id)
                    return (
                      <div key={main.id} className="space-y-2">
                        <Link
                          href={`/category/${main.slug}`}
                          onClick={closeMobileCategories}
                          className="flex items-center justify-between rounded-xl bg-[#f4f6f9] px-3.5 py-2.5 font-display text-sm font-bold text-ink hover:text-brand"
                        >
                          <span className="flex items-center gap-2.5">
                            {main.imageUrl && (
                              <img
                                src={main.imageUrl}
                                alt=""
                                className="size-7 rounded-md bg-white object-contain p-0.5"
                              />
                            )}
                            <span>{main.name}</span>
                          </span>
                          <Icon name="arrow" size={14} />
                        </Link>
                        {subs.length > 0 && (
                          <div className="grid grid-cols-2 gap-1.5 pl-2">
                            {subs.map((sub) => (
                              <Link
                                key={sub.id}
                                href={`/category/${sub.slug}`}
                                onClick={closeMobileCategories}
                                className="rounded-lg bg-[#f8fafc] px-3 py-2 text-xs font-medium text-neutral-700 hover:text-brand"
                              >
                                {sub.name}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

