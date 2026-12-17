import type { Order, StoreSettings, User } from '@/types/store'
import { formatMoney } from './format'
import { logEmail } from './db/order-repo'

export function isBrevoConfigured(): boolean {
  return Boolean(process.env.BREVO_API_KEY?.trim())
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export interface BrevoSendResult {
  status: 'sent' | 'failed' | 'skipped_unconfigured'
  messageId: string | null
  error: string | null
}

export interface BrevoVerificationResult {
  configured: boolean
  connected: boolean
  accountEmail: string | null
  senderEmail: string
  senderName: string
  senderVerified: boolean
  creditsRemaining: number | null
  error: string | null
}

interface SendBrevoParams {
  toEmail: string
  toName: string
  subject: string
  htmlContent: string
  templateType: string
  orderId?: number | null
}

async function sendViaBrevo(params: SendBrevoParams): Promise<BrevoSendResult> {
  const apiKey = process.env.BREVO_API_KEY?.trim()
  const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim() || 'orders@motomaster.in'
  const senderName = process.env.BREVO_SENDER_NAME?.trim() || 'Moto Master Car Care'

  if (!apiKey) {
    await logEmail({
      orderId: params.orderId ?? null,
      recipientEmail: params.toEmail,
      templateType: params.templateType,
      subject: params.subject,
      provider: 'brevo',
      providerMessageId: null,
      status: 'skipped_unconfigured',
      errorMessage: 'BREVO_API_KEY not configured',
    })
    return {
      status: 'skipped_unconfigured',
      messageId: null,
      error: 'BREVO_API_KEY not configured',
    }
  }

  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': apiKey,
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: params.toEmail, name: params.toName }],
        subject: params.subject,
        htmlContent: params.htmlContent,
      }),
    })

    if (!res.ok) {
      const errText = await res.text()
      const truncated = errText.slice(0, 500)
      await logEmail({
        orderId: params.orderId ?? null,
        recipientEmail: params.toEmail,
        templateType: params.templateType,
        subject: params.subject,
        provider: 'brevo',
        providerMessageId: null,
        status: 'failed',
        errorMessage: truncated,
      })
      return { status: 'failed', messageId: null, error: truncated }
    }

    const data = (await res.json()) as { messageId?: string }
    const messageId = data.messageId || null
    await logEmail({
      orderId: params.orderId ?? null,
      recipientEmail: params.toEmail,
      templateType: params.templateType,
      subject: params.subject,
      provider: 'brevo',
      providerMessageId: messageId,
      status: 'sent',
      errorMessage: null,
    })
    return { status: 'sent', messageId, error: null }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown Brevo error'
    await logEmail({
      orderId: params.orderId ?? null,
      recipientEmail: params.toEmail,
      templateType: params.templateType,
      subject: params.subject,
      provider: 'brevo',
      providerMessageId: null,
      status: 'failed',
      errorMessage: msg,
    })
    return { status: 'failed', messageId: null, error: msg }
  }
}

export async function verifyBrevoConnection(): Promise<BrevoVerificationResult> {
  const apiKey = process.env.BREVO_API_KEY?.trim()
  const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim() || 'orders@motomaster.in'
  const senderName = process.env.BREVO_SENDER_NAME?.trim() || 'Moto Master Car Care'

  if (!apiKey) {
    return {
      configured: false,
      connected: false,
      accountEmail: null,
      senderEmail,
      senderName,
      senderVerified: false,
      creditsRemaining: null,
      error: 'BREVO_API_KEY is not set in environment.',
    }
  }

  try {
    const [accRes, sendersRes] = await Promise.all([
      fetch('https://api.brevo.com/v3/account', {
        headers: { 'api-key': apiKey, accept: 'application/json' },
        cache: 'no-store',
      }),
      fetch('https://api.brevo.com/v3/senders', {
        headers: { 'api-key': apiKey, accept: 'application/json' },
        cache: 'no-store',
      }),
    ])

    if (!accRes.ok) {
      const text = await accRes.text()
      return {
        configured: true,
        connected: false,
        accountEmail: null,
        senderEmail,
        senderName,
        senderVerified: false,
        creditsRemaining: null,
        error: `Brevo API returned HTTP ${accRes.status}: ${text.slice(0, 200)}`,
      }
    }

    const acc = (await accRes.json()) as {
      email?: string
      plan?: Array<{ credits?: number }>
    }
    let senderVerified = false
    if (sendersRes.ok) {
      const sData = (await sendersRes.json()) as {
        senders?: Array<{ email?: string; active?: boolean }>
      }
      senderVerified = Boolean(
        sData.senders?.some(
          (s) => s.active && s.email?.toLowerCase() === senderEmail.toLowerCase()
        )
      )
    }

    return {
      configured: true,
      connected: true,
      accountEmail: acc.email || null,
      senderEmail,
      senderName,
      senderVerified,
      creditsRemaining: acc.plan?.[0]?.credits ?? null,
      error: senderVerified
        ? null
        : `Sender "${senderEmail}" is not active/verified in Brevo Senders.`,
    }
  } catch (err) {
    return {
      configured: true,
      connected: false,
      accountEmail: null,
      senderEmail,
      senderName,
      senderVerified: false,
      creditsRemaining: null,
      error: err instanceof Error ? err.message : 'Unable to reach Brevo API',
    }
  }
}

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
}

function resolveAdminNotificationEmails(settings: StoreSettings): string[] {
  const configured = (
    process.env.ADMIN_NOTIFICATION_EMAIL ||
    process.env.BREVO_ADMIN_EMAIL ||
    ''
  )
    .split(',')
    .map((e) => e.trim())
    .filter((e) => e.includes('@'))

  const support = settings.supportEmail?.trim()
  const validSupport =
    support && support.includes('@') && support.toLowerCase() !== 'orders@motomaster.in'
      ? [support]
      : []

  const senderFallback = process.env.BREVO_SENDER_EMAIL?.trim()
  const candidates =
    configured.length > 0 || validSupport.length > 0
      ? [...configured, ...validSupport]
      : senderFallback && senderFallback.includes('@')
        ? [senderFallback]
        : []

  const seen = new Set<string>()
  const unique: string[] = []
  for (const email of candidates) {
    const key = email.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      unique.push(email)
    }
  }
  return unique
}

function buildOrderItemsHtml(order: Order, symbol: string): string {
  return order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;font-size:14px;">
          <strong>${escapeHtml(item.brandName)} ${escapeHtml(item.productName)}</strong><br/>
          <span style="color:#525252;">SKU: ${escapeHtml(item.sku)} · Qty: ${item.quantity} × ${formatMoney(item.unitPrice, order.currencyCode, symbol)}</span>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:700;font-size:14px;">
          ${formatMoney(item.lineTotal, order.currencyCode, symbol)}
        </td>
      </tr>`
    )
    .join('')
}

export async function sendAdminNewOrderEmail(
  order: Order,
  settings: StoreSettings
): Promise<void> {
  const adminEmails = resolveAdminNotificationEmails(settings)
  if (adminEmails.length === 0) return

  const symbol = order.currencyCode === 'USD' ? '$' : '₹'
  const itemsRows = buildOrderItemsHtml(order, symbol)
  const adminUrl = `${siteUrl()}/admin`

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#121212;background:#ffffff;border:1px solid #e5e7eb;">
    <div style="background:#101b2a;color:#ffffff;padding:24px 28px;">
      <p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#c6dfff;">${escapeHtml(settings.storeName)} · Admin Alert</p>
      <h1 style="margin:0;font-size:22px;">New Paid Order — ${escapeHtml(order.orderNumber)}</h1>
    </div>
    <div style="padding:28px;">
      <p style="margin:0 0 16px;font-size:15px;line-height:1.5;">
        A new order has been paid and confirmed (${order.checkoutType === 'account' ? 'Registered Customer' : 'Guest Checkout'}).
      </p>
      <div style="background:#f8fafc;padding:14px 16px;border:1px solid #e2e8f0;margin-bottom:18px;font-size:14px;line-height:1.6;">
        <strong>Customer:</strong> ${escapeHtml(order.customerName)}<br/>
        <strong>Email:</strong> ${escapeHtml(order.customerEmail)}<br/>
        <strong>Phone:</strong> ${escapeHtml(order.customerPhone)}<br/>
        ${order.razorpayPaymentId ? `<strong>Payment ID:</strong> ${escapeHtml(order.razorpayPaymentId)}<br/>` : ''}
        <strong>Shipping To:</strong> ${escapeHtml(order.shippingLine1)}${order.shippingLine2 ? ', ' + escapeHtml(order.shippingLine2) : ''}, ${escapeHtml(order.shippingCity)}, ${escapeHtml(order.shippingState)} ${escapeHtml(order.shippingPostalCode)}, ${escapeHtml(order.shippingCountry)}
        ${order.orderNotes ? `<br/><strong>Order Notes:</strong> ${escapeHtml(order.orderNotes)}` : ''}
      </div>
      <table style="width:100%;border-collapse:collapse;margin-bottom:18px;">${itemsRows}</table>
      <div style="background:#f8fafc;padding:14px 16px;border:1px solid #e2e8f0;margin-bottom:22px;">
        <p style="margin:0 0 4px;font-size:14px;">Subtotal: <strong>${formatMoney(order.subtotal, order.currencyCode, symbol)}</strong></p>
        <p style="margin:0 0 4px;font-size:14px;">Shipping: <strong>${order.shippingFee === 0 ? 'Complimentary' : formatMoney(order.shippingFee, order.currencyCode, symbol)}</strong></p>
        <p style="margin:0;font-size:16px;">Total Paid: <strong>${formatMoney(order.totalAmount, order.currencyCode, symbol)}</strong></p>
      </div>
      <a href="${adminUrl}" style="display:inline-block;background:#2346ff;color:#ffffff;text-decoration:none;padding:12px 22px;font-weight:700;font-size:14px;">Manage Order in Admin</a>
    </div>
  </div>`

  await Promise.allSettled(
    adminEmails.map((adminEmail) =>
      sendViaBrevo({
        toEmail: adminEmail,
        toName: `${settings.storeName} Admin`,
        subject: `New Order ${order.orderNumber} (${formatMoney(order.totalAmount, order.currencyCode, symbol)}) — ${order.customerName}`,
        htmlContent: html,
        templateType: 'admin_new_order',
        orderId: order.id,
      })
    )
  )
}

export async function sendOrderConfirmationEmail(order: Order, settings: StoreSettings): Promise<void> {
  const trackUrl = `${siteUrl()}/orders/track?token=${encodeURIComponent(order.trackingToken)}`
  const symbol = order.currencyCode === 'USD' ? '$' : '₹'
  const itemsRows = buildOrderItemsHtml(order, symbol)

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#121212;background:#ffffff;border:1px solid #e5e7eb;">
    <div style="background:#101b2a;color:#ffffff;padding:24px 28px;">
      <p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#c6dfff;">${escapeHtml(settings.storeName)}</p>
      <h1 style="margin:0;font-size:24px;">Order Confirmed — ${escapeHtml(order.orderNumber)}</h1>
    </div>
    <div style="padding:28px;">
      <p style="margin:0 0 16px;font-size:15px;line-height:1.5;">Hi ${escapeHtml(order.customerName)},</p>
      <p style="margin:0 0 20px;font-size:15px;line-height:1.5;">Thank you for your order! Your payment has been verified and our studio team is preparing your detailing essentials.</p>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">${itemsRows}</table>
      <div style="background:#f8fafc;padding:16px;border:1px solid #e2e8f0;margin-bottom:24px;">
        <p style="margin:0 0 6px;font-size:14px;">Subtotal: <strong>${formatMoney(order.subtotal, order.currencyCode, symbol)}</strong></p>
        <p style="margin:0 0 6px;font-size:14px;">Shipping: <strong>${order.shippingFee === 0 ? 'Complimentary' : formatMoney(order.shippingFee, order.currencyCode, symbol)}</strong></p>
        <p style="margin:0;font-size:16px;">Total Paid: <strong>${formatMoney(order.totalAmount, order.currencyCode, symbol)}</strong></p>
      </div>
      <p style="margin:0 0 18px;font-size:14px;color:#404040;">
        <strong>Shipping to:</strong><br/>
        ${escapeHtml(order.shippingLine1)}${order.shippingLine2 ? ', ' + escapeHtml(order.shippingLine2) : ''}<br/>
        ${escapeHtml(order.shippingCity)}, ${escapeHtml(order.shippingState)} ${escapeHtml(order.shippingPostalCode)}, ${escapeHtml(order.shippingCountry)}
      </p>
      <a href="${trackUrl}" style="display:inline-block;background:#2346ff;color:#ffffff;text-decoration:none;padding:12px 22px;font-weight:700;font-size:14px;">Track Your Order</a>
    </div>
  </div>`

  await Promise.allSettled([
    sendViaBrevo({
      toEmail: order.customerEmail,
      toName: order.customerName,
      subject: `Order Confirmed (${order.orderNumber}) — ${settings.storeName}`,
      htmlContent: html,
      templateType: 'order_confirmation',
      orderId: order.id,
    }),
    sendAdminNewOrderEmail(order, settings),
  ])
}

export async function sendOrderStatusEmail(
  order: Order,
  settings: StoreSettings
): Promise<BrevoSendResult> {
  const trackUrl = `${siteUrl()}/orders/track?token=${encodeURIComponent(order.trackingToken)}`
  const trackingDetails = order.trackingNumber
    ? `<div style="margin:14px 0;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;font-size:14px;">
         Carrier: <strong>${escapeHtml(order.trackingCarrier || 'Courier')}</strong><br/>
         Tracking ID: <strong>${escapeHtml(order.trackingNumber)}</strong>
       </div>`
    : ''

  const statusMeta: Record<Order['orderStatus'], { heading: string; subject: string; message: string; cta: string }> = {
    pending_payment: {
      heading: 'Awaiting Payment Confirmation',
      subject: `Order ${order.orderNumber} — Pending Payment`,
      message: `Your order <strong>${escapeHtml(order.orderNumber)}</strong> is awaiting payment confirmation.`,
      cta: 'View Order Status',
    },
    confirmed: {
      heading: 'Order Confirmed',
      subject: `Order ${order.orderNumber} Confirmed — ${settings.storeName}`,
      message: `Your order <strong>${escapeHtml(order.orderNumber)}</strong> is confirmed and queued for packing.`,
      cta: 'View Live Order Status',
    },
    processing: {
      heading: 'Order Being Prepared',
      subject: `Order ${order.orderNumber} is Being Packed — ${settings.storeName}`,
      message: `Our team is currently packing your detailing items for order <strong>${escapeHtml(order.orderNumber)}</strong>.`,
      cta: 'Track Order Progress',
    },
    shipped: {
      heading: 'Your Order Has Shipped!',
      subject: `Shipped: Order ${order.orderNumber} is on the way — ${settings.storeName}`,
      message: `Great news! Your order <strong>${escapeHtml(order.orderNumber)}</strong> has been dispatched and is on its way to ${escapeHtml(order.shippingCity)}, ${escapeHtml(order.shippingState)}.`,
      cta: 'Track Shipment',
    },
    delivered: {
      heading: 'Order Delivered!',
      subject: `Delivered: Order ${order.orderNumber} — ${settings.storeName}`,
      message: `Your order <strong>${escapeHtml(order.orderNumber)}</strong> has been delivered. Thank you for choosing ${escapeHtml(settings.storeName)}!`,
      cta: 'View Order Receipt',
    },
    cancelled: {
      heading: 'Order Cancelled',
      subject: `Order ${order.orderNumber} Cancelled — ${settings.storeName}`,
      message: `Your order <strong>${escapeHtml(order.orderNumber)}</strong> has been cancelled. If you have questions, reply to this email or contact support.`,
      cta: 'View Order Details',
    },
  }

  const meta = statusMeta[order.orderStatus]
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#121212;background:#ffffff;border:1px solid #e5e7eb;">
    <div style="background:#101b2a;color:#ffffff;padding:24px 28px;">
      <p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#c6dfff;">${escapeHtml(settings.storeName)}</p>
      <h1 style="margin:0;font-size:22px;">${meta.heading}</h1>
    </div>
    <div style="padding:28px;">
      <p style="margin:0 0 14px;font-size:15px;">Hi ${escapeHtml(order.customerName)},</p>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.5;">${meta.message}</p>
      ${trackingDetails}
      <a href="${trackUrl}" style="display:inline-block;margin-top:12px;background:#2346ff;color:#ffffff;text-decoration:none;padding:12px 22px;font-weight:700;font-size:14px;">${meta.cta}</a>
    </div>
  </div>`

  return sendViaBrevo({
    toEmail: order.customerEmail,
    toName: order.customerName,
    subject: meta.subject,
    htmlContent: html,
    templateType: `order_status_${order.orderStatus}`,
    orderId: order.id,
  })
}

export async function sendWelcomeEmail(user: User, settings: StoreSettings): Promise<void> {
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#121212;background:#ffffff;border:1px solid #e5e7eb;">
    <div style="background:#101b2a;color:#ffffff;padding:24px 28px;">
      <p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#c6dfff;">${escapeHtml(settings.storeName)}</p>
      <h1 style="margin:0;font-size:24px;">Welcome to Moto Master</h1>
    </div>
    <div style="padding:28px;">
      <p style="margin:0 0 14px;font-size:15px;">Hi ${escapeHtml(user.name)},</p>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.5;">Your Moto Master Car Care account is ready. You can now save favorite polishes &amp; compounds, store delivery addresses, and track orders effortlessly.</p>
      <a href="${siteUrl()}/account" style="display:inline-block;background:#2346ff;color:#ffffff;text-decoration:none;padding:12px 22px;font-weight:700;font-size:14px;">Go to Your Account</a>
    </div>
  </div>`

  await sendViaBrevo({
    toEmail: user.email,
    toName: user.name,
    subject: `Welcome to ${settings.storeName}`,
    htmlContent: html,
    templateType: 'welcome',
  })
}

export async function sendNewsletterWelcomeEmail(
  email: string,
  settings: StoreSettings
): Promise<void> {
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#121212;background:#ffffff;border:1px solid #e5e7eb;">
    <div style="background:#101b2a;color:#ffffff;padding:24px 28px;">
      <p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#c6dfff;">${settings.storeName}</p>
      <h1 style="margin:0;font-size:22px;">You’re subscribed to the Moto Master Dispatch</h1>
    </div>
    <div style="padding:28px;">
      <p style="margin:0 0 14px;font-size:15px;">Thank you for subscribing! You’ll receive early access to Rupes &amp; Menzerna restocks, multipack offers, and paint correction guides.</p>
      <a href="${siteUrl()}" style="display:inline-block;background:#2346ff;color:#ffffff;text-decoration:none;padding:12px 22px;font-weight:700;font-size:14px;">Explore the Catalog</a>
    </div>
  </div>`

  await sendViaBrevo({
    toEmail: email,
    toName: 'Subscriber',
    subject: `Subscribed — ${settings.storeName}`,
    htmlContent: html,
    templateType: 'newsletter_welcome',
  })
}

export async function sendBrevoTestEmail(
  toEmail: string,
  settings: StoreSettings
): Promise<BrevoSendResult> {
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#121212;background:#ffffff;border:1px solid #e5e7eb;">
    <div style="background:#101b2a;color:#ffffff;padding:24px 28px;">
      <p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#c6dfff;">${escapeHtml(settings.storeName)}</p>
      <h1 style="margin:0;font-size:22px;">Brevo Transactional Email Verified</h1>
    </div>
    <div style="padding:28px;">
      <p style="margin:0 0 14px;font-size:15px;line-height:1.5;">
        This test email confirms your Brevo API key and verified sender are working cleanly for <strong>${escapeHtml(settings.storeName)}</strong>.
      </p>
      <p style="margin:0;font-size:13px;color:#525252;">
        Order confirmations, shipping updates, customer welcome messages, and newsletter subscriptions will deliver through this configuration.
      </p>
    </div>
  </div>`

  return sendViaBrevo({
    toEmail,
    toName: 'Store Admin',
    subject: `Brevo Connection Test — ${settings.storeName}`,
    htmlContent: html,
    templateType: 'admin_test',
  })
}

export async function sendPasswordResetCodeEmail(
  user: Pick<User, 'email' | 'name'>,
  code: string,
  settings: StoreSettings
): Promise<BrevoSendResult> {
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#121212;background:#ffffff;border:1px solid #e5e7eb;">
    <div style="background:#101b2a;color:#ffffff;padding:24px 28px;">
      <p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#c6dfff;">${escapeHtml(settings.storeName)}</p>
      <h1 style="margin:0;font-size:22px;">Password Reset Verification Code</h1>
    </div>
    <div style="padding:28px;">
      <p style="margin:0 0 14px;font-size:15px;">Hi ${escapeHtml(user.name)},</p>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.5;">Use the verification code below to reset your password and set a new one. This code expires in <strong>15 minutes</strong>.</p>
      <div style="background:#f4f6f9;border:1px solid #cbd5e1;padding:18px;text-align:center;margin:0 0 20px;">
        <span style="font-family:monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#101b2a;">${escapeHtml(code)}</span>
      </div>
      <p style="margin:0;font-size:13px;color:#525252;">If you did not request a password reset, you can safely ignore this email.</p>
    </div>
  </div>`

  return sendViaBrevo({
    toEmail: user.email,
    toName: user.name,
    subject: `${code} — Password Reset Code (${settings.storeName})`,
    htmlContent: html,
    templateType: 'password_reset',
  })
}

