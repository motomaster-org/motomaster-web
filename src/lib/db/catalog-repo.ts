import type { RowDataPacket } from 'mysql2/promise'
import type {
  Brand,
  Category,
  CurrencyCode,
  HeroBannerSlide,
  Product,
  ProductSizeVariant,
  ShippingType,
  SocialLinks,
  StoreSettings,
  WeightPricingMode,
  WeightShippingSlab,
  WeightUnit,
} from '@/types/store'
import {
  DEFAULT_NON_WEIGHT_FIXED_CHARGE,
  DEFAULT_NON_WEIGHT_FREE_THRESHOLD,
  DEFAULT_WEIGHT_ADDITIONAL_KG_CHARGE,
  DEFAULT_WEIGHT_BASE_CHARGE,
  DEFAULT_WEIGHT_BASE_GRAMS,
  DEFAULT_WEIGHT_SHIPPING_SLABS,
  normalizeWeightSlabs,
} from '@/lib/shipping'
import { dbExecute, dbQuery } from './pool'

let ensuredSizeVariantsCol = false
let ensuredHybridShippingCols = false
let ensuredCategoryHierarchyCols = false

async function ensureCategoryHierarchyColumns(): Promise<void> {
  if (ensuredCategoryHierarchyCols) return
  try {
    const catCols = await dbQuery<RowDataPacket[]>('SHOW COLUMNS FROM categories')
    const cNames = new Set(catCols.map((c) => String(c.Field)))
    if (!cNames.has('parent_id')) {
      await dbExecute('ALTER TABLE categories ADD COLUMN parent_id INT UNSIGNED NULL')
    }
    const prodCols = await dbQuery<RowDataPacket[]>("SHOW COLUMNS FROM products LIKE 'category_id'")
    if (prodCols[0] && String(prodCols[0].Null).toUpperCase() === 'NO') {
      await dbExecute('ALTER TABLE products MODIFY COLUMN category_id INT UNSIGNED NULL')
    }
    ensuredCategoryHierarchyCols = true
  } catch (err) {
    console.warn('[ensureCategoryHierarchyColumns warning]', err)
  }
}

async function ensureProductSizeVariantsColumn(): Promise<void> {
  if (ensuredSizeVariantsCol) return
  try {
    const cols = await dbQuery<RowDataPacket[]>("SHOW COLUMNS FROM products LIKE 'size_variants'")
    if (cols.length === 0) {
      await dbExecute('ALTER TABLE products ADD COLUMN size_variants JSON NULL AFTER gallery_urls')
    }
    ensuredSizeVariantsCol = true
  } catch (err) {
    console.warn('[ensureProductSizeVariantsColumn warning]', err)
  }
}

async function ensureHybridShippingColumns(): Promise<void> {
  if (ensuredHybridShippingCols) return
  try {
    const productCols = await dbQuery<RowDataPacket[]>('SHOW COLUMNS FROM products')
    const pColNames = new Set(productCols.map((c) => String(c.Field)))
    if (!pColNames.has('shipping_type')) {
      await dbExecute(
        "ALTER TABLE products ADD COLUMN shipping_type ENUM('weight_based', 'non_weight_based') NOT NULL DEFAULT 'non_weight_based'"
      )
    }
    if (!pColNames.has('weight')) {
      await dbExecute('ALTER TABLE products ADD COLUMN weight DECIMAL(10,3) NULL')
    }
    if (!pColNames.has('weight_unit')) {
      await dbExecute("ALTER TABLE products ADD COLUMN weight_unit ENUM('g', 'kg') NOT NULL DEFAULT 'g'")
    }
    if (!pColNames.has('shipping_review_required')) {
      await dbExecute('ALTER TABLE products ADD COLUMN shipping_review_required TINYINT(1) NOT NULL DEFAULT 0')
      await dbExecute('UPDATE products SET shipping_review_required = 1 WHERE weight IS NULL')
    }

    const settingsCols = await dbQuery<RowDataPacket[]>('SHOW COLUMNS FROM store_settings')
    const sColNames = new Set(settingsCols.map((c) => String(c.Field)))
    if (!sColNames.has('non_weight_shipping_enabled')) {
      await dbExecute('ALTER TABLE store_settings ADD COLUMN non_weight_shipping_enabled TINYINT(1) NOT NULL DEFAULT 1')
    }
    if (!sColNames.has('non_weight_fixed_charge')) {
      await dbExecute('ALTER TABLE store_settings ADD COLUMN non_weight_fixed_charge DECIMAL(10,2) NOT NULL DEFAULT 149.00')
    }
    if (!sColNames.has('non_weight_free_shipping_threshold')) {
      await dbExecute('ALTER TABLE store_settings ADD COLUMN non_weight_free_shipping_threshold DECIMAL(10,2) NOT NULL DEFAULT 1000.00')
    }
    if (!sColNames.has('weight_pricing_mode')) {
      await dbExecute("ALTER TABLE store_settings ADD COLUMN weight_pricing_mode ENUM('per_kg', 'slabs') NOT NULL DEFAULT 'per_kg'")
    }
    if (!sColNames.has('weight_base_grams')) {
      await dbExecute('ALTER TABLE store_settings ADD COLUMN weight_base_grams INT UNSIGNED NOT NULL DEFAULT 1000')
    }
    if (!sColNames.has('weight_base_charge')) {
      await dbExecute('ALTER TABLE store_settings ADD COLUMN weight_base_charge DECIMAL(10,2) NOT NULL DEFAULT 99.00')
    }
    if (!sColNames.has('weight_additional_kg_charge')) {
      await dbExecute('ALTER TABLE store_settings ADD COLUMN weight_additional_kg_charge DECIMAL(10,2) NOT NULL DEFAULT 50.00')
    }
    if (!sColNames.has('weight_shipping_slabs')) {
      await dbExecute('ALTER TABLE store_settings ADD COLUMN weight_shipping_slabs JSON NULL')
    }
    if (!sColNames.has('hero_mobile_image_url')) {
      await dbExecute('ALTER TABLE store_settings ADD COLUMN hero_mobile_image_url TEXT NULL')
    }
    if (!sColNames.has('about_image_url')) {
      await dbExecute('ALTER TABLE store_settings ADD COLUMN about_image_url TEXT NULL')
    }
    if (!sColNames.has('offer_mobile_image_url')) {
      await dbExecute('ALTER TABLE store_settings ADD COLUMN offer_mobile_image_url TEXT NULL')
    }
    if (!sColNames.has('hero_banners')) {
      await dbExecute('ALTER TABLE store_settings ADD COLUMN hero_banners JSON NULL')
    }
    if (!sColNames.has('store_address')) {
      await dbExecute('ALTER TABLE store_settings ADD COLUMN store_address TEXT NULL')
    }
    if (!sColNames.has('social_links')) {
      await dbExecute('ALTER TABLE store_settings ADD COLUMN social_links JSON NULL')
    }
    if (!sColNames.has('offer_product_slug')) {
      await dbExecute('ALTER TABLE store_settings ADD COLUMN offer_product_slug VARCHAR(160) NULL')
    }

    ensuredHybridShippingCols = true
  } catch (err) {
    console.warn('[ensureHybridShippingColumns warning]', err)
  }
}

function parseSocialLinks(raw: unknown): SocialLinks {
  const empty: SocialLinks = { instagram: '', facebook: '', youtube: '', whatsapp: '' }
  let obj: Record<string, unknown> | null = null
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    obj = raw as Record<string, unknown>
  } else if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        obj = parsed as Record<string, unknown>
      }
    } catch {
      obj = null
    }
  }
  if (!obj) return empty
  return {
    instagram: String(obj.instagram || '').trim(),
    facebook: String(obj.facebook || '').trim(),
    youtube: String(obj.youtube || '').trim(),
    whatsapp: String(obj.whatsapp || '').trim(),
  }
}

function parseHeroBanners(row: RowDataPacket): HeroBannerSlide[] {
  const raw = row.hero_banners
  let parsedList: unknown = null
  if (Array.isArray(raw)) {
    parsedList = raw
  } else if (typeof raw === 'string' && raw.trim()) {
    try {
      parsedList = JSON.parse(raw)
    } catch {
      parsedList = null
    }
  }
  if (Array.isArray(parsedList) && parsedList.length > 0) {
    const valid = parsedList
      .map((item, idx): HeroBannerSlide | null => {
        if (!item || typeof item !== 'object') return null
        const obj = item as Record<string, unknown>
        const desktopImageUrl = String(obj.desktopImageUrl || '').trim()
        const title = String(obj.title || '').trim()
        if (!desktopImageUrl && !title) return null
        return {
          id: String(obj.id || `hero-${idx + 1}`),
          eyebrow: String(obj.eyebrow || ''),
          title: title || String(row.hero_title || 'Hero Banner'),
          subtitle: String(obj.subtitle || ''),
          desktopImageUrl: desktopImageUrl || String(row.hero_image_url || ''),
          mobileImageUrl: obj.mobileImageUrl ? String(obj.mobileImageUrl).trim() || null : null,
          categorySlug: obj.categorySlug ? String(obj.categorySlug).trim() || null : null,
        }
      })
      .filter((x): x is HeroBannerSlide => x !== null)
    if (valid.length > 0) return valid
  }

  const desktopUrls = String(row.hero_image_url || '')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean)
  const mobileUrls = row.hero_mobile_image_url
    ? String(row.hero_mobile_image_url)
        .split(',')
        .map((u) => u.trim())
        .filter(Boolean)
    : []
  const count = Math.max(1, desktopUrls.length, mobileUrls.length)
  const fallbackDesktop = desktopUrls[0] || String(row.hero_image_url || '')
  return Array.from({ length: count }, (_, idx) => ({
    id: `hero-${idx + 1}`,
    eyebrow: String(row.hero_eyebrow || ''),
    title: String(row.hero_title || ''),
    subtitle: String(row.hero_subtitle || ''),
    desktopImageUrl: desktopUrls[idx] || fallbackDesktop,
    mobileImageUrl: mobileUrls[idx] || null,
  }))
}

function parseWeightSlabs(raw: unknown): WeightShippingSlab[] {
  if (Array.isArray(raw)) {
    return normalizeWeightSlabs(raw as WeightShippingSlab[])
  }
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        return normalizeWeightSlabs(parsed as WeightShippingSlab[])
      }
    } catch {
      // ignore invalid json
    }
  }
  return DEFAULT_WEIGHT_SHIPPING_SLABS
}

export function parseSizeVariants(raw: unknown): ProductSizeVariant[] {
  let list: unknown[] = []
  if (Array.isArray(raw)) {
    list = raw
  } else if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) list = parsed
    } catch {
      return []
    }
  }
  const clean: ProductSizeVariant[] = []
  for (const item of list) {
    if (!item || typeof item !== 'object') continue
    const obj = item as Record<string, unknown>
    const sizeLabel = String(obj.sizeLabel || '').trim()
    const price = Number(obj.price)
    if (!sizeLabel || !Number.isFinite(price) || price <= 0) continue
    clean.push({
      id: String(obj.id || sizeLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')),
      sizeLabel,
      price,
      compareAtPrice:
        obj.compareAtPrice != null && Number(obj.compareAtPrice) > 0
          ? Number(obj.compareAtPrice)
          : null,
      sku: String(obj.sku || '').trim(),
      stockQty: Number.isFinite(Number(obj.stockQty)) ? Math.max(0, Number(obj.stockQty)) : 25,
    })
  }
  return clean
}

function parseGallery(raw: unknown, primary: string): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((v): v is string => typeof v === 'string' && v.length > 0)
  }
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        return parsed.filter((v): v is string => typeof v === 'string' && v.length > 0)
      }
    } catch {
      // ignore invalid json
    }
  }
  return primary ? [primary] : []
}

function mapProductRow(row: RowDataPacket): Product {
  const primary = String(row.primary_image_url || '')
  return {
    id: Number(row.id),
    slug: String(row.slug),
    sku: String(row.sku),
    name: String(row.name),
    subtitle: String(row.subtitle),
    brandId: Number(row.brand_id),
    brandName: String(row.brand_name),
    brandSlug: String(row.brand_slug),
    categoryId: row.category_id != null ? Number(row.category_id) : null,
    categoryName: row.category_name ? String(row.category_name) : 'Uncategorized',
    categorySlug: row.category_slug ? String(row.category_slug) : '',
    parentCategoryId: row.parent_category_id != null ? Number(row.parent_category_id) : null,
    parentCategoryName: row.parent_category_name ? String(row.parent_category_name) : null,
    parentCategorySlug: row.parent_category_slug ? String(row.parent_category_slug) : null,
    price: Number(row.price),
    compareAtPrice: row.compare_at_price != null ? Number(row.compare_at_price) : null,
    packCount: row.pack_count != null ? Number(row.pack_count) : null,
    volumeLabel: String(row.volume_label || '1000 ml'),
    sizeVariants: parseSizeVariants(row.size_variants),
    cutLevel: row.cut_level != null ? Number(row.cut_level) : null,
    glossLevel: row.gloss_level != null ? Number(row.gloss_level) : null,
    description: String(row.description),
    howToUse: String(row.how_to_use),
    primaryImageUrl: primary,
    galleryUrls: parseGallery(row.gallery_urls, primary),
    stockQty: Number(row.stock_qty ?? 0),
    isNewArrival: Boolean(row.is_new_arrival),
    isBestSeller: Boolean(row.is_best_seller),
    bestSellerRank: row.best_seller_rank != null ? Number(row.best_seller_rank) : null,
    isFeatured: Boolean(row.is_featured),
    isActive: Boolean(row.is_active),
    shippingType: (row.shipping_type === 'weight_based' ? 'weight_based' : 'non_weight_based') as ShippingType,
    weight: row.weight != null && Number(row.weight) > 0 ? Number(row.weight) : null,
    weightUnit: (row.weight_unit === 'kg' ? 'kg' : 'g') as WeightUnit,
    shippingReviewRequired: Boolean(row.shipping_review_required),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
  }
}

export async function getStoreSettings(): Promise<StoreSettings> {
  await ensureHybridShippingColumns()
  const rows = await dbQuery<RowDataPacket[]>('SELECT * FROM store_settings WHERE id = 1 LIMIT 1')
  const row = rows[0]
  if (!row) {
    throw new Error('Store settings (id = 1) not found in MySQL. Run `pnpm db:setup` to initialize.')
  }
  return {
    id: Number(row.id),
    storeName: String(row.store_name),
    tagline: String(row.tagline),
    currencyCode: (row.currency_code === 'USD' ? 'USD' : 'INR') as CurrencyCode,
    currencySymbol: String(row.currency_symbol),
    freeShippingThreshold: Number(row.free_shipping_threshold),
    shippingFee: Number(row.shipping_fee),
    nonWeightShippingEnabled:
      row.non_weight_shipping_enabled !== undefined ? Boolean(row.non_weight_shipping_enabled) : true,
    nonWeightFixedCharge:
      row.non_weight_fixed_charge != null
        ? Number(row.non_weight_fixed_charge)
        : DEFAULT_NON_WEIGHT_FIXED_CHARGE,
    nonWeightFreeShippingThreshold:
      row.non_weight_free_shipping_threshold != null
        ? Number(row.non_weight_free_shipping_threshold)
        : DEFAULT_NON_WEIGHT_FREE_THRESHOLD,
    weightPricingMode: (row.weight_pricing_mode === 'slabs' ? 'slabs' : 'per_kg') as WeightPricingMode,
    weightBaseGrams:
      row.weight_base_grams != null && Number(row.weight_base_grams) > 0
        ? Number(row.weight_base_grams)
        : DEFAULT_WEIGHT_BASE_GRAMS,
    weightBaseCharge:
      row.weight_base_charge != null
        ? Number(row.weight_base_charge)
        : DEFAULT_WEIGHT_BASE_CHARGE,
    weightAdditionalKgCharge:
      row.weight_additional_kg_charge != null
        ? Number(row.weight_additional_kg_charge)
        : DEFAULT_WEIGHT_ADDITIONAL_KG_CHARGE,
    weightShippingSlabs: parseWeightSlabs(row.weight_shipping_slabs),
    announcementText: String(row.announcement_text),
    headerBadgeText: String(row.header_badge_text || ''),
    heroEyebrow: String(row.hero_eyebrow),
    heroTitle: String(row.hero_title),
    heroSubtitle: String(row.hero_subtitle),
    heroImageUrl: String(row.hero_image_url),
    heroMobileImageUrl: row.hero_mobile_image_url ? String(row.hero_mobile_image_url) : null,
    heroBanners: parseHeroBanners(row),
    offerEyebrow: String(row.offer_eyebrow || ''),
    offerTitle: String(row.offer_title || ''),
    offerSubtitle: String(row.offer_subtitle || ''),
    offerImageUrl: String(row.offer_image_url),
    offerMobileImageUrl: row.offer_mobile_image_url ? String(row.offer_mobile_image_url) : null,
    offerProductSlug: row.offer_product_slug ? String(row.offer_product_slug) : null,
    logoUrl: String(row.logo_url),
    supportEmail: String(row.support_email || ''),
    dispatchHours: String(row.dispatch_hours || ''),
    footerBadgeText: String(row.footer_badge_text || ''),
    aboutText: String(row.about_text || ''),
    aboutImageUrl: row.about_image_url ? String(row.about_image_url) : null,
    storeAddress: String(row.store_address || ''),
    socialLinks: parseSocialLinks(row.social_links),
  }
}

export async function updateStoreSettings(patch: Partial<StoreSettings>): Promise<StoreSettings> {
  await ensureHybridShippingColumns()
  const current = await getStoreSettings()
  const nextHeroBanners =
    patch.heroBanners && patch.heroBanners.length > 0
      ? patch.heroBanners
      : current.heroBanners
  const firstHero = nextHeroBanners[0]
  const next: StoreSettings = {
    ...current,
    ...patch,
    heroBanners: nextHeroBanners,
    heroEyebrow:
      patch.heroBanners && firstHero ? firstHero.eyebrow : (patch.heroEyebrow ?? current.heroEyebrow),
    heroTitle:
      patch.heroBanners && firstHero ? firstHero.title : (patch.heroTitle ?? current.heroTitle),
    heroSubtitle:
      patch.heroBanners && firstHero ? firstHero.subtitle : (patch.heroSubtitle ?? current.heroSubtitle),
    heroImageUrl:
      patch.heroBanners && nextHeroBanners.length > 0
        ? nextHeroBanners.map((b) => b.desktopImageUrl.trim()).filter(Boolean).join(', ')
        : (patch.heroImageUrl ?? current.heroImageUrl),
    heroMobileImageUrl:
      patch.heroBanners && nextHeroBanners.length > 0
        ? nextHeroBanners
            .map((b) => b.mobileImageUrl?.trim() || '')
            .filter(Boolean)
            .join(', ') || null
        : (patch.heroMobileImageUrl !== undefined ? patch.heroMobileImageUrl : current.heroMobileImageUrl),
    weightShippingSlabs:
      patch.weightShippingSlabs !== undefined
        ? normalizeWeightSlabs(patch.weightShippingSlabs)
        : current.weightShippingSlabs,
  }
  await dbExecute(
    `UPDATE store_settings SET
      store_name = ?, tagline = ?, currency_code = ?, currency_symbol = ?,
      free_shipping_threshold = ?, shipping_fee = ?,
      non_weight_shipping_enabled = ?, non_weight_fixed_charge = ?,
      non_weight_free_shipping_threshold = ?, weight_pricing_mode = ?,
      weight_base_grams = ?, weight_base_charge = ?, weight_additional_kg_charge = ?,
      weight_shipping_slabs = ?,
      announcement_text = ?,
      header_badge_text = ?, hero_eyebrow = ?, hero_title = ?, hero_subtitle = ?, hero_image_url = ?, hero_mobile_image_url = ?, hero_banners = ?,
      offer_eyebrow = ?, offer_title = ?, offer_subtitle = ?, offer_image_url = ?, offer_mobile_image_url = ?, offer_product_slug = ?,
      logo_url = ?, support_email = ?, dispatch_hours = ?, footer_badge_text = ?, about_text = ?, about_image_url = ?, store_address = ?, social_links = ?
     WHERE id = 1`,
    [
      next.storeName,
      next.tagline,
      next.currencyCode,
      next.currencySymbol,
      next.freeShippingThreshold,
      next.shippingFee,
      next.nonWeightShippingEnabled ? 1 : 0,
      next.nonWeightFixedCharge,
      next.nonWeightFreeShippingThreshold,
      next.weightPricingMode,
      next.weightBaseGrams,
      next.weightBaseCharge,
      next.weightAdditionalKgCharge,
      JSON.stringify(next.weightShippingSlabs),
      next.announcementText,
      next.headerBadgeText,
      next.heroEyebrow,
      next.heroTitle,
      next.heroSubtitle,
      next.heroImageUrl,
      next.heroMobileImageUrl?.trim() || null,
      JSON.stringify(next.heroBanners),
      next.offerEyebrow,
      next.offerTitle,
      next.offerSubtitle,
      next.offerImageUrl,
      next.offerMobileImageUrl?.trim() || null,
      next.offerProductSlug?.trim() || null,
      next.logoUrl,
      next.supportEmail,
      next.dispatchHours,
      next.footerBadgeText,
      next.aboutText,
      next.aboutImageUrl?.trim() || null,
      next.storeAddress?.trim() || '',
      JSON.stringify(next.socialLinks ?? { instagram: '', facebook: '', youtube: '', whatsapp: '' }),
    ]
  )
  return next
}

export async function getBrands(includeInactive = false): Promise<Brand[]> {
  const sql = includeInactive
    ? 'SELECT * FROM brands ORDER BY sort_order ASC, id ASC'
    : 'SELECT * FROM brands WHERE is_active = 1 ORDER BY sort_order ASC, id ASC'
  const rows = await dbQuery<RowDataPacket[]>(sql)
  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    slug: String(r.slug),
    logoUrl: r.logo_url ? String(r.logo_url) : null,
    description: r.description ? String(r.description) : null,
    isActive: Boolean(r.is_active),
    sortOrder: Number(r.sort_order),
  }))
}

export async function createBrand(input: Omit<Brand, 'id'>): Promise<Brand> {
  const res = await dbExecute(
    'INSERT INTO brands (name, slug, logo_url, description, is_active, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
    [input.name, input.slug, input.logoUrl, input.description, input.isActive ? 1 : 0, input.sortOrder]
  )
  return { ...input, id: res.insertId }
}

export async function updateBrand(id: number, patch: Partial<Omit<Brand, 'id'>>): Promise<Brand | null> {
  const rows = await dbQuery<RowDataPacket[]>('SELECT * FROM brands WHERE id = ? LIMIT 1', [id])
  const r = rows[0]
  if (!r) return null
  const next: Brand = {
    id,
    name: patch.name ?? String(r.name),
    slug: patch.slug ?? String(r.slug),
    logoUrl: patch.logoUrl !== undefined ? patch.logoUrl : r.logo_url ? String(r.logo_url) : null,
    description:
      patch.description !== undefined ? patch.description : r.description ? String(r.description) : null,
    isActive: patch.isActive !== undefined ? patch.isActive : Boolean(r.is_active),
    sortOrder: patch.sortOrder ?? Number(r.sort_order),
  }
  await dbExecute(
    'UPDATE brands SET name = ?, slug = ?, logo_url = ?, description = ?, is_active = ?, sort_order = ? WHERE id = ?',
    [next.name, next.slug, next.logoUrl, next.description, next.isActive ? 1 : 0, next.sortOrder, id]
  )
  return next
}

export async function deleteBrand(id: number): Promise<boolean> {
  const res = await dbExecute('DELETE FROM brands WHERE id = ?', [id])
  return res.affectedRows > 0
}

export async function getCategories(includeInactive = false): Promise<Category[]> {
  await ensureCategoryHierarchyColumns()
  const sql = includeInactive
    ? `SELECT c.*, p.name AS parent_name
       FROM categories c
       LEFT JOIN categories p ON p.id = c.parent_id
       ORDER BY COALESCE(c.parent_id, c.id) ASC, (c.parent_id IS NOT NULL) ASC, c.sort_order ASC, c.id ASC`
    : `SELECT c.*, p.name AS parent_name
       FROM categories c
       LEFT JOIN categories p ON p.id = c.parent_id
       WHERE c.is_active = 1 AND (c.parent_id IS NULL OR p.is_active = 1)
       ORDER BY COALESCE(c.parent_id, c.id) ASC, (c.parent_id IS NOT NULL) ASC, c.sort_order ASC, c.id ASC`
  const rows = await dbQuery<RowDataPacket[]>(sql)
  return rows.map((r) => ({
    id: Number(r.id),
    parentId: r.parent_id != null ? Number(r.parent_id) : null,
    parentName: r.parent_name ? String(r.parent_name) : null,
    name: String(r.name),
    slug: String(r.slug),
    description: r.description ? String(r.description) : null,
    imageUrl: r.parent_id != null ? null : r.image_url ? String(r.image_url) : null,
    sortOrder: Number(r.sort_order),
    isActive: Boolean(r.is_active),
  }))
}

export async function createCategory(
  input: Omit<Category, 'id' | 'parentName'>
): Promise<Category> {
  await ensureCategoryHierarchyColumns()
  const parentId = input.parentId ?? null
  const imageUrl = parentId !== null ? null : input.imageUrl
  const res = await dbExecute(
    'INSERT INTO categories (parent_id, name, slug, description, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [parentId, input.name, input.slug, input.description, imageUrl, input.sortOrder, input.isActive ? 1 : 0]
  )
  let parentName: string | null = null
  if (parentId !== null) {
    const pRows = await dbQuery<RowDataPacket[]>('SELECT name FROM categories WHERE id = ? LIMIT 1', [
      parentId,
    ])
    parentName = pRows[0]?.name ? String(pRows[0].name) : null
  }
  return { ...input, parentId, parentName, imageUrl, id: res.insertId }
}

export async function updateCategory(
  id: number,
  patch: Partial<Omit<Category, 'id' | 'parentName'>>
): Promise<Category | null> {
  await ensureCategoryHierarchyColumns()
  const rows = await dbQuery<RowDataPacket[]>('SELECT * FROM categories WHERE id = ? LIMIT 1', [id])
  const r = rows[0]
  if (!r) return null
  const nextParentId =
    patch.parentId !== undefined ? patch.parentId : r.parent_id != null ? Number(r.parent_id) : null
  const nextImageUrl =
    nextParentId !== null
      ? null
      : patch.imageUrl !== undefined
        ? patch.imageUrl
        : r.image_url
          ? String(r.image_url)
          : null
  const next: Category = {
    id,
    parentId: nextParentId,
    name: patch.name ?? String(r.name),
    slug: patch.slug ?? String(r.slug),
    description:
      patch.description !== undefined ? patch.description : r.description ? String(r.description) : null,
    imageUrl: nextImageUrl,
    sortOrder: patch.sortOrder ?? Number(r.sort_order),
    isActive: patch.isActive !== undefined ? patch.isActive : Boolean(r.is_active),
  }
  await dbExecute(
    'UPDATE categories SET parent_id = ?, name = ?, slug = ?, description = ?, image_url = ?, sort_order = ?, is_active = ? WHERE id = ?',
    [
      next.parentId,
      next.name,
      next.slug,
      next.description,
      next.imageUrl,
      next.sortOrder,
      next.isActive ? 1 : 0,
      id,
    ]
  )
  return next
}

export async function deleteCategory(id: number): Promise<boolean> {
  await dbExecute('UPDATE products SET category_id = NULL WHERE category_id = ?', [id])
  await dbExecute(
    'UPDATE products SET category_id = NULL WHERE category_id IN (SELECT id FROM (SELECT id FROM categories WHERE parent_id = ?) AS sub)',
    [id]
  )
  await dbExecute('DELETE FROM categories WHERE parent_id = ?', [id])
  const res = await dbExecute('DELETE FROM categories WHERE id = ?', [id])
  return res.affectedRows > 0
}

const PRODUCT_SELECT = `
  SELECT p.*, b.name AS brand_name, b.slug AS brand_slug,
         c.name AS category_name, c.slug AS category_slug,
         pc.id AS parent_category_id, pc.name AS parent_category_name, pc.slug AS parent_category_slug
  FROM products p
  JOIN brands b ON b.id = p.brand_id
  LEFT JOIN categories c ON c.id = p.category_id
  LEFT JOIN categories pc ON pc.id = c.parent_id
`

export async function getProducts(options?: { includeInactive?: boolean }): Promise<Product[]> {
  await ensureProductSizeVariantsColumn()
  await ensureHybridShippingColumns()
  await ensureCategoryHierarchyColumns()
  const includeInactive = options?.includeInactive ?? false
  const sql = includeInactive
    ? `${PRODUCT_SELECT} ORDER BY p.id ASC`
    : `${PRODUCT_SELECT} WHERE p.is_active = 1 ORDER BY p.id ASC`
  const rows = await dbQuery<RowDataPacket[]>(sql)
  return rows.map(mapProductRow)
}

export async function getProductById(id: number): Promise<Product | null> {
  await ensureProductSizeVariantsColumn()
  await ensureHybridShippingColumns()
  await ensureCategoryHierarchyColumns()
  const rows = await dbQuery<RowDataPacket[]>(`${PRODUCT_SELECT} WHERE p.id = ? LIMIT 1`, [id])
  return rows[0] ? mapProductRow(rows[0]) : null
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  await ensureProductSizeVariantsColumn()
  await ensureHybridShippingColumns()
  await ensureCategoryHierarchyColumns()
  const rows = await dbQuery<RowDataPacket[]>(`${PRODUCT_SELECT} WHERE p.slug = ? LIMIT 1`, [slug])
  return rows[0] ? mapProductRow(rows[0]) : null
}

export interface ProductWriteInput {
  slug: string
  sku: string
  name: string
  subtitle: string
  brandId: number
  categoryId: number | null
  price: number
  compareAtPrice: number | null
  packCount: number | null
  volumeLabel: string
  sizeVariants?: ProductSizeVariant[]
  cutLevel: number | null
  glossLevel: number | null
  description: string
  howToUse: string
  primaryImageUrl: string
  galleryUrls: string[]
  stockQty: number
  isNewArrival: boolean
  isBestSeller: boolean
  bestSellerRank: number | null
  isFeatured: boolean
  isActive: boolean
  shippingType: ShippingType
  weight: number | null
  weightUnit: WeightUnit
  shippingReviewRequired?: boolean
}

export async function createProduct(input: ProductWriteInput): Promise<Product> {
  await ensureProductSizeVariantsColumn()
  await ensureHybridShippingColumns()
  const isWeightBased = input.shippingType === 'weight_based'
  const res = await dbExecute(
    `INSERT INTO products (
      slug, sku, name, subtitle, brand_id, category_id, price, compare_at_price,
      pack_count, volume_label, size_variants, cut_level, gloss_level, description, how_to_use,
      primary_image_url, gallery_urls, stock_qty, is_new_arrival, is_best_seller,
      best_seller_rank, is_featured, is_active, shipping_type, weight, weight_unit, shipping_review_required
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.slug,
      input.sku,
      input.name,
      input.subtitle,
      input.brandId,
      input.categoryId,
      input.price,
      input.compareAtPrice,
      input.packCount,
      input.volumeLabel,
      JSON.stringify(input.sizeVariants ?? []),
      input.cutLevel,
      input.glossLevel,
      input.description,
      input.howToUse,
      input.primaryImageUrl,
      JSON.stringify(input.galleryUrls),
      input.stockQty,
      input.isNewArrival ? 1 : 0,
      input.isBestSeller ? 1 : 0,
      input.bestSellerRank,
      input.isFeatured ? 1 : 0,
      input.isActive ? 1 : 0,
      input.shippingType,
      isWeightBased ? input.weight : null,
      input.weightUnit || 'g',
      input.shippingReviewRequired ? 1 : 0,
    ]
  )
  const created = await getProductById(res.insertId)
  if (!created) throw new Error('Failed to load created product')
  return created
}

export async function updateProduct(
  id: number,
  input: Partial<ProductWriteInput>
): Promise<Product | null> {
  await ensureProductSizeVariantsColumn()
  await ensureHybridShippingColumns()
  const current = await getProductById(id)
  if (!current) return null
  const nextShippingType = input.shippingType ?? current.shippingType
  const isWeightBased = nextShippingType === 'weight_based'
  const merged: ProductWriteInput = {
    slug: input.slug ?? current.slug,
    sku: input.sku ?? current.sku,
    name: input.name ?? current.name,
    subtitle: input.subtitle ?? current.subtitle,
    brandId: input.brandId ?? current.brandId,
    categoryId: input.categoryId ?? current.categoryId,
    price: input.price ?? current.price,
    compareAtPrice:
      input.compareAtPrice !== undefined ? input.compareAtPrice : current.compareAtPrice,
    packCount: input.packCount !== undefined ? input.packCount : current.packCount,
    volumeLabel: input.volumeLabel ?? current.volumeLabel,
    sizeVariants: input.sizeVariants !== undefined ? input.sizeVariants : current.sizeVariants ?? [],
    cutLevel: input.cutLevel !== undefined ? input.cutLevel : current.cutLevel,
    glossLevel: input.glossLevel !== undefined ? input.glossLevel : current.glossLevel,
    description: input.description ?? current.description,
    howToUse: input.howToUse ?? current.howToUse,
    primaryImageUrl: input.primaryImageUrl ?? current.primaryImageUrl,
    galleryUrls: input.galleryUrls ?? current.galleryUrls,
    stockQty: input.stockQty ?? current.stockQty,
    isNewArrival: input.isNewArrival ?? current.isNewArrival,
    isBestSeller: input.isBestSeller ?? current.isBestSeller,
    bestSellerRank:
      input.bestSellerRank !== undefined ? input.bestSellerRank : current.bestSellerRank,
    isFeatured: input.isFeatured ?? current.isFeatured,
    isActive: input.isActive ?? current.isActive,
    shippingType: nextShippingType,
    weight: isWeightBased
      ? (input.weight !== undefined ? input.weight : current.weight)
      : null,
    weightUnit: input.weightUnit ?? current.weightUnit ?? 'g',
    shippingReviewRequired:
      input.shippingReviewRequired !== undefined ? input.shippingReviewRequired : false,
  }

  await dbExecute(
    `UPDATE products SET
      slug = ?, sku = ?, name = ?, subtitle = ?, brand_id = ?, category_id = ?,
      price = ?, compare_at_price = ?, pack_count = ?, volume_label = ?, size_variants = ?,
      cut_level = ?, gloss_level = ?, description = ?, how_to_use = ?,
      primary_image_url = ?, gallery_urls = ?, stock_qty = ?,
      is_new_arrival = ?, is_best_seller = ?, best_seller_rank = ?,
      is_featured = ?, is_active = ?, shipping_type = ?, weight = ?, weight_unit = ?,
      shipping_review_required = ?
     WHERE id = ?`,
    [
      merged.slug,
      merged.sku,
      merged.name,
      merged.subtitle,
      merged.brandId,
      merged.categoryId,
      merged.price,
      merged.compareAtPrice,
      merged.packCount,
      merged.volumeLabel,
      JSON.stringify(merged.sizeVariants ?? []),
      merged.cutLevel,
      merged.glossLevel,
      merged.description,
      merged.howToUse,
      merged.primaryImageUrl,
      JSON.stringify(merged.galleryUrls),
      merged.stockQty,
      merged.isNewArrival ? 1 : 0,
      merged.isBestSeller ? 1 : 0,
      merged.bestSellerRank,
      merged.isFeatured ? 1 : 0,
      merged.isActive ? 1 : 0,
      merged.shippingType,
      merged.weight,
      merged.weightUnit,
      merged.shippingReviewRequired ? 1 : 0,
      id,
    ]
  )
  return getProductById(id)
}

export async function deleteProduct(id: number): Promise<boolean> {
  const res = await dbExecute('DELETE FROM products WHERE id = ?', [id])
  return res.affectedRows > 0
}
