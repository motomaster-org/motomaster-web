'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import type { Product } from '@/types/store'
import { formatWeightFromGrams } from '@/lib/shipping'
import { Icon } from '../../Icons'
import { ProductPhoto } from '../../ProductVisuals'
import { calculateBagShipping, resolveBagLines, useStore } from '../../StoreContext'
import { DARK_BTN } from '../layoutStyles'

export function BagDrawer({ products }: { products: Product[] }) {
  const { settings, bag, updateBag, setPanel, money, bagCount } = useStore()

  const bagLines = useMemo(() => resolveBagLines(bag, products), [bag, products])
  const subtotal = useMemo(
    () => bagLines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0),
    [bagLines]
  )
  const shippingCalc = useMemo(
    () => calculateBagShipping(bagLines, settings),
    [bagLines, settings]
  )
  const freeShippingRemaining = shippingCalc.amountToFreeNonWeightShipping
  const freeShippingProgress =
    shippingCalc.hasNonWeightBasedItems &&
    !shippingCalc.hasWeightBasedItems &&
    shippingCalc.nonWeightShippingEnabled
      ? Math.min(
          100,
          Math.round(
            (subtotal / Math.max(1, shippingCalc.nonWeightFreeShippingThreshold)) * 100
          )
        )
      : 0

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-5 py-5 sm:px-7">
      {bagCount > 0 ? (
        <>
          {shippingCalc.hasNonWeightBasedItems &&
          !shippingCalc.hasWeightBasedItems &&
          shippingCalc.nonWeightShippingEnabled ? (
            <div className="mb-4 shrink-0 rounded-lg bg-white p-4">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-neutral-700">
                <span>
                  {shippingCalc.nonWeightShippingFree
                    ? 'Non-weight items qualify for FREE shipping.'
                    : `Add ${money(freeShippingRemaining)} more for FREE non-weight shipping.`}
                </span>
                <span className="shrink-0 font-bold text-brand">{freeShippingProgress}%</span>
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden bg-slate-200">
                <div
                  className="h-full bg-brand transition-all duration-300"
                  style={{ width: `${freeShippingProgress}%` }}
                />
              </div>
            </div>
          ) : shippingCalc.hasWeightBasedItems ? (
            <div className="mb-4 shrink-0 rounded-lg bg-white p-3.5 text-xs font-medium text-neutral-600">
              Weight-based shipping calculated for{' '}
              <strong className="text-ink">
                {formatWeightFromGrams(shippingCalc.totalWeightGrams)}
              </strong>
              .
            </div>
          ) : null}

          <ul className="min-h-0 flex-1 space-y-2.5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {bagLines.map((line) => (
              <li
                key={line.key}
                className="flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-[#f4f6f9] p-3.5"
              >
                <Link
                  href={`/products/${line.product.slug}`}
                  onClick={() => setPanel(null)}
                  className="shrink-0 rounded-lg border border-slate-200/60 bg-white p-1.5"
                >
                  <ProductPhoto
                    product={line.product}
                    className="size-[64px] sm:size-[76px]"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/products/${line.product.slug}`}
                        onClick={() => setPanel(null)}
                        className="block truncate font-semibold text-ink hover:text-brand"
                      >
                        {line.product.name}
                      </Link>
                      <p className="mt-0.5 text-xs font-medium text-neutral-600">
                        {line.product.brandName} · {line.sizeLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${line.product.name} from bag`}
                      onClick={() => updateBag(line.product, -line.quantity, line.variant)}
                      className="inline-flex size-7 shrink-0 items-center justify-center text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-red-600"
                    >
                      <Icon name="close" size={14} />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="inline-flex items-center rounded-md border border-slate-200/80 bg-white">
                      <button
                        type="button"
                        className="inline-flex size-8 items-center justify-center text-ink transition-colors hover:bg-neutral-100"
                        aria-label={`Remove one ${line.product.name}`}
                        onClick={() => updateBag(line.product, -1, line.variant)}
                      >
                        <Icon name="minus" size={14} />
                      </button>
                      <span className="min-w-8 text-center text-xs font-bold">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        className="inline-flex size-8 items-center justify-center text-ink transition-colors hover:bg-neutral-100"
                        aria-label={`Add one ${line.product.name}`}
                        onClick={() => updateBag(line.product, 1, line.variant)}
                      >
                        <Icon name="plus" size={14} />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-ink">
                      {money(line.unitPrice * line.quantity)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-4 shrink-0 space-y-2.5 rounded-lg bg-white p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-neutral-600">Subtotal</span>
              <span className="font-bold text-ink">{money(shippingCalc.subtotal)}</span>
            </div>
            {shippingCalc.hasWeightBasedItems && (
              <div className="flex justify-between">
                <span className="text-neutral-600">
                  Weight Shipping ({formatWeightFromGrams(shippingCalc.totalWeightGrams)})
                </span>
                <span className="font-semibold text-ink">
                  {shippingCalc.weightShippingFee === 0
                    ? 'FREE'
                    : money(shippingCalc.weightShippingFee)}
                </span>
              </div>
            )}
            {shippingCalc.hasNonWeightBasedItems && !shippingCalc.hasWeightBasedItems && (
              <div className="flex justify-between">
                <span className="text-neutral-600">Standard Shipping</span>
                <span className="font-semibold text-ink">
                  {shippingCalc.nonWeightShippingFree
                    ? 'FREE'
                    : money(shippingCalc.nonWeightShippingFee)}
                </span>
              </div>
            )}
            <div className="flex justify-between pt-1.5 text-base">
              <span className="font-bold text-ink">Total</span>
              <span className="font-bold text-brand">
                {money(shippingCalc.totalAmount)}
              </span>
            </div>
          </div>

          <div className="shrink-0 space-y-2.5 pt-4">
            <Link
              href="/checkout"
              onClick={() => setPanel(null)}
              className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-brand px-5 text-sm font-semibold text-white transition-all duration-200 hover:bg-navy active:translate-y-px"
            >
              Proceed to checkout <Icon name="arrow" size={17} />
            </Link>
            <p className="text-center text-xs text-neutral-600">
              Guest checkout &amp; account checkout supported.
            </p>
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
          <div className="mb-4 grid size-16 place-items-center bg-[#f4f6f9] text-brand">
            <Icon name="bag" size={28} />
          </div>
          <p className="font-display text-lg font-bold text-ink">Your bag is empty</p>
          <p className="mt-1.5 max-w-[26ch] text-sm text-neutral-600">
            Add detailing compounds, pads, or accessories to get started.
          </p>
          <Link
            href="/shop"
            onClick={() => setPanel(null)}
            className="mt-6 inline-flex min-h-12 items-center justify-center gap-3 rounded-lg bg-brand px-5 text-sm font-semibold text-white transition-all duration-200 hover:bg-navy active:translate-y-px"
          >
            Explore the catalog <Icon name="arrow" size={17} />
          </Link>
        </div>
      )}
    </div>
  )
}

