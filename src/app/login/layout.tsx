import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { NOINDEX_METADATA } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Sign In',
  ...NOINDEX_METADATA,
}

export default function LoginLayout({ children }: { children: ReactNode }) {
  return children
}

