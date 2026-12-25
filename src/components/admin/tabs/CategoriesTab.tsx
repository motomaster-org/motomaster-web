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

export function CategoriesTab() {
  const {
    categories,
    uploadingImage,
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
    addingCategory,
    deletingCategoryId,
    handleCloudinaryUpload,
    startEditCategory,
    cancelEditCategory,
    handleAddCategory,
    handleUpdateCategoryImage,
    handleToggleCategory,
    handleDeleteCategory,
  } = useAdminTab()


  return (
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
  )
}
