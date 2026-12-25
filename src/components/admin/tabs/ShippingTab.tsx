'use client'

import Link from 'next/link'
import type {
  HeroBannerSlide,
  OrderStatus,
  PaymentStatus,
  WeightPricingMode,
  WeightUnit,
} from '@/types/store'
import { formatMoney } from '@/lib/format'
import { calculateWeightChargeForGrams } from '@/lib/shipping'
import { Icon } from '../../Icons'
import { Photo } from '../../ProductVisuals'
import { DARK_BTN } from '../../SiteHeaderFooter'
import { emptyProductForm, ImageDropzone, ORDER_STATUS_STYLE, toProductForm } from '../helpers'
import { useAdminTab } from '../AdminTabContext'

export function ShippingTab() {
  const {
    settings,
    setSettings,
    products,
    categories,
    money,
    testWeightKg,
    setTestWeightKg,
    offerCategoryFilter,
    setOfferCategoryFilter,
    savingSettings,
    handleSaveSettings,
  } = useAdminTab()


  return (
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
  )
}
