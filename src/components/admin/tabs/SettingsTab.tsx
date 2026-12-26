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

export function SettingsTab() {
  const {
    settings,
    setSettings,
    setTab,
    uploadingImage,
    savingSettings,
    handleCloudinaryUpload,
    persistBannerPatch,
    handleSaveSettings,
  } = useAdminTab()


  return (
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

                  <label className="block text-sm">
                    <span className="mb-1 block font-semibold">Location Link (Google Maps URL)</span>
                    <input
                      type="url"
                      value={settings.locationUrl ?? ''}
                      onChange={(e) => setSettings({ ...settings, locationUrl: e.target.value })}
                      placeholder="https://maps.google.com/?q=..."
                      className="min-h-10 w-full border border-slate-300 px-3"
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
  )
}
