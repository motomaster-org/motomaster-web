import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminUser } from '@/lib/auth'
import { sendOrderStatusEmail } from '@/lib/brevo'
import { getStoreSettings } from '@/lib/db/catalog-repo'
import { listEmailLogs, updateOrderStatus } from '@/lib/db/order-repo'

const updateSchema = z.object({
  orderStatus: z.enum([
    'pending_payment',
    'confirmed',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
  ]),
  paymentStatus: z.enum(['pending', 'paid', 'failed', 'refunded']).optional(),
  trackingCarrier: z.string().trim().nullable().optional(),
  trackingNumber: z.string().trim().nullable().optional(),
  cancelReason: z.string().trim().max(500).nullable().optional(),
  notifyCustomer: z.boolean().optional().default(true),
})

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminUser()
    const { id } = await params
    const orderId = Number(id)
    if (!Number.isInteger(orderId) || orderId <= 0) {
      return NextResponse.json({ error: 'Invalid order ID' }, { status: 400 })
    }

    const body = await req.json()
    const parsed = updateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid order update payload' }, { status: 400 })
    }

    const updated = await updateOrderStatus({
      orderId,
      orderStatus: parsed.data.orderStatus,
      paymentStatus: parsed.data.paymentStatus,
      trackingCarrier: parsed.data.trackingCarrier,
      trackingNumber: parsed.data.trackingNumber,
    })

    if (!updated) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    let emailResult: Awaited<ReturnType<typeof sendOrderStatusEmail>> | null = null
    if (parsed.data.notifyCustomer) {
      const settings = await getStoreSettings()
      emailResult = await sendOrderStatusEmail(updated, settings, parsed.data.cancelReason)
    }

    const emailLogs = await listEmailLogs()
    return NextResponse.json({ order: updated, emailResult, emailLogs })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update order.' },
      { status: 500 }
    )
  }
}

