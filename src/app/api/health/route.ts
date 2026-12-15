import { NextResponse } from 'next/server'
import { isBrevoConfigured } from '@/lib/brevo'
import { isCloudinaryConfigured } from '@/lib/cloudinary'
import { dbQuery, isMySqlConfigured } from '@/lib/db/pool'
import { isRazorpayConfigured } from '@/lib/razorpay'

export const dynamic = 'force-dynamic'

export async function GET() {
  const mysql = isMySqlConfigured()
  let dbConnected = false

  if (mysql) {
    try {
      await dbQuery('SELECT 1 AS ok')
      dbConnected = true
    } catch {
      dbConnected = false
    }
  }

  const authSecret = process.env.AUTH_SECRET?.trim() || ''
  const authSecretConfigured =
    authSecret.length >= 16 && !authSecret.includes('change-this')

  return NextResponse.json({
    ok: !mysql || dbConnected,
    integrations: {
      mysql,
      dbConnected,
      cloudinary: isCloudinaryConfigured(),
      razorpay: isRazorpayConfigured(),
      brevo: isBrevoConfigured(),
      authSecretConfigured,
    },
  })
}
