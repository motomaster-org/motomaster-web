import { TrackOrderClient } from '@/components/TrackOrderClient'
import { getCategories, getProducts } from '@/lib/db/catalog-repo'
import { getOrderByToken } from '@/lib/db/order-repo'

export const dynamic = 'force-dynamic'

export default async function TrackOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; new?: string }>
}) {
  const params = await searchParams
  const [order, products, categories] = await Promise.all([
    params.token ? getOrderByToken(params.token) : Promise.resolve(null),
    getProducts(),
    getCategories(),
  ])

  return (
    <TrackOrderClient
      initialOrder={order}
      isNewOrder={params.new === '1'}
      products={products}
      categories={categories}
    />
  )
}

