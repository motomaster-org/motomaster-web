import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getSessionUser } from '@/lib/auth'
import {
  createUserAddress,
  deleteUserAddress,
  getUserAddresses,
} from '@/lib/db/user-repo'

const addressSchema = z.object({
  label: z.string().trim().min(1).max(60).default('Home'),
  fullName: z.string().trim().min(2, 'Recipient name is required.'),
  phone: z.string().trim().min(7, 'Valid phone number is required.'),
  line1: z.string().trim().min(3, 'Address line 1 is required.'),
  line2: z.string().trim().optional().nullable(),
  city: z.string().trim().min(2, 'City is required.'),
  state: z.string().trim().min(2, 'State is required.'),
  postalCode: z.string().trim().min(4, 'Postal code is required.'),
  country: z.string().trim().min(2).default('India'),
  isDefault: z.boolean().default(false),
})

export async function GET() {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const addresses = await getUserAddresses(user.id)
  return NextResponse.json({ addresses })
}

export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  const parsed = addressSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid address.' },
      { status: 400 }
    )
  }
  const address = await createUserAddress({
    userId: user.id,
    label: parsed.data.label,
    fullName: parsed.data.fullName,
    phone: parsed.data.phone,
    line1: parsed.data.line1,
    line2: parsed.data.line2 ?? null,
    city: parsed.data.city,
    state: parsed.data.state,
    postalCode: parsed.data.postalCode,
    country: parsed.data.country,
    isDefault: parsed.data.isDefault,
  })
  return NextResponse.json({ address }, { status: 201 })
}

export async function DELETE(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { searchParams } = new URL(req.url)
  const id = Number(searchParams.get('id'))
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'Invalid address ID' }, { status: 400 })
  }
  const deleted = await deleteUserAddress(user.id, id)
  return NextResponse.json({ deleted })
}

