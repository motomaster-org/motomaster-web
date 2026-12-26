import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AdminClient } from '@/components/AdminClient'
import { getSessionUser } from '@/lib/auth'
import { isBrevoConfigured } from '@/lib/brevo'
import { isCloudinaryConfigured } from '@/lib/cloudinary'
import {
  getBrands,
  getCategories,
  getProducts,
  getStoreSettings,
} from '@/lib/db/catalog-repo'
import { listContactMessages } from '@/lib/db/contact-repo'
import { listAllOrders, listEmailLogs, listMediaAssets } from '@/lib/db/order-repo'
import { isMySqlConfigured } from '@/lib/db/pool'
import { listUsers } from '@/lib/db/user-repo'
import { isRazorpayConfigured } from '@/lib/razorpay'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Admin Console',
  robots: { index: false, follow: false },
}

export default async function AdminPage() {
  const user = await getSessionUser()
  if (!user) {
    redirect('/admin/login')
  }

  if (user.role !== 'admin') {
    return (
      <div className="grid min-h-dvh place-items-center bg-[#f8fafc] p-6">
        <div className="max-w-md border border-slate-200 bg-white p-8 text-center">
          <p className="text-xs font-bold tracking-widest text-brand uppercase">Access Denied</p>
          <h1 className="mt-2 font-display text-2xl font-bold">Admin Role Required</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Signed in as <strong>{user.email}</strong>. Only administrator accounts can access
            the Moto Master Admin Panel.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/" className="bg-ink px-5 py-3 text-sm font-semibold text-white">
              Back to Store
            </Link>
            <Link
              href="/account"
              className="border border-neutral-300 px-5 py-3 text-sm font-semibold"
            >
              My Account
            </Link>
            <Link
              href="/admin/login"
              className="bg-brand px-5 py-3 text-sm font-semibold text-white"
            >
              Admin Sign In
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const [settings, products, brands, categories, orders, contacts, users, emailLogs, mediaAssets] =
    await Promise.all([
      getStoreSettings(),
      getProducts({ includeInactive: true }),
      getBrands(true),
      getCategories(true),
      listAllOrders(),
      listContactMessages(),
      listUsers(),
      listEmailLogs(),
      listMediaAssets(),
    ])

  return (
    <AdminClient
      currentUser={user}
      initialSettings={settings}
      initialProducts={products}
      initialBrands={brands}
      initialCategories={categories}
      initialOrders={orders}
      initialContacts={contacts}
      initialUsers={users}
      initialEmailLogs={emailLogs}
      initialMediaAssets={mediaAssets}
      integrations={{
        mysql: isMySqlConfigured(),
        cloudinary: isCloudinaryConfigured(),
        razorpay: isRazorpayConfigured(),
        brevo: isBrevoConfigured(),
      }}
    />
  )
}

