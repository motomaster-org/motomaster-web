import { NextResponse } from 'next/server'
import { z } from 'zod'
import { hashPassword, hashResetCode, setSessionCookie } from '@/lib/auth'
import { verifyAndConsumePasswordResetCode } from '@/lib/db/user-repo'

const resetSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Verification code must be 6 digits.'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters.'),
})

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const parsed = resetSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid password reset details.' },
        { status: 400 }
      )
    }

    const codeHash = hashResetCode(parsed.data.email, parsed.data.code)
    const newPasswordHash = hashPassword(parsed.data.newPassword)

    const result = await verifyAndConsumePasswordResetCode({
      email: parsed.data.email,
      codeHash,
      newPasswordHash,
    })

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }

    await setSessionCookie(result.user)
    return NextResponse.json({
      ok: true,
      user: result.user,
      message: 'Password updated successfully.',
    })
  } catch (err) {
    console.error('[POST /api/auth/reset-password]', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to reset password.' },
      { status: 500 }
    )
  }
}

