import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getSessionUser } from '@/lib/auth'
import { getUserWishlistIds, toggleUserWishlist } from '@/lib/db/user-repo'

const toggleSchema = z.object({
  productId: z.number().int().positive(),
})

export async function GET() {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const wishlistIds = await getUserWishlistIds(user.id)
  return NextResponse.json({ wishlistIds })
}

export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  const parsed = toggleSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 })
  }
  const wishlistIds = await toggleUserWishlist(user.id, parsed.data.productId)
  return NextResponse.json({ wishlistIds })
}

