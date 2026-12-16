import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { NOINDEX_METADATA } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Create Account',
  ...NOINDEX_METADATA,
}

export default function RegisterLayout({ children }: { children: ReactNode }) {
  return children
}

