import { NextResponse } from 'next/server'
import { z } from 'zod'
import { sendNewsletterWelcomeEmail } from '@/lib/brevo'
import { getStoreSettings } from '@/lib/db/catalog-repo'
import { subscribeNewsletterEmail } from '@/lib/db/order-repo'

const subscribeSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
})

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const parsed = subscribeSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Please enter a valid email address.' },
        { status: 400 }
      )
    }

    await subscribeNewsletterEmail(parsed.data.email)
    const settings = await getStoreSettings()
    await sendNewsletterWelcomeEmail(parsed.data.email, settings)

    return NextResponse.json({ ok: true, email: parsed.data.email.toLowerCase() })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to subscribe right now.' },
      { status: 500 }
    )
  }
}

