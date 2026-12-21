import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getSessionUser } from '@/lib/auth'
import {
  attachRazorpayOrderId,
  createOrderDraft,
} from '@/lib/db/order-repo'
import { createUserAddress, getUserAddresses } from '@/lib/db/user-repo'
import {
  createRazorpayOrder,
  getRazorpayPublicKey,
  isRazorpayConfigured,
} from '@/lib/razorpay'

const checkoutSchema = z.object({
  checkoutMode: z.enum(['guest', 'account']).default('guest'),
  saveAddress: z.boolean().optional().default(false),
  addressLabel: z.string().trim().max(40).optional(),
  customerName: z.string().trim().min(2, 'Full name is required.'),
  customerEmail: z
    .string()
    .trim()
    .email('Please enter a valid email address.')
    .or(z.literal(''))
    .optional()
    .default(''),
  customerPhone: z.string().trim().min(7, 'Valid phone number is required.'),
  shippingLine1: z.string().trim().min(3, 'Street address is required.'),
  shippingLine2: z.string().trim().optional().nullable(),
  shippingCity: z.string().trim().min(2, 'City is required.'),
  shippingState: z.string().trim().min(2, 'State is required.'),
  shippingPostalCode: z.string().trim().min(4, 'PIN / Postal code is required.'),
  shippingCountry: z.string().trim().min(2).default('India'),
  orderNotes: z.string().trim().max(500).optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(50),
        variantId: z.string().trim().optional().nullable(),
      })
    )
    .min(1, 'Your shopping bag is empty.'),
})

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const parsed = checkoutSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid checkout details.' },
        { status: 400 }
      )
    }

    const user = await getSessionUser()
    const isAccountCheckout = Boolean(user && parsed.data.checkoutMode === 'account')
    const razorpayEnabled = isRazorpayConfigured()

    const order = await createOrderDraft({
      userId: user ? user.id : null,
      checkoutType: isAccountCheckout ? 'account' : 'guest',
      customerName: parsed.data.customerName,
      customerEmail: parsed.data.customerEmail,
      customerPhone: parsed.data.customerPhone,
      shippingLine1: parsed.data.shippingLine1,
      shippingLine2: parsed.data.shippingLine2,
      shippingCity: parsed.data.shippingCity,
      shippingState: parsed.data.shippingState,
      shippingPostalCode: parsed.data.shippingPostalCode,
      shippingCountry: parsed.data.shippingCountry,
      orderNotes: parsed.data.orderNotes,
      items: parsed.data.items,
      paymentProvider: razorpayEnabled ? 'razorpay' : 'razorpay_demo',
    })

    if (user && parsed.data.saveAddress) {
      const existingAddrs = await getUserAddresses(user.id)
      const normLine1 = parsed.data.shippingLine1.trim().toLowerCase()
      const normPin = parsed.data.shippingPostalCode.trim().toLowerCase()
      const alreadySaved = existingAddrs.some(
        (a) =>
          a.line1.trim().toLowerCase() === normLine1 &&
          a.postalCode.trim().toLowerCase() === normPin
      )
      if (!alreadySaved) {
        await createUserAddress({
          userId: user.id,
          label:
            parsed.data.addressLabel?.trim() ||
            (existingAddrs.length === 0 ? 'Home' : 'Saved Address'),
          fullName: parsed.data.customerName,
          phone: parsed.data.customerPhone,
          line1: parsed.data.shippingLine1,
          line2: parsed.data.shippingLine2 ?? null,
          city: parsed.data.shippingCity,
          state: parsed.data.shippingState,
          postalCode: parsed.data.shippingPostalCode,
          country: parsed.data.shippingCountry,
          isDefault: existingAddrs.length === 0,
        })
      }
    }

    if (razorpayEnabled) {
      const rpOrder = await createRazorpayOrder({
        amount: order.totalAmount,
        currency: order.currencyCode,
        receipt: order.orderNumber,
        notes: {
          orderNumber: order.orderNumber,
          checkoutType: order.checkoutType,
          subtotal: String(order.subtotal),
          shippingFee: String(order.shippingFee),
          weightShippingFee: String(order.weightShippingFee),
          nonWeightShippingFee: String(order.nonWeightShippingFee),
        },
      })
      await attachRazorpayOrderId(order.id, rpOrder.id)

      return NextResponse.json({
        mode: 'razorpay',
        keyId: getRazorpayPublicKey(),
        razorpayOrderId: rpOrder.id,
        amount: rpOrder.amount,
        currency: rpOrder.currency,
        order: { ...order, razorpayOrderId: rpOrder.id },
      })
    }

    const demoOrderId = `order_demo_${order.orderNumber}`
    await attachRazorpayOrderId(order.id, demoOrderId)

    return NextResponse.json({
      mode: 'razorpay_demo',
      keyId: null,
      razorpayOrderId: demoOrderId,
      amount: Math.round(order.totalAmount * 100),
      currency: order.currencyCode,
      order: { ...order, razorpayOrderId: demoOrderId },
    })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to start checkout.' },
      { status: 400 }
    )
  }
}

