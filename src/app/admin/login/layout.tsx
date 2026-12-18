import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { NOINDEX_METADATA } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Admin Sign In',
  ...NOINDEX_METADATA,
}

export default function AdminLoginLayout({ children }: { children: ReactNode }) {
  return children
}

