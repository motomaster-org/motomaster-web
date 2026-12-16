import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AccountClient } from '@/components/AccountClient'
import { getSessionUser } from '@/lib/auth'
import { getCategories, getProducts } from '@/lib/db/catalog-repo'
import { getOrdersByUserId } from '@/lib/db/order-repo'
import { getUserAddresses } from '@/lib/db/user-repo'
import { NOINDEX_METADATA } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'My Account',
  ...NOINDEX_METADATA,
}

export default async function AccountPage() {
  const user = await getSessionUser()
  if (!user) {
    redirect('/login?redirect=/account')
  }

  const [orders, addresses, products, categories] = await Promise.all([
    getOrdersByUserId(user.id),
    getUserAddresses(user.id),
    getProducts(),
    getCategories(),
  ])

  return (
    <AccountClient
      user={user}
      initialOrders={orders}
      initialAddresses={addresses}
      products={products}
      categories={categories}
    />
  )
}

