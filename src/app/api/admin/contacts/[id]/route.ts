import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminUser } from '@/lib/auth'
import { deleteContactMessage, updateContactMessageStatus } from '@/lib/db/contact-repo'

const patchSchema = z.object({
  status: z.enum(['new', 'read', 'resolved']),
})

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminUser()
    const { id } = await params
    const contactId = Number(id)
    if (!Number.isInteger(contactId) || contactId <= 0) {
      return NextResponse.json({ error: 'Invalid message ID.' }, { status: 400 })
    }

    const body = await req.json()
    const parsed = patchSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid status.' }, { status: 400 })
    }

    const contact = await updateContactMessageStatus(contactId, parsed.data.status)
    if (!contact) {
      return NextResponse.json({ error: 'Message not found.' }, { status: 404 })
    }

    return NextResponse.json({ contact })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.json({ error: 'Failed to update contact message.' }, { status: 500 })
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminUser()
    const { id } = await params
    const contactId = Number(id)
    if (!Number.isInteger(contactId) || contactId <= 0) {
      return NextResponse.json({ error: 'Invalid message ID.' }, { status: 400 })
    }

    const deleted = await deleteContactMessage(contactId)
    if (!deleted) {
      return NextResponse.json({ error: 'Message not found.' }, { status: 404 })
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.json({ error: 'Failed to delete contact message.' }, { status: 500 })
  }
}

