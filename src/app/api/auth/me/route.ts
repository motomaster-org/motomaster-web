import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getSessionUser, hashPassword } from '@/lib/auth'
import { getOrdersByUserId } from '@/lib/db/order-repo'
import { getUserAddresses, getUserWishlistIds, updateUserProfile } from '@/lib/db/user-repo'

export async function GET() {
  const user = await getSessionUser()
  if (!user) {
    return NextResponse.json({ user: null })
  }
  const [addresses, wishlistIds, orders] = await Promise.all([
    getUserAddresses(user.id),
    getUserWishlistIds(user.id),
    getOrdersByUserId(user.id),
  ])
  return NextResponse.json({ user, addresses, wishlistIds, orders })
}

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.'),
  phone: z.string().trim().optional().nullable(),
  newPassword: z.string().min(6, 'New password must be at least 6 characters.').optional().or(z.literal('')),
})

export async function PATCH(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  const parsed = profileSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid profile details.' },
      { status: 400 }
    )
  }

  const updated = await updateUserProfile(user.id, {
    name: parsed.data.name,
    phone: parsed.data.phone || null,
    passwordHash: parsed.data.newPassword ? hashPassword(parsed.data.newPassword) : undefined,
  })
  return NextResponse.json({ user: updated })
}
