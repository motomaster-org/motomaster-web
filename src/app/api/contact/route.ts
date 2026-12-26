import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createContactMessage } from '@/lib/db/contact-repo'

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(190),
  phone: z.string().trim().max(32).optional().default(''),
  subject: z.string().trim().max(160).optional().default('General Inquiry'),
  message: z.string().trim().min(5, 'Please enter your message (at least 5 characters).').max(3000),
})

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const parsed = contactSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Please check your contact form details.' },
        { status: 400 }
      )
    }

    const id = await createContactMessage(parsed.data)
    return NextResponse.json({ ok: true, id })
  } catch (err) {
    console.error('[POST /api/contact]', err)
    return NextResponse.json(
      { error: 'Unable to send your message right now. Please try again shortly.' },
      { status: 500 }
    )
  }
}

