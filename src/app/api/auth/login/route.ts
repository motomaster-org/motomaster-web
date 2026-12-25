import { NextResponse } from 'next/server'
import { z } from 'zod'
import { setSessionCookie, verifyPassword } from '@/lib/auth'
import { getUserByEmailOrName, stripPassword } from '@/lib/db/user-repo'
import { enforceRateLimit } from '@/lib/rate-limit'

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Please enter your username or email.'),
  password: z.string().min(1, 'Please enter your password.'),
})

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, {
    keyPrefix: 'auth-login',
    limit: 10,
    windowMs: 15 * 60 * 1000,
  })
  if (limited) return limited

  try {
    const body = await req.json()
    const parsed = loginSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid login credentials.' },
        { status: 400 }
      )
    }

    const user = await getUserByEmailOrName(parsed.data.email)
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json({ error: 'Invalid username/email or password.' }, { status: 401 })
    }

    const cleanUser = stripPassword(user)
    await setSessionCookie(cleanUser)
    return NextResponse.json({ user: cleanUser })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Sign in failed.' },
      { status: 500 }
    )
  }
}

