'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Icon } from '@/components/Icons'
import { DARK_BTN } from '@/components/SiteHeaderFooter'
import { useStore } from '@/components/StoreContext'
import type { User } from '@/types/store'

export default function AdminLoginPage() {
  const router = useRouter()
  const { setUser } = useStore()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = (await res.json()) as { user?: User; error?: string }
      if (!res.ok || !data.user) {
        throw new Error(data.error || 'Unable to sign in.')
      }
      if (data.user.role !== 'admin') {
        await fetch('/api/auth/logout', { method: 'POST' })
        setUser(null)
        throw new Error('This account does not have administrator privileges.')
      }
      setUser(data.user)
      router.push('/admin')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin sign in failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-[#f8fafc] px-4 py-10 text-ink">
      <div className="w-full max-w-md">
        <div className="animate-fade-up border border-slate-200 bg-white p-6 text-ink shadow-sm sm:p-8">
          <p className="text-xs font-bold tracking-[.17em] text-brand uppercase">
            Moto Master Operations
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight">Admin Sign In</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Sign in with an administrator account to manage catalog, orders, and store settings.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block text-sm">
              <span className="mb-1 block font-semibold">Admin Email</span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@motomaster.in"
                className="min-h-11 w-full rounded-lg border border-neutral-300 px-3"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-semibold">Password</span>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="min-h-11 w-full rounded-lg border border-neutral-300 px-3"
              />
            </label>

            {error && (
              <p role="alert" className="border border-red-300 bg-red-50 p-3 text-sm text-red-800">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className={`${DARK_BTN} w-full bg-brand hover:bg-navy`}
            >
              {loading ? 'Signing in...' : 'Sign In to Admin Console'} <Icon name="arrow" size={16} />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

