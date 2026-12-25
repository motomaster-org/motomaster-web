import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getOrderByNumberAndEmail, getOrderByToken } from '@/lib/db/order-repo'
import { enforceRateLimit } from '@/lib/rate-limit'

export async function GET(req: Request) {
  const limited = enforceRateLimit(req, {
    keyPrefix: 'orders-track',
    limit: 20,
    windowMs: 10 * 60 * 1000,
  })
  if (limited) return limited

  const { searchParams } = new URL(req.url)
  const token = searchParams.get('token')?.trim()
  if (!token) {
    return NextResponse.json({ error: 'Tracking token is required.' }, { status: 400 })
  }
  const order = await getOrderByToken(token)
  if (!order) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
  }
  return NextResponse.json({ order })
}

const lookupSchema = z.object({
  orderNumber: z.string().trim().min(3, 'Enter your order number.'),
  email: z.string().trim().email('Enter the email used at checkout.'),
})

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, {
    keyPrefix: 'orders-track',
    limit: 20,
    windowMs: 10 * 60 * 1000,
  })
  if (limited) return limited

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 })
  }

  const parsed = lookupSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid order lookup details.' },
      { status: 400 }
    )
  }

  const order = await getOrderByNumberAndEmail(parsed.data.orderNumber, parsed.data.email)
  if (!order) {
    return NextResponse.json(
      { error: 'No matching order found. Please check your order number and email.' },
      { status: 404 }
    )
  }
  return NextResponse.json({ order })
}

