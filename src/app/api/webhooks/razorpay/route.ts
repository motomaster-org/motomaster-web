import { NextResponse } from 'next/server'
import { sendOrderConfirmationEmail } from '@/lib/brevo'
import { getStoreSettings } from '@/lib/db/catalog-repo'
import { getOrderByRazorpayOrderId, markOrderPaid } from '@/lib/db/order-repo'
import { verifyRazorpayWebhookSignature } from '@/lib/razorpay'

export async function POST(req: Request) {
  const signature = req.headers.get('x-razorpay-signature')
  if (!signature) {
    return NextResponse.json({ error: 'Missing webhook signature' }, { status: 400 })
  }

  const rawBody = await req.text()
  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 })
  }

  let event: {
    event?: string
    payload?: {
      payment?: {
        entity?: {
          id?: string
          order_id?: string
        }
      }
    }
  }
  try {
    event = JSON.parse(rawBody) as typeof event
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 })
  }

  if (event.event === 'payment.captured') {
    const paymentEntity = event.payload?.payment?.entity
    const rpOrderId = paymentEntity?.order_id
    const rpPaymentId = paymentEntity?.id
    if (rpOrderId && rpPaymentId) {
      const order = await getOrderByRazorpayOrderId(rpOrderId)
      if (order && order.paymentStatus !== 'paid') {
        const updated = await markOrderPaid({
          orderId: order.id,
          razorpayOrderId: rpOrderId,
          razorpayPaymentId: rpPaymentId,
          razorpaySignature: signature,
        })
        if (updated) {
          const settings = await getStoreSettings()
          await sendOrderConfirmationEmail(updated, settings)
        }
      }
    }
  }

  return NextResponse.json({ received: true })
}

