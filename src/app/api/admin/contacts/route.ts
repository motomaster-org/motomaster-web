import { NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/auth'
import { listContactMessages } from '@/lib/db/contact-repo'

export async function GET() {
  try {
    await requireAdminUser()
    const contacts = await listContactMessages()
    return NextResponse.json({ contacts })
  } catch {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
}

