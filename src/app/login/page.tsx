'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { Icon } from '@/components/Icons'
import { Logo } from '@/components/ProductVisuals'
import { DARK_BTN, SHELL } from '@/components/SiteHeaderFooter'
import { useStore } from '@/components/StoreContext'
import type { User } from '@/types/store'

type AuthMode = 'login' | 'forgot_email' | 'forgot_reset'

function resolvePostAuthDestination(_user: User, redirect: string): string {
  return redirect.startsWith('/admin') ? '/account' : redirect
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirect = searchParams.get('redirect') || '/account'
  const { settings, setUser } = useStore()

  const [mode, setMode] = useState<AuthMode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [resetCode, setResetCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setNotice('')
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
      setUser(data.user)
      router.push(resolvePostAuthDestination(data.user, redirect))
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.')
    } finally {
      setLoading(false)
    }
  }

  async function handleSendResetCode(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setNotice('')
    setLoading(true)
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string }
      if (!res.ok) {
        throw new Error(data.error || 'Could not send reset code.')
      }
      setNotice(data.message || `A 6-digit verification code was sent to ${email}.`)
      setMode('forgot_reset')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset code.')
    } finally {
      setLoading(false)
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setNotice('')
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: resetCode, newPassword }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        user?: User
        message?: string
        error?: string
      }
      if (!res.ok || !data.user) {
        throw new Error(data.error || 'Unable to reset password.')
      }
      setUser(data.user)
      router.push(resolvePostAuthDestination(data.user, redirect))
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.')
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
          <p className="text-xs font-bold tracking-[.17em] text-brand uppercase">
            {mode === 'login' ? 'Account Sign In' : 'Password Recovery'}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight">
            {mode === 'login'
              ? 'Sign In'
              : mode === 'forgot_email'
                ? 'Forgot Password'
                : 'Enter Reset Code'}
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            {mode === 'login'
              ? 'Sign in to access your garage, saved wishlist, and order history.'
              : mode === 'forgot_email'
                ? 'Enter your account email and we will send a 6-digit verification code.'
                : 'Enter the 6-digit code sent to your email and choose a new password.'}
          </p>

          {notice && (
            <p className="mt-4 border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">
              {notice}
            </p>
          )}

          {mode === 'login' && (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <label className="block text-sm">
                <span className="mb-1 block font-semibold">Email</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 placeholder:text-xs"
                />
              </label>
              <div className="block text-sm">
                <div className="mb-1 flex items-center justify-between">
                  <span className="font-semibold">Password</span>
                  <button
                    type="button"
                    onClick={() => {
                      setError('')
                      setNotice('')
                      setMode('forgot_email')
                    }}
                    className="text-xs font-bold text-brand hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 placeholder:text-xs"
                />
              </div>

              {error && (
                <p role="alert" className="border border-red-300 bg-red-50 p-3 text-sm text-red-800">
                  {error}
                </p>
              )}

              <button type="submit" disabled={loading} className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-brand px-5 text-sm font-semibold text-white transition-all duration-200 hover:bg-navy active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50">
                {loading ? 'Signing in...' : 'Sign In'} <Icon name="arrow" size={16} />
              </button>
            </form>
          )}

          {mode === 'forgot_email' && (
            <form onSubmit={handleSendResetCode} className="mt-6 space-y-4">
              <label className="block text-sm">
                <span className="mb-1 block font-semibold">Registered Email</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 placeholder:text-xs"
                />
              </label>

              {error && (
                <p role="alert" className="border border-red-300 bg-red-50 p-3 text-sm text-red-800">
                  {error}
                </p>
              )}

              <button type="submit" disabled={loading} className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-brand px-5 text-sm font-semibold text-white transition-all duration-200 hover:bg-navy active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50">
                {loading ? 'Sending code...' : 'Send 6-Digit Reset Code'} <Icon name="arrow" size={16} />
              </button>

              <button
                type="button"
                onClick={() => {
                  setError('')
                  setNotice('')
                  setMode('login')
                }}
                className="w-full py-2 text-center text-xs font-semibold text-neutral-600 hover:text-ink"
              >
                Back to Sign In
              </button>
            </form>
          )}

          {mode === 'forgot_reset' && (
            <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
              <label className="block text-sm">
                <span className="mb-1 block font-semibold">Email</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-semibold">6-Digit Verification Code</span>
                <input
                  required
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 font-mono text-base tracking-[0.35em]"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-semibold">New Password (6+ characters)</span>
                <input
                  required
                  minLength={6}
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 placeholder:text-xs"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-semibold">Confirm New Password</span>
                <input
                  required
                  minLength={6}
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 placeholder:text-xs"
                />
              </label>

              {error && (
                <p role="alert" className="border border-red-300 bg-red-50 p-3 text-sm text-red-800">
                  {error}
                </p>
              )}

              <button type="submit" disabled={loading} className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-brand px-5 text-sm font-semibold text-white transition-all duration-200 hover:bg-navy active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50">
                {loading ? 'Updating password...' : 'Reset Password & Sign In'}{' '}
                <Icon name="arrow" size={16} />
              </button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleSendResetCode({ preventDefault() {} } as React.FormEvent)}
                  className="font-semibold text-brand hover:underline"
                >
                  Resend code
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError('')
                    setNotice('')
                    setMode('login')
                  }}
                  className="font-semibold text-neutral-600 hover:text-ink"
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          )}

          <div className="mt-6 border-t border-slate-200 pt-5 text-sm text-neutral-700">
            New to Moto Master?{' '}
            <Link
              href={`/register?redirect=${encodeURIComponent(redirect)}`}
              className="font-bold text-brand hover:underline"
            >
              Create a customer account
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading...</div>}>
      <LoginForm />
    </Suspense>
  )
}
