'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { Icon } from '@/components/Icons'
import { Logo } from '@/components/ProductVisuals'
import { DARK_BTN, SHELL } from '@/components/SiteHeaderFooter'
import { useStore } from '@/components/StoreContext'
import type { User } from '@/types/store'

function RegisterForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirect = searchParams.get('redirect') || '/account'
  const { settings, setUser } = useStore()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password }),
      })
      const data = (await res.json()) as { user?: User; error?: string }
      if (!res.ok || !data.user) {
        throw new Error(data.error || 'Registration failed.')
      }
      setUser(data.user)
      router.push(redirect)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-dvh bg-white">
      <header className="border-b border-slate-200 bg-white">
        <div className={`${SHELL} flex items-center justify-between py-3`}>
          <Link href="/" aria-label="Moto Master home">
            <Logo src={settings.logoUrl} />
          </Link>
          <Link href="/" className="text-sm font-semibold hover:text-brand">
            Back to store
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
        <div className="animate-fade-up border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-xs font-bold tracking-[.17em] text-brand uppercase">Join Moto Master</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight">Create Account</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Save your garage addresses, track orders, and sync your detailing wishlist.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block text-sm">
              <span className="mb-1 block font-semibold">Full Name *</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Mehta"
                className="min-h-11 w-full border border-neutral-300 px-3 placeholder:text-xs"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-semibold">Email *</span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="min-h-11 w-full border border-neutral-300 px-3 placeholder:text-xs"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-semibold">Phone (Optional)</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="min-h-11 w-full border border-neutral-300 px-3 placeholder:text-xs"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-semibold">Password * (6+ characters)</span>
              <input
                required
                minLength={6}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="min-h-11 w-full border border-neutral-300 px-3 placeholder:text-xs"
              />
            </label>

            {error && (
              <p role="alert" className="border border-red-300 bg-red-50 p-3 text-sm text-red-800">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-brand px-5 text-sm font-semibold text-white transition-all duration-200 hover:bg-navy active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50">
              {loading ? 'Creating account...' : 'Create Account'} <Icon name="arrow" size={16} />
            </button>
          </form>

          <p className="mt-6 border-t border-slate-200 pt-5 text-sm text-neutral-700">
            Already have an account?{' '}
            <Link
              href={`/login?redirect=${encodeURIComponent(redirect)}`}
              className="font-bold text-brand hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading...</div>}>
      <RegisterForm />
    </Suspense>
  )
}

