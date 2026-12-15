import crypto from 'node:crypto'
import Razorpay from 'razorpay'
import type { CurrencyCode } from '@/types/store'

export function isRazorpayConfigured(): boolean {
  return Boolean(process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim())
}

export function getRazorpayPublicKey(): string | null {
  return process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() || process.env.RAZORPAY_KEY_ID?.trim() || null
}

function getRazorpayClient(): Razorpay {
  if (!isRazorpayConfigured()) {
    throw new Error('Razorpay is not configured.')
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID!.trim(),
    key_secret: process.env.RAZORPAY_KEY_SECRET!.trim(),
  })
}

export async function createRazorpayOrder(params: {
  amount: number
  currency: CurrencyCode
  receipt: string
  notes?: Record<string, string>
}): Promise<{ id: string; amount: number; currency: string }> {
  const client = getRazorpayClient()
  const subunitAmount = Math.round(params.amount * 100)
  const order = await client.orders.create({
    amount: subunitAmount,
    currency: params.currency,
    receipt: params.receipt,
    notes: params.notes,
  })
  return {
    id: order.id,
    amount: Number(order.amount),
    currency: order.currency,
  }
}

export function verifyRazorpaySignature(params: {
  razorpayOrderId: string
  razorpayPaymentId: string
  razorpaySignature: string
}): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim()
  if (!secret) return false
  const body = `${params.razorpayOrderId}|${params.razorpayPaymentId}`
  const expected = crypto.createHmac('sha256', secret).update(body).digest('hex')
  const a = Buffer.from(expected, 'utf8')
  const b = Buffer.from(params.razorpaySignature, 'utf8')
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

export function verifyRazorpayWebhookSignature(rawBody: string, signature: string): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim()
  if (!secret) return false
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex')
  const a = Buffer.from(expected, 'utf8')
  const b = Buffer.from(signature, 'utf8')
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

export async function fetchRazorpayOrderPayments(razorpayOrderId: string): Promise<
  Array<{
    id: string
    status: string
    amount: number
    method: string | null
    email: string | null
    errorDescription: string | null
  }>
> {
  const client = getRazorpayClient()
  const res = await client.orders.fetchPayments(razorpayOrderId)
  return (res.items || []).map((p) => ({
    id: String(p.id),
    status: String(p.status),
    amount: Number(p.amount) / 100,
    method: p.method ? String(p.method) : null,
    email: p.email ? String(p.email) : null,
    errorDescription: p.error_description ? String(p.error_description) : null,
  }))
}

