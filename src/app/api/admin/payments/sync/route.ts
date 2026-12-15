import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminUser } from '@/lib/auth'
import { sendOrderConfirmationEmail } from '@/lib/brevo'
import { getStoreSettings } from '@/lib/db/catalog-repo'
import { getOrderById, markOrderPaid, updateOrderStatus } from '@/lib/db/order-repo'
import { fetchRazorpayOrderPayments, isRazorpayConfigured } from '@/lib/razorpay'

const syncSchema = z.object({
  orderId: z.number().int().positive(),
  action: z.enum(['verify_razorpay', 'mark_paid', 'mark_failed']),
})

export async function POST(req: Request) {
  try {
    await requireAdminUser()
    const body = await req.json()
    const parsed = syncSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid payment action payload.' }, { status: 400 })
    }

    const order = await getOrderById(parsed.data.orderId)
    if (!order) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
    }

    if (parsed.data.action === 'verify_razorpay') {
      if (!isRazorpayConfigured()) {
        return NextResponse.json(
          { error: 'Razorpay live/test keys are not configured in .env.' },
          { status: 400 }
        )
      }
      if (!order.razorpayOrderId || order.razorpayOrderId.startsWith('order_demo_')) {
        return NextResponse.json(
          { error: 'This order does not have a live Razorpay order ID.' },
          { status: 400 }
        )
      }

      const attempts = await fetchRazorpayOrderPayments(order.razorpayOrderId)
      const captured = attempts.find((a) => a.status === 'captured')
      if (captured) {
        const wasPaid = order.paymentStatus === 'paid'
        const updated = await markOrderPaid({
          orderId: order.id,
          razorpayOrderId: order.razorpayOrderId,
          razorpayPaymentId: captured.id,
          razorpaySignature: 'admin_verified_via_razorpay_api',
        })
        if (updated && !wasPaid) {
          const settings = await getStoreSettings()
          await sendOrderConfirmationEmail(updated, settings)
        }
        return NextResponse.json({
          order: updated ?? order,
          razorpayStatus: 'captured',
          message: `Razorpay payment ${captured.id} verified as succeeded.`,
        })
      }

      const latest = attempts[0]
      if (latest?.status === 'failed' && order.paymentStatus === 'pending') {
        const updated = await updateOrderStatus({
          orderId: order.id,
          orderStatus: order.orderStatus,
          paymentStatus: 'failed',
        })
        return NextResponse.json({
          order: updated ?? order,
          razorpayStatus: 'failed',
          message: latest.errorDescription || 'Latest Razorpay payment attempt failed.',
        })
      }

      return NextResponse.json({
        order,
        razorpayStatus: latest?.status || 'no_payment_attempts',
        message: latest
          ? `Razorpay latest payment status is "${latest.status}" (not captured yet).`
          : 'No payment attempts recorded on Razorpay for this order yet.',
      })
    }

    if (parsed.data.action === 'mark_paid') {
      const wasPaid = order.paymentStatus === 'paid'
      const updated = await markOrderPaid({
        orderId: order.id,
        razorpayOrderId: order.razorpayOrderId || `admin_order_${order.orderNumber}`,
        razorpayPaymentId: order.razorpayPaymentId || `admin_pay_${order.orderNumber}`,
        razorpaySignature: 'admin_manual_reconcile',
      })
      if (!updated) {
        return NextResponse.json({ error: 'Unable to update order payment status.' }, { status: 500 })
      }
      if (!wasPaid) {
        const settings = await getStoreSettings()
        await sendOrderConfirmationEmail(updated, settings)
      }
      return NextResponse.json({
        order: updated,
        message: `Marked ${order.orderNumber} payment as succeeded.`,
      })
    }

    const updated = await updateOrderStatus({
      orderId: order.id,
      orderStatus: order.orderStatus === 'confirmed' ? 'pending_payment' : order.orderStatus,
      paymentStatus: 'failed',
    })
    return NextResponse.json({
      order: updated ?? order,
      message: `Marked ${order.orderNumber} payment as failed.`,
    })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    console.error('[POST /api/admin/payments/sync]', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to sync Razorpay payment.' },
      { status: 500 }
    )
  }
}
