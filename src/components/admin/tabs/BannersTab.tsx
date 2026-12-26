'use client'

import { useState } from 'react'
import Link from 'next/link'
import type {
  HeroBannerSlide,
  OrderStatus,
  PaymentStatus,
  WeightPricingMode,
  WeightUnit,
} from '@/types/store'
import { formatMoney } from '@/lib/format'
import { parseOfferSlides, serializeOfferSlides, type OfferSlide } from '@/lib/offer-slides'
import { calculateWeightChargeForGrams } from '@/lib/shipping'
import { Icon } from '../../Icons'
import { Photo } from '../../ProductVisuals'
import { DARK_BTN } from '../../SiteHeaderFooter'
import { emptyProductForm, ImageDropzone, ORDER_STATUS_STYLE, toProductForm } from '../helpers'
import { useAdminTab } from '../AdminTabContext'

export function BannersTab() {
  const {
    settings,
    setSettings,
    products,
    categories,
    fail,
    heroPreviewSlide,
    setHeroPreviewSlide,
    offerCategoryFilter,
    setOfferCategoryFilter,
    uploadingImage,
    savingHeroBanners,
    savingOfferBanner,
    handleCloudinaryUpload,
    persistBannerPatch,
  } = useAdminTab()

  const [uploadingTarget, setUploadingTarget] = useState<
    'hero-desktop' | 'hero-mobile' | 'offer-desktop' | 'offer-mobile' | null
  >(null)
  const [offerSlideIdx, setOfferSlideIdx] = useState(0)

  const runBannerUpload = (
    target: 'hero-desktop' | 'hero-mobile' | 'offer-desktop' | 'offer-mobile',
    file: File,
    onSuccess: (url: string) => void
  ) => {
    setUploadingTarget(target)
    void handleCloudinaryUpload(file, 'motomaster/banners', onSuccess).finally(() => {
      setUploadingTarget((cur) => (cur === target ? null : cur))
    })
  }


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
                            <>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveHeroBanner(idx, -1)}
                                aria-label={`Move Banner ${idx + 1} left`}
                                title={`Move Banner ${idx + 1} left`}
                                className={`border-l px-2 py-2 text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                                  isSelected
                                    ? 'border-white/25 text-white/90 hover:bg-white/15'
                                    : 'border-slate-300 text-neutral-600 hover:bg-slate-200/70 hover:text-ink'
                                }`}
                              >
                                ←
                              </button>
                              <button
                                type="button"
                                disabled={idx === heroBanners.length - 1}
                                onClick={() => moveHeroBanner(idx, 1)}
                                aria-label={`Move Banner ${idx + 1} right`}
                                title={`Move Banner ${idx + 1} right`}
                                className={`border-l px-2 py-2 text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                                  isSelected
                                    ? 'border-white/25 text-white/90 hover:bg-white/15'
                                    : 'border-slate-300 text-neutral-600 hover:bg-slate-200/70 hover:text-ink'
                                }`}
                              >
                                →
                              </button>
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
                            </>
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
                            disabled={uploadingTarget === 'hero-desktop'}
                            onFiles={(files) => {
                              if (files[0]) {
                                runBannerUpload('hero-desktop', files[0], (url) => {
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
                          disabled={uploadingTarget === 'hero-desktop'}
                          onFiles={(files) => {
                            if (files[0]) {
                              runBannerUpload('hero-desktop', files[0], (url) => {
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
                            disabled={uploadingTarget === 'hero-mobile'}
                            onFiles={(files) => {
                              if (files[0]) {
                                runBannerUpload('hero-mobile', files[0], (url) => {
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
                          disabled={uploadingTarget === 'hero-mobile'}
                          onFiles={(files) => {
                            if (files[0]) {
                              runBannerUpload('hero-mobile', files[0], (url) => {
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
                {(() => {
                  const offerSlides = parseOfferSlides(settings, { keepEmpty: true })
                  const activeOfferIdx = Math.min(offerSlideIdx, Math.max(0, offerSlides.length - 1))
                  const activeOffer = offerSlides[activeOfferIdx] || offerSlides[0]

                  const setOfferSlidesState = (nextSlides: OfferSlide[]) => {
                    const serialized = serializeOfferSlides(nextSlides)
                    setSettings((prev) => ({ ...prev, ...serialized }))
                    return serialized
                  }

                  const updateOfferSlide = (idx: number, patch: Partial<OfferSlide>) => {
                    const next = offerSlides.map((s, i) => (i === idx ? { ...s, ...patch } : s))
                    return setOfferSlidesState(next)
                  }

                  const addNewOfferSlide = () => {
                    const next = [
                      ...offerSlides,
                      { desktopImageUrl: '', mobileImageUrl: null, productSlug: null },
                    ]
                    setOfferSlidesState(next)
                    setOfferSlideIdx(next.length - 1)
                  }

                  const removeOfferSlide = (idx: number) => {
                    if (offerSlides.length <= 1) return
                    const next = offerSlides.filter((_, i) => i !== idx)
                    const serialized = setOfferSlidesState(next)
                    setOfferSlideIdx(Math.max(0, Math.min(activeOfferIdx, next.length - 1)))
                    void persistBannerPatch(serialized, 'Offer banner removed.', 'offer')
                  }

                  const moveOfferSlide = (idx: number, dir: -1 | 1) => {
                    const target = idx + dir
                    if (target < 0 || target >= offerSlides.length) return
                    const next = [...offerSlides]
                    ;[next[idx], next[target]] = [next[target], next[idx]]
                    const serialized = setOfferSlidesState(next)
                    setOfferSlideIdx(target)
                    void persistBannerPatch(serialized, 'Offer banner order updated.', 'offer')
                  }

                  const handleOfferDesktopFiles = async (files: File[]) => {
                    if (files.length === 0) return
                    setUploadingTarget('offer-desktop')
                    try {
                      const uploadedUrls: string[] = []
                      for (const file of files) {
                        await handleCloudinaryUpload(file, 'motomaster/banners', (url) => {
                          uploadedUrls.push(url)
                        })
                      }
                      if (uploadedUrls.length === 0) return

                      let nextSlides = [...offerSlides]
                      let remaining = [...uploadedUrls]

                      if (remaining.length === 1) {
                        nextSlides = nextSlides.map((s, i) =>
                          i === activeOfferIdx ? { ...s, desktopImageUrl: remaining[0] } : s
                        )
                      } else {
                        if (!nextSlides[activeOfferIdx]?.desktopImageUrl.trim()) {
                          nextSlides[activeOfferIdx] = {
                            ...nextSlides[activeOfferIdx],
                            desktopImageUrl: remaining[0],
                          }
                          remaining = remaining.slice(1)
                        }
                        for (const url of remaining) {
                          nextSlides.push({
                            desktopImageUrl: url,
                            mobileImageUrl: null,
                            productSlug: activeOffer.productSlug,
                          })
                        }
                      }

                      const serialized = setOfferSlidesState(nextSlides)
                      if (uploadedUrls.length > 1) {
                        setOfferSlideIdx(nextSlides.length - 1)
                      }
                      void persistBannerPatch(
                        serialized,
                        uploadedUrls.length > 1
                          ? `${uploadedUrls.length} offer banner images uploaded and saved.`
                          : `Offer ${activeOfferIdx + 1} desktop image uploaded and saved.`,
                        'offer'
                      )
                    } finally {
                      setUploadingTarget((cur) => (cur === 'offer-desktop' ? null : cur))
                    }
                  }

                  return (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        const serialized = serializeOfferSlides(offerSlides)
                        void persistBannerPatch(serialized, 'Offer banners saved.', 'offer')
                      }}
                      className="space-y-6 border border-slate-200 bg-white p-5 sm:p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                        <div>
                          <h2 className="font-display text-xl font-bold">
                            Offer Banners ({offerSlides.length})
                          </h2>
                          <p className="text-xs text-neutral-500">
                            Upload multiple mid-page offer banners for Desktop &amp; Mobile screens.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={addNewOfferSlide}
                          className="inline-flex min-h-9 items-center gap-1.5 bg-brand px-3.5 text-xs font-bold text-white hover:bg-navy"
                        >
                          <Icon name="plus" size={14} /> New Offer Banner
                        </button>
                      </div>

                      {/* Offer 1 / Offer 2 / Offer 3 Tab Bar */}
                      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
                        {offerSlides.map((_, idx) => {
                          const isSelected = idx === activeOfferIdx
                          return (
                            <div
                              key={`offer-tab-${idx}`}
                              className={`inline-flex items-center border text-xs font-bold transition-colors ${
                                isSelected
                                  ? 'border-brand bg-brand text-white'
                                  : 'border-slate-300 bg-[#f8fafc] text-ink hover:border-brand'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setOfferSlideIdx(idx)}
                                className="px-3.5 py-2"
                              >
                                Offer {idx + 1}
                              </button>
                              {offerSlides.length > 1 && (
                                <>
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => moveOfferSlide(idx, -1)}
                                    aria-label={`Move Offer ${idx + 1} left`}
                                    title={`Move Offer ${idx + 1} left`}
                                    className={`border-l px-2 py-2 text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                                      isSelected
                                        ? 'border-white/25 text-white/90 hover:bg-white/15'
                                        : 'border-slate-300 text-neutral-600 hover:bg-slate-200/70 hover:text-ink'
                                    }`}
                                  >
                                    ←
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === offerSlides.length - 1}
                                    onClick={() => moveOfferSlide(idx, 1)}
                                    aria-label={`Move Offer ${idx + 1} right`}
                                    title={`Move Offer ${idx + 1} right`}
                                    className={`border-l px-2 py-2 text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                                      isSelected
                                        ? 'border-white/25 text-white/90 hover:bg-white/15'
                                        : 'border-slate-300 text-neutral-600 hover:bg-slate-200/70 hover:text-ink'
                                    }`}
                                  >
                                    →
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeOfferSlide(idx)}
                                    aria-label={`Delete Offer ${idx + 1}`}
                                    title={`Delete Offer ${idx + 1}`}
                                    className={`border-l px-2 py-2 text-[11px] transition-colors ${
                                      isSelected
                                        ? 'border-white/25 text-white/90 hover:bg-red-600 hover:text-white'
                                        : 'border-slate-300 text-neutral-500 hover:bg-red-50 hover:text-red-600'
                                    }`}
                                  >
                                    ✕
                                  </button>
                                </>
                              )}
                            </div>
                          )
                        })}
                      </div>

                      {/* Separate Desktop & Mobile Previews + Uploaders */}
                      <div className="grid gap-6 lg:grid-cols-2">
                        {/* Desktop Offer Banner */}
                        <div className="space-y-3 border border-slate-200 bg-[#f8fafc] p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-bold tracking-wider text-ink uppercase">
                              Offer {activeOfferIdx + 1} — Desktop Image
                            </p>
                            {activeOffer.desktopImageUrl && (
                              <button
                                type="button"
                                onClick={() => {
                                  const serialized = updateOfferSlide(activeOfferIdx, {
                                    desktopImageUrl: '',
                                  })
                                  void persistBannerPatch(
                                    serialized,
                                    `Offer ${activeOfferIdx + 1} desktop image deleted.`,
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
                            {activeOffer.desktopImageUrl ? (
                              <Photo
                                src={activeOffer.desktopImageUrl}
                                alt={`Offer ${activeOfferIdx + 1} desktop preview`}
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
                            label="Drag & drop Desktop Offer image(s)"
                            hint="Max 5 MB · Select 1 or multiple images to add slides automatically."
                            multiple
                            disabled={uploadingTarget === 'offer-desktop'}
                            onFiles={(files) => {
                              void handleOfferDesktopFiles(files)
                            }}
                          />
                          <label className="block text-xs">
                            <span className="mb-1 block font-semibold">Desktop Offer Image URL</span>
                            <input
                              value={activeOffer.desktopImageUrl}
                              onChange={(e) =>
                                updateOfferSlide(activeOfferIdx, {
                                  desktopImageUrl: e.target.value,
                                })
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
                                Offer {activeOfferIdx + 1} — Mobile Image (Optional)
                              </p>
                              <p className="text-[11px] text-neutral-500">
                                Shown on mobile (&lt; 640px). Leave blank to use Desktop image.
                              </p>
                            </div>
                            {activeOffer.mobileImageUrl && (
                              <button
                                type="button"
                                onClick={() => {
                                  const serialized = updateOfferSlide(activeOfferIdx, {
                                    mobileImageUrl: null,
                                  })
                                  void persistBannerPatch(
                                    serialized,
                                    `Offer ${activeOfferIdx + 1} mobile image cleared.`,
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
                            {(activeOffer.mobileImageUrl || activeOffer.desktopImageUrl) && (
                              <Photo
                                src={activeOffer.mobileImageUrl || activeOffer.desktopImageUrl}
                                alt={`Offer ${activeOfferIdx + 1} mobile preview`}
                                className="h-full w-full object-cover"
                              />
                            )}
                            <span className="absolute top-2.5 right-2.5 bg-black/70 px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
                              {activeOffer.mobileImageUrl
                                ? 'Mobile Custom'
                                : 'Mobile (Desktop Fallback)'}
                            </span>
                          </div>

                          <ImageDropzone
                            label="Drag & drop Mobile Offer Banner image"
                            hint="Max 5 MB · Original quality. Uploads and updates mobile banner immediately."
                            disabled={uploadingTarget === 'offer-mobile'}
                            onFiles={(files) => {
                              if (files[0]) {
                                runBannerUpload('offer-mobile', files[0], (url) => {
                                  const serialized = updateOfferSlide(activeOfferIdx, {
                                    mobileImageUrl: url,
                                  })
                                  void persistBannerPatch(
                                    serialized,
                                    `Offer ${activeOfferIdx + 1} mobile image uploaded and saved.`,
                                    'offer'
                                  )
                                })
                              }
                            }}
                          />
                          <label className="block text-xs">
                            <span className="mb-1 block font-semibold">Mobile Offer Image URL</span>
                            <input
                              value={activeOffer.mobileImageUrl ?? ''}
                              onChange={(e) =>
                                updateOfferSlide(activeOfferIdx, {
                                  mobileImageUrl: e.target.value || null,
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
                          Offer {activeOfferIdx + 1} — Linked Product (&ldquo;Shop Now&rdquo; Button)
                        </p>
                        <p className="mt-0.5 text-[11px] text-neutral-500">
                          Filter by category and select the product that this offer slide&apos;s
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
                              value={activeOffer.productSlug ?? ''}
                              onChange={(e) =>
                                updateOfferSlide(activeOfferIdx, {
                                  productSlug: e.target.value || null,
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
                          {savingOfferBanner ? 'Saving Offer Banners...' : 'Save Offer Banners'}
                        </button>
                      </div>
                    </form>
                  )
                })()}
              </div>
            )
}
