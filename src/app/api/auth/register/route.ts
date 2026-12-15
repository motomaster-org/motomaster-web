import { NextResponse } from 'next/server'
import { z } from 'zod'
import { hashPassword, setSessionCookie } from '@/lib/auth'
import { sendWelcomeEmail } from '@/lib/brevo'
import { getStoreSettings } from '@/lib/db/catalog-repo'
import { createUser, getUserByEmail } from '@/lib/db/user-repo'

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name.'),
  email: z.string().trim().email('Please enter a valid email address.'),
  phone: z.string().trim().min(7, 'Please enter a valid phone number.').optional().or(z.literal('')),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
})

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const parsed = registerSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid registration data.' },
        { status: 400 }
      )
    }

    const existing = await getUserByEmail(parsed.data.email)
    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please sign in.' },
        { status: 409 }
      )
    }

    const user = await createUser({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone || null,
      passwordHash: hashPassword(parsed.data.password),
      role: 'customer',
    })

    await setSessionCookie(user)
    const settings = await getStoreSettings()
    await sendWelcomeEmail(user, settings)

    return NextResponse.json({ user }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to register account.' },
      { status: 500 }
    )
  }
}

