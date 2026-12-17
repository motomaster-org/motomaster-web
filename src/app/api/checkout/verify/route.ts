import { NextResponse } from 'next/server'
import { z } from 'zod'
import { sendOrderConfirmationEmail } from '@/lib/brevo'
import { getStoreSettings } from '@/lib/db/catalog-repo'
import { getOrderById, markOrderPaid } from '@/lib/db/order-repo'
import { isRazorpayConfigured, verifyRazorpaySignature } from '@/lib/razorpay'

const verifySchema = z.object({
  orderId: z.number().int().positive(),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
  demoConfirm: z.boolean().optional(),
})

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const parsed = verifySchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid payment verification payload.' }, { status: 400 })
    }

    const existing = await getOrderById(parsed.data.orderId)
    if (!existing) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
    }

    const razorpayEnabled = isRazorpayConfigured()
    if (razorpayEnabled) {
      const valid = verifyRazorpaySignature({
        razorpayOrderId: parsed.data.razorpayOrderId,
        razorpayPaymentId: parsed.data.razorpayPaymentId,
        razorpaySignature: parsed.data.razorpaySignature,
      })
      if (!valid) {
        return NextResponse.json({ error: 'Razorpay signature verification failed.' }, { status: 400 })
      }
    } else if (!parsed.data.demoConfirm || existing.paymentProvider !== 'razorpay_demo') {
      return NextResponse.json({ error: 'Razorpay is not configured.' }, { status: 400 })
    }

    const wasAlreadyPaid = existing.paymentStatus === 'paid'

    const updated = await markOrderPaid({
      orderId: existing.id,
      razorpayOrderId: parsed.data.razorpayOrderId,
      razorpayPaymentId: parsed.data.razorpayPaymentId,
      razorpaySignature: parsed.data.razorpaySignature,
    })

    if (!updated) {
      return NextResponse.json({ error: 'Failed to update order status.' }, { status: 500 })
    }

    if (!wasAlreadyPaid) {
      const settings = await getStoreSettings()
      await sendOrderConfirmationEmail(updated, settings)
    }

    return NextResponse.json({ order: updated })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Payment verification error.' },
      { status: 500 }
    )
  }
}

