import { NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/auth'
import { listEmailLogs } from '@/lib/db/order-repo'
import { listUsers } from '@/lib/db/user-repo'

export async function GET() {
  try {
    await requireAdminUser()
    const [users, emailLogs] = await Promise.all([listUsers(), listEmailLogs()])
    return NextResponse.json({ users, emailLogs })
  } catch {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
}

