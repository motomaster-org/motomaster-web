import crypto from 'node:crypto'
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise'
import type {
  CurrencyCode,
  EmailLog,
  MediaAsset,
  Order,
  OrderItem,
  OrderStatus,
  PaymentStatus,
  ShippingType,
  WeightUnit,
} from '@/types/store'
import { destroyFromCloudinary, extractCloudinaryPublicId } from '@/lib/cloudinary'
import { calculateHybridShipping, toGrams, type ShippingLineInput } from '@/lib/shipping'
import { dbExecute, dbQuery, withTransaction } from './pool'
import { getStoreSettings, parseSizeVariants } from './catalog-repo'

let ensuredOrderHybridCols = false

async function ensureOrderHybridShippingColumns(): Promise<void> {
  if (ensuredOrderHybridCols) return
  try {
    const orderCols = await dbQuery<RowDataPacket[]>('SHOW COLUMNS FROM orders')
    const oNames = new Set(orderCols.map((c) => String(c.Field)))
    if (!oNames.has('weight_shipping_fee')) {
      await dbExecute('ALTER TABLE orders ADD COLUMN weight_shipping_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00')
    }
    if (!oNames.has('non_weight_shipping_fee')) {
      await dbExecute('ALTER TABLE orders ADD COLUMN non_weight_shipping_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00')
    }
    if (!oNames.has('total_shipping_weight_grams')) {
      await dbExecute('ALTER TABLE orders ADD COLUMN total_shipping_weight_grams DECIMAL(12,2) NOT NULL DEFAULT 0.00')
    }
    if (!oNames.has('non_weight_shipping_free')) {
      await dbExecute('ALTER TABLE orders ADD COLUMN non_weight_shipping_free TINYINT(1) NOT NULL DEFAULT 0')
    }

    const itemCols = await dbQuery<RowDataPacket[]>('SHOW COLUMNS FROM order_items')
    const iNames = new Set(itemCols.map((c) => String(c.Field)))
    if (!iNames.has('shipping_type')) {
      await dbExecute(
        "ALTER TABLE order_items ADD COLUMN shipping_type ENUM('weight_based', 'non_weight_based') NOT NULL DEFAULT 'non_weight_based'"
      )
    }
    if (!iNames.has('unit_weight_grams')) {
      await dbExecute('ALTER TABLE order_items ADD COLUMN unit_weight_grams DECIMAL(10,2) NULL')
    }

    ensuredOrderHybridCols = true
  } catch (err) {
    console.warn('[ensureOrderHybridShippingColumns warning]', err)
  }
}

function mapOrderItemRow(r: RowDataPacket): OrderItem {
  return {
    id: Number(r.id),
    orderId: Number(r.order_id),
    productId: r.product_id != null ? Number(r.product_id) : null,
    productName: String(r.product_name),
    brandName: String(r.brand_name),
    sku: String(r.sku),
    packCount: r.pack_count != null ? Number(r.pack_count) : null,
    imageUrl: String(r.image_url),
    unitPrice: Number(r.unit_price),
    quantity: Number(r.quantity),
    lineTotal: Number(r.line_total),
    shippingType: (r.shipping_type === 'weight_based' ? 'weight_based' : 'non_weight_based') as ShippingType,
    unitWeightGrams: r.unit_weight_grams != null ? Number(r.unit_weight_grams) : null,
  }
}

function mapOrderRow(r: RowDataPacket, items: OrderItem[]): Order {
  return {
    id: Number(r.id),
    orderNumber: String(r.order_number),
    trackingToken: String(r.tracking_token),
    userId: r.user_id != null ? Number(r.user_id) : null,
    checkoutType: r.checkout_type === 'account' ? 'account' : 'guest',
    customerName: String(r.customer_name),
    customerEmail: String(r.customer_email),
    customerPhone: String(r.customer_phone),
    shippingLine1: String(r.shipping_line1),
    shippingLine2: r.shipping_line2 ? String(r.shipping_line2) : null,
    shippingCity: String(r.shipping_city),
    shippingState: String(r.shipping_state),
    shippingPostalCode: String(r.shipping_postal_code),
    shippingCountry: String(r.shipping_country),
    orderNotes: r.order_notes ? String(r.order_notes) : null,
    currencyCode: (r.currency_code === 'USD' ? 'USD' : 'INR') as CurrencyCode,
    subtotal: Number(r.subtotal),
    shippingFee: Number(r.shipping_fee),
    weightShippingFee: Number(r.weight_shipping_fee ?? 0),
    nonWeightShippingFee: Number(r.non_weight_shipping_fee ?? 0),
    totalShippingWeightGrams: Number(r.total_shipping_weight_grams ?? 0),
    nonWeightShippingFree: Boolean(r.non_weight_shipping_free),
    discountAmount: Number(r.discount_amount),
    totalAmount: Number(r.total_amount),
    paymentProvider: r.payment_provider === 'razorpay_demo' ? 'razorpay_demo' : 'razorpay',
    paymentStatus: r.payment_status as PaymentStatus,
    razorpayOrderId: r.razorpay_order_id ? String(r.razorpay_order_id) : null,
    razorpayPaymentId: r.razorpay_payment_id ? String(r.razorpay_payment_id) : null,
    orderStatus: r.order_status as OrderStatus,
    trackingNumber: r.tracking_number ? String(r.tracking_number) : null,
    trackingCarrier: r.tracking_carrier ? String(r.tracking_carrier) : null,
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
    items,
  }
}

function generateOrderNumber(): string {
  const year = new Date().getFullYear()
  const rand = crypto.randomInt(100000, 999999)
  return `MM-${year}-${rand}`
}

export interface CreateOrderInput {
  userId: number | null
  checkoutType: 'account' | 'guest'
  customerName: string
  customerEmail: string
  customerPhone: string
  shippingLine1: string
  shippingLine2?: string | null
  shippingCity: string
  shippingState: string
  shippingPostalCode: string
  shippingCountry: string
  orderNotes?: string | null
  items: Array<{ productId: number; quantity: number; variantId?: string | null }>
  paymentProvider: 'razorpay' | 'razorpay_demo'
}

export async function createOrderDraft(input: CreateOrderInput): Promise<Order> {
  await ensureOrderHybridShippingColumns()
  const settings = await getStoreSettings()
  const orderNumber = generateOrderNumber()
  const trackingToken = crypto.randomBytes(20).toString('hex')

  return withTransaction(async (conn) => {
    const resolvedItems: Array<Omit<OrderItem, 'id' | 'orderId'>> = []
    const shippingInputs: ShippingLineInput[] = []

    for (const reqItem of input.items) {
      const [rows] = await conn.query<RowDataPacket[]>(
        `SELECT p.*, b.name AS brand_name
         FROM products p
         JOIN brands b ON b.id = p.brand_id
         WHERE p.id = ? AND p.is_active = 1
         LIMIT 1`,
        [reqItem.productId]
      )
      const p = rows[0]
      if (!p) throw new Error(`Product #${reqItem.productId} is unavailable.`)
      const variants = parseSizeVariants(p.size_variants)
      const matchedVariant = reqItem.variantId
        ? variants.find((v) => v.id === reqItem.variantId) || null
        : null
      const stock = matchedVariant ? matchedVariant.stockQty : Number(p.stock_qty)
      const displayName = matchedVariant
        ? `${String(p.name)} (${matchedVariant.sizeLabel})`
        : String(p.name)
      if (stock < reqItem.quantity) {
        throw new Error(`Insufficient stock for ${displayName}. Only ${stock} left.`)
      }
      const unitPrice = matchedVariant ? matchedVariant.price : Number(p.price)
      const lineTotal = Number((unitPrice * reqItem.quantity).toFixed(2))
      const shippingType: ShippingType =
        p.shipping_type === 'weight_based' ? 'weight_based' : 'non_weight_based'
      const weight = p.weight != null && Number(p.weight) > 0 ? Number(p.weight) : null
      const weightUnit: WeightUnit = p.weight_unit === 'kg' ? 'kg' : 'g'
      const unitWeightGrams =
        shippingType === 'weight_based' && weight != null ? toGrams(weight, weightUnit) : null

      shippingInputs.push({
        unitPrice,
        quantity: reqItem.quantity,
        shippingType,
        weight,
        weightUnit,
      })

      resolvedItems.push({
        productId: Number(p.id),
        productName: displayName,
        brandName: String(p.brand_name),
        sku: matchedVariant?.sku || String(p.sku),
        packCount: p.pack_count != null ? Number(p.pack_count) : null,
        imageUrl: String(p.primary_image_url),
        unitPrice,
        quantity: reqItem.quantity,
        lineTotal,
        shippingType,
        unitWeightGrams,
      })
    }

    const shippingCalc = calculateHybridShipping(shippingInputs, settings)
    const subtotal = shippingCalc.subtotal
    const shippingFee = shippingCalc.totalShippingFee
    const totalAmount = shippingCalc.totalAmount

    const [orderResult] = await conn.execute<ResultSetHeader>(
      `INSERT INTO orders (
        order_number, tracking_token, user_id, checkout_type, customer_name, customer_email,
        customer_phone, shipping_line1, shipping_line2, shipping_city, shipping_state,
        shipping_postal_code, shipping_country, order_notes, currency_code, subtotal,
        shipping_fee, weight_shipping_fee, non_weight_shipping_fee, total_shipping_weight_grams,
        non_weight_shipping_free, discount_amount, total_amount, payment_provider, payment_status, order_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'pending', 'pending_payment')`,
      [
        orderNumber,
        trackingToken,
        input.userId,
        input.checkoutType,
        input.customerName.trim(),
        input.customerEmail.trim().toLowerCase(),
        input.customerPhone.trim(),
        input.shippingLine1.trim(),
        input.shippingLine2?.trim() || null,
        input.shippingCity.trim(),
        input.shippingState.trim(),
        input.shippingPostalCode.trim(),
        input.shippingCountry.trim() || 'India',
        input.orderNotes?.trim() || null,
        settings.currencyCode,
        subtotal,
        shippingFee,
        shippingCalc.weightShippingFee,
        shippingCalc.nonWeightShippingFee,
        shippingCalc.totalWeightGrams,
        shippingCalc.nonWeightShippingFree ? 1 : 0,
        totalAmount,
        input.paymentProvider,
      ]
    )

    const orderId = orderResult.insertId
    for (const item of resolvedItems) {
      await conn.execute(
        `INSERT INTO order_items (
          order_id, product_id, product_name, brand_name, sku, pack_count, image_url,
          unit_price, quantity, line_total, shipping_type, unit_weight_grams
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          item.productId,
          item.productName,
          item.brandName,
          item.sku,
          item.packCount,
          item.imageUrl,
          item.unitPrice,
          item.quantity,
          item.lineTotal,
          item.shippingType || 'non_weight_based',
          item.unitWeightGrams ?? null,
        ]
      )
    }

    const [orderRows] = await conn.query<RowDataPacket[]>('SELECT * FROM orders WHERE id = ?', [
      orderId,
    ])
    const [itemRows] = await conn.query<RowDataPacket[]>(
      'SELECT * FROM order_items WHERE order_id = ?',
      [orderId]
    )
    return mapOrderRow(orderRows[0], itemRows.map(mapOrderItemRow))
  })
}

export async function attachRazorpayOrderId(orderId: number, razorpayOrderId: string): Promise<void> {
  await dbExecute('UPDATE orders SET razorpay_order_id = ? WHERE id = ?', [
    razorpayOrderId,
    orderId,
  ])
}

export async function markOrderPaid(params: {
  orderId: number
  razorpayOrderId: string
  razorpayPaymentId: string
  razorpaySignature: string
}): Promise<Order | null> {
  return withTransaction(async (conn) => {
    const [orderRows] = await conn.query<RowDataPacket[]>(
      'SELECT * FROM orders WHERE id = ? FOR UPDATE',
      [params.orderId]
    )
    const row = orderRows[0]
    if (!row) return null

    if (row.payment_status !== 'paid') {
      const [itemRows] = await conn.query<RowDataPacket[]>(
        'SELECT * FROM order_items WHERE order_id = ?',
        [params.orderId]
      )
      for (const item of itemRows) {
        if (item.product_id) {
          await conn.execute(
            'UPDATE products SET stock_qty = GREATEST(0, stock_qty - ?) WHERE id = ?',
            [Number(item.quantity), Number(item.product_id)]
          )
        }
      }
    }

    await conn.execute(
      `UPDATE orders
       SET payment_status = 'paid',
           order_status = CASE WHEN order_status = 'pending_payment' THEN 'confirmed' ELSE order_status END,
           razorpay_order_id = ?,
           razorpay_payment_id = ?,
           razorpay_signature = ?
       WHERE id = ?`,
      [params.razorpayOrderId, params.razorpayPaymentId, params.razorpaySignature, params.orderId]
    )

    const [updatedRows] = await conn.query<RowDataPacket[]>('SELECT * FROM orders WHERE id = ?', [
      params.orderId,
    ])
    const [items] = await conn.query<RowDataPacket[]>(
      'SELECT * FROM order_items WHERE order_id = ?',
      [params.orderId]
    )
    return mapOrderRow(updatedRows[0], items.map(mapOrderItemRow))
  })
}

async function hydrateOrders(orderRows: RowDataPacket[]): Promise<Order[]> {
  if (!orderRows.length) return []
  const ids = orderRows.map((r) => Number(r.id))
  const placeholders = ids.map(() => '?').join(',')
  const itemRows = await dbQuery<RowDataPacket[]>(
    `SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`,
    ids
  )
  const itemsByOrder = new Map<number, OrderItem[]>()
  for (const r of itemRows) {
    const item = mapOrderItemRow(r)
    const list = itemsByOrder.get(item.orderId) || []
    list.push(item)
    itemsByOrder.set(item.orderId, list)
  }
  return orderRows.map((r) => mapOrderRow(r, itemsByOrder.get(Number(r.id)) || []))
}

export async function getOrderById(id: number): Promise<Order | null> {
  const rows = await dbQuery<RowDataPacket[]>('SELECT * FROM orders WHERE id = ? LIMIT 1', [id])
  const hydrated = await hydrateOrders(rows)
  return hydrated[0] ?? null
}

export async function getOrderByToken(token: string): Promise<Order | null> {
  const rows = await dbQuery<RowDataPacket[]>(
    'SELECT * FROM orders WHERE tracking_token = ? LIMIT 1',
    [token]
  )
  const hydrated = await hydrateOrders(rows)
  return hydrated[0] ?? null
}

export async function getOrderByNumberAndEmail(
  orderNumber: string,
  email: string
): Promise<Order | null> {
  const num = orderNumber.trim().toUpperCase()
  const mail = email.trim().toLowerCase()
  const rows = await dbQuery<RowDataPacket[]>(
    'SELECT * FROM orders WHERE UPPER(order_number) = ? AND LOWER(customer_email) = ? LIMIT 1',
    [num, mail]
  )
  const hydrated = await hydrateOrders(rows)
  return hydrated[0] ?? null
}

export async function getOrderByRazorpayOrderId(razorpayOrderId: string): Promise<Order | null> {
  const rows = await dbQuery<RowDataPacket[]>(
    'SELECT * FROM orders WHERE razorpay_order_id = ? LIMIT 1',
    [razorpayOrderId]
  )
  const hydrated = await hydrateOrders(rows)
  return hydrated[0] ?? null
}

export async function getOrdersByUserId(userId: number): Promise<Order[]> {
  const rows = await dbQuery<RowDataPacket[]>(
    'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
    [userId]
  )
  return hydrateOrders(rows)
}

export async function listAllOrders(): Promise<Order[]> {
  const rows = await dbQuery<RowDataPacket[]>(
    'SELECT * FROM orders ORDER BY created_at DESC LIMIT 250'
  )
  return hydrateOrders(rows)
}

export async function updateOrderStatus(params: {
  orderId: number
  orderStatus: OrderStatus
  paymentStatus?: PaymentStatus
  trackingNumber?: string | null
  trackingCarrier?: string | null
}): Promise<Order | null> {
  await dbExecute(
    `UPDATE orders
     SET order_status = ?,
         payment_status = COALESCE(?, payment_status),
         tracking_number = COALESCE(?, tracking_number),
         tracking_carrier = COALESCE(?, tracking_carrier)
     WHERE id = ?`,
    [
      params.orderStatus,
      params.paymentStatus ?? null,
      params.trackingNumber ?? null,
      params.trackingCarrier ?? null,
      params.orderId,
    ]
  )
  return getOrderById(params.orderId)
}

export async function logEmail(entry: Omit<EmailLog, 'id' | 'createdAt'>): Promise<void> {
  await dbExecute(
    `INSERT INTO email_logs (order_id, recipient_email, template_type, subject, provider, provider_message_id, status, error_message)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      entry.orderId,
      entry.recipientEmail,
      entry.templateType,
      entry.subject,
      entry.provider,
      entry.providerMessageId,
      entry.status,
      entry.errorMessage,
    ]
  )
}

export async function listEmailLogs(): Promise<EmailLog[]> {
  const rows = await dbQuery<RowDataPacket[]>(
    'SELECT * FROM email_logs ORDER BY created_at DESC LIMIT 100'
  )
  return rows.map((r) => ({
    id: Number(r.id),
    orderId: r.order_id != null ? Number(r.order_id) : null,
    recipientEmail: String(r.recipient_email),
    templateType: String(r.template_type),
    subject: String(r.subject),
    provider: String(r.provider),
    providerMessageId: r.provider_message_id ? String(r.provider_message_id) : null,
    status: r.status as EmailLog['status'],
    errorMessage: r.error_message ? String(r.error_message) : null,
    createdAt: new Date(r.created_at).toISOString(),
  }))
}

export async function recordMediaAsset(
  asset: Omit<MediaAsset, 'id' | 'createdAt'>
): Promise<MediaAsset> {
  const res = await dbExecute(
    'INSERT INTO media_assets (public_id, url, folder, width, height, format, bytes) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [
      asset.publicId,
      asset.url,
      asset.folder,
      asset.width,
      asset.height,
      asset.format,
      asset.bytes,
    ]
  )
  return {
    ...asset,
    id: res.insertId,
    createdAt: new Date().toISOString(),
  }
}

export async function listMediaAssets(): Promise<MediaAsset[]> {
  const rows = await dbQuery<RowDataPacket[]>(
    'SELECT * FROM media_assets ORDER BY created_at DESC LIMIT 100'
  )
  return rows.map((r) => ({
    id: Number(r.id),
    publicId: String(r.public_id),
    url: String(r.url),
    folder: String(r.folder),
    width: r.width != null ? Number(r.width) : null,
    height: r.height != null ? Number(r.height) : null,
    format: r.format ? String(r.format) : null,
    bytes: r.bytes != null ? Number(r.bytes) : null,
    createdAt: new Date(r.created_at).toISOString(),
  }))
}

export async function getMediaAssetById(id: number): Promise<MediaAsset | null> {
  const rows = await dbQuery<RowDataPacket[]>('SELECT * FROM media_assets WHERE id = ? LIMIT 1', [
    id,
  ])
  const r = rows[0]
  if (!r) return null
  return {
    id: Number(r.id),
    publicId: String(r.public_id),
    url: String(r.url),
    folder: String(r.folder),
    width: r.width != null ? Number(r.width) : null,
    height: r.height != null ? Number(r.height) : null,
    format: r.format ? String(r.format) : null,
    bytes: r.bytes != null ? Number(r.bytes) : null,
    createdAt: new Date(r.created_at).toISOString(),
  }
}

export async function findMediaReference(url: string): Promise<string | null> {
  const prodRows = await dbQuery<RowDataPacket[]>(
    'SELECT id, name, primary_image_url, gallery_urls FROM products'
  )
  for (const p of prodRows) {
    if (String(p.primary_image_url) === url) {
      return `product "${String(p.name)}"`
    }
    if (p.gallery_urls) {
      const gallery =
        typeof p.gallery_urls === 'string'
          ? (JSON.parse(p.gallery_urls) as unknown[])
          : Array.isArray(p.gallery_urls)
            ? p.gallery_urls
            : []
      if (gallery.some((g) => g === url)) {
        return `product "${String(p.name)}" gallery`
      }
    }
  }

  const catRows = await dbQuery<RowDataPacket[]>(
    'SELECT name FROM categories WHERE image_url = ? LIMIT 1',
    [url]
  )
  if (catRows[0]) return `category "${String(catRows[0].name)}"`

  const brandRows = await dbQuery<RowDataPacket[]>(
    'SELECT name FROM brands WHERE logo_url = ? LIMIT 1',
    [url]
  )
  if (brandRows[0]) return `brand "${String(brandRows[0].name)}"`

  const likePattern = `%${url}%`
  const setRows = await dbQuery<RowDataPacket[]>(
    `SELECT id FROM store_settings
     WHERE hero_image_url LIKE ?
        OR hero_mobile_image_url LIKE ?
        OR CAST(hero_banners AS CHAR) LIKE ?
        OR offer_image_url = ?
        OR offer_mobile_image_url = ?
        OR about_image_url = ?
        OR logo_url = ?
     LIMIT 1`,
    [likePattern, likePattern, likePattern, url, url, url, url]
  )
  if (setRows[0]) return 'store settings'

  return null
}

export async function deleteMediaAssetById(id: number): Promise<boolean> {
  const asset = await getMediaAssetById(id)
  if (!asset) return false
  try {
    await destroyFromCloudinary(asset.publicId)
  } catch (err) {
    console.error('[cloudinary destroy warning]', err)
  }
  const res = await dbExecute('DELETE FROM media_assets WHERE id = ?', [id])
  return res.affectedRows > 0
}

export async function cleanupUnusedCloudinaryAsset(url: string): Promise<boolean> {
  if (!url || !url.includes('res.cloudinary.com')) return false
  const stillUsedBy = await findMediaReference(url)
  if (stillUsedBy) return false

  const rows = await dbQuery<RowDataPacket[]>(
    'SELECT id, public_id FROM media_assets WHERE url = ? LIMIT 1',
    [url]
  )
  const publicId = rows[0] ? String(rows[0].public_id) : extractCloudinaryPublicId(url)
  if (publicId) {
    try {
      await destroyFromCloudinary(publicId)
    } catch (err) {
      console.error('[cloudinary cleanup warning]', err)
    }
  }
  await dbExecute('DELETE FROM media_assets WHERE url = ?', [url])
  return true
}

export async function subscribeNewsletterEmail(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase()
  await dbExecute(
    `INSERT INTO newsletter_subscribers (email, status)
     VALUES (?, 'subscribed')
     ON DUPLICATE KEY UPDATE status = 'subscribed'`,
    [normalized]
  )
}
