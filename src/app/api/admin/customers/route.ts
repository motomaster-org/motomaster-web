import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminUser } from '@/lib/auth'
import { listEmailLogs } from '@/lib/db/order-repo'
import { listUsers, updateUserRole } from '@/lib/db/user-repo'

export async function GET() {
  try {
    await requireAdminUser()
    const [users, emailLogs] = await Promise.all([listUsers(), listEmailLogs()])
    return NextResponse.json({ users, emailLogs })
  } catch {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
}

const roleSchema = z.object({
  userId: z.number().int().positive(),
  role: z.enum(['customer', 'admin']),
})

export async function PATCH(req: Request) {
  try {
    const admin = await requireAdminUser()
    const body = await req.json()
    const parsed = roleSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid user role payload.' }, { status: 400 })
    }

    if (parsed.data.userId === admin.id && parsed.data.role !== 'admin') {
      return NextResponse.json(
        { error: 'You cannot change your own admin role while signed in.' },
        { status: 400 }
      )
    }

    const updated = await updateUserRole(parsed.data.userId, parsed.data.role)
    if (!updated) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 })
    }

    const users = await listUsers()
    return NextResponse.json({ user: updated, users })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update user role.' },
      { status: 500 }
    )
  }
}
