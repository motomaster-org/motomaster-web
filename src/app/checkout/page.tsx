import type { Metadata } from 'next'
import { CheckoutClient } from '@/components/CheckoutClient'
import { getSessionUser } from '@/lib/auth'
import { getCategories, getProducts } from '@/lib/db/catalog-repo'
import { getUserAddresses } from '@/lib/db/user-repo'
import { NOINDEX_METADATA } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Checkout',
  ...NOINDEX_METADATA,
}

export default async function CheckoutPage() {
  const [products, categories, user] = await Promise.all([
    getProducts(),
    getCategories(),
    getSessionUser(),
  ])
  const addresses = user ? await getUserAddresses(user.id) : []

  return (
    <CheckoutClient
      products={products}
      categories={categories}
      initialAddresses={addresses}
    />
  )
}

