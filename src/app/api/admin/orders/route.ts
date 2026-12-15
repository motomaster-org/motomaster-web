import { NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/auth'
import { listAllOrders } from '@/lib/db/order-repo'

export async function GET() {
  try {
    await requireAdminUser()
    const orders = await listAllOrders()
    return NextResponse.json({ orders })
  } catch {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
}

