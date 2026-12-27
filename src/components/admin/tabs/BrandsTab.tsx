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

export function BrandsTab() {
  const {
    brands,
    uploadingImage,
    newBrandName,
    setNewBrandName,
    newBrandLogoUrl,
    setNewBrandLogoUrl,
    editingBrandId,
    addingBrand,
    deletingBrandId,
    handleCloudinaryUpload,
    handleAddBrand,
    startEditBrand,
    cancelEditBrand,
    handleUpdateBrandLogo,
    handleToggleBrand,
    handleDeleteBrand,
  } = useAdminTab()


  return (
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
                          <button
                            type="button"
                            onClick={() => startEditBrand(b)}
                            className="border border-brand/40 bg-blue-50/50 px-2.5 py-1.5 text-xs font-semibold text-brand hover:bg-blue-50"
                          >
                            Edit
                          </button>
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
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-bold">
                    {editingBrandId ? 'Edit Brand' : 'Add New Brand'}
                  </h2>
                  {editingBrandId && (
                    <button
                      type="button"
                      onClick={cancelEditBrand}
                      className="text-xs font-semibold text-neutral-600 hover:text-ink hover:underline"
                    >
                      Cancel
                    </button>
                  )}
                </div>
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
                  {addingBrand
                    ? editingBrandId
                      ? 'Saving Changes...'
                      : 'Adding Brand...'
                    : uploadingImage
                      ? 'Uploading Logo...'
                      : editingBrandId
                        ? 'Save Changes'
                        : 'Add Brand'}
                </button>
              </form>
            </div>
  )
}
