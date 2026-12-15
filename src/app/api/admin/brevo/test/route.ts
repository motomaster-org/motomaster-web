import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminUser } from '@/lib/auth'
import { sendBrevoTestEmail, verifyBrevoConnection } from '@/lib/brevo'
import { getStoreSettings } from '@/lib/db/catalog-repo'
import { listEmailLogs } from '@/lib/db/order-repo'

const testEmailSchema = z.object({
  toEmail: z.string().trim().email('Please enter a valid recipient email address.'),
})

export async function GET() {
  try {
    await requireAdminUser()
    const status = await verifyBrevoConnection()
    return NextResponse.json(status)
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to check Brevo status.' },
      { status: 500 }
    )
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminUser()
    const body = await req.json()
    const parsed = testEmailSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid recipient email.' },
        { status: 400 }
      )
    }

    const settings = await getStoreSettings()
    const result = await sendBrevoTestEmail(parsed.data.toEmail, settings)
    const emailLogs = await listEmailLogs()

    if (result.status !== 'sent') {
      return NextResponse.json(
        {
          error: result.error || 'Failed to send test email via Brevo.',
          result,
          emailLogs,
        },
        { status: 502 }
      )
    }

    return NextResponse.json({ result, emailLogs })
  } catch (err) {
    if (err instanceof Error && err.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to send test email.' },
      { status: 500 }
    )
  }
}

