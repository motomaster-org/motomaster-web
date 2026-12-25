import crypto from 'node:crypto'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { hashResetCode } from '@/lib/auth'
import { sendPasswordResetCodeEmail } from '@/lib/brevo'
import { getStoreSettings } from '@/lib/db/catalog-repo'
import { createPasswordResetCode, getUserByEmail } from '@/lib/db/user-repo'
import { enforceRateLimit } from '@/lib/rate-limit'

const forgotSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  adminOnly: z.boolean().optional(),
})

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, {
    keyPrefix: 'auth-forgot-password',
    limit: 5,
    windowMs: 15 * 60 * 1000,
  })
  if (limited) return limited

  try {
    const body = await req.json()
    const parsed = forgotSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Please enter a valid email address.' },
        { status: 400 }
      )
    }

    const user = await getUserByEmail(parsed.data.email)
    if (!user) {
      return NextResponse.json(
        {
          error: parsed.data.adminOnly
            ? 'No registered admin account found for that email address.'
            : 'No registered account found for that email address. If you ordered as a guest, you can track your order without signing in.',
        },
        { status: 404 }
      )
    }

    if (parsed.data.adminOnly && user.role !== 'admin') {
      return NextResponse.json(
        { error: 'This email address is not registered as an administrator.' },
        { status: 403 }
      )
    }

    const code = String(crypto.randomInt(100000, 1000000))
    const codeHash = hashResetCode(user.email, code)

    await createPasswordResetCode({
      userId: user.id,
      email: user.email,
      codeHash,
      ttlMinutes: 15,
    })

    const settings = await getStoreSettings()
    const emailResult = await sendPasswordResetCodeEmail(user, code, settings)
    if (emailResult.status !== 'sent') {
      return NextResponse.json(
        {
          error:
            emailResult.error ||
            'Could not send the reset email right now. Please try again later.',
        },
        { status: 502 }
      )
    }

    return NextResponse.json({
      ok: true,
      message: `A 6-digit verification code was sent to ${user.email}. Check your inbox (and spam folder).`,
    })
  } catch (err) {
    console.error('[POST /api/auth/forgot-password]', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to process reset request.' },
      { status: 500 }
    )
  }
}

