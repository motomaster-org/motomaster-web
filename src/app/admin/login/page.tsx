'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Icon } from '@/components/Icons'
import { Logo } from '@/components/ProductVisuals'
import { DARK_BTN } from '@/components/SiteHeaderFooter'
import { useStore } from '@/components/StoreContext'
import type { User } from '@/types/store'

type AdminAuthMode = 'login' | 'forgot_email' | 'forgot_reset'

export default function AdminLoginPage() {
  const router = useRouter()
  const { setUser } = useStore()

  const [mode, setMode] = useState<AdminAuthMode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [resetCode, setResetCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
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

  async function handleSendResetOtp(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setNotice('')
    setLoading(true)
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, adminOnly: true }),
      })
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string }
      if (!res.ok) {
        throw new Error(data.error || 'Unable to send OTP.')
      }
      setNotice(data.message || `A 6-digit OTP was sent to ${email}.`)
      setMode('forgot_reset')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send OTP.')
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
      if (data.user.role !== 'admin') {
        await fetch('/api/auth/logout', { method: 'POST' })
        setUser(null)
        throw new Error('This account does not have administrator privileges.')
      }
      setUser(data.user)
      router.push('/admin')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="admin-font grid min-h-dvh place-items-center bg-[#f8fafc] px-4 py-10 text-ink">
      <div className="w-full max-w-md">
        <div className="animate-fade-up border border-slate-200 bg-white p-6 text-ink shadow-sm sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="inline-flex items-center justify-center rounded-xl bg-navy px-4 py-2 shadow-xs">
              <Logo className="h-12 w-16 object-contain sm:h-14 sm:w-20" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              {mode === 'login'
                ? 'Admin Sign In'
                : mode === 'forgot_email'
                  ? 'Reset Admin Password'
                  : 'Verify Email OTP'}
            </h1>
            {mode !== 'login' && (
              <p className="mt-2 text-sm text-neutral-600">
                {mode === 'forgot_email'
                  ? 'Enter your registered admin email to receive a 6-digit OTP.'
                  : 'Enter the 6-digit OTP sent to your registered admin email and set a new password.'}
              </p>
            )}
          </div>

          {notice && (
            <p className="mt-4 border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">
              {notice}
            </p>
          )}

          {mode === 'login' && (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <label className="block text-sm">
                <span className="mb-1 block font-semibold">Username or Email</span>
                <input
                  required
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter username or email."
                  className="min-h-11 w-full rounded-lg border border-neutral-300 px-3"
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
                <div className="relative">
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="min-h-11 w-full rounded-lg border border-neutral-300 pr-11 pl-3"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1.5 text-neutral-500 hover:bg-slate-100 hover:text-ink"
                  >
                    <Icon name={showPassword ? 'eyeOff' : 'eye'} size={18} />
                  </button>
                </div>
              </div>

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
                {loading ? 'Signing in...' : 'Sign In to Admin Console'}{' '}
                <Icon name="arrow" size={16} />
              </button>
            </form>
          )}

          {mode === 'forgot_email' && (
            <form onSubmit={handleSendResetOtp} className="mt-6 space-y-4">
              <label className="block text-sm">
                <span className="mb-1 block font-semibold">Registered Admin Email</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter registered admin email"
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
                {loading ? 'Sending OTP...' : 'Send Email OTP'} <Icon name="arrow" size={16} />
              </button>

              <button
                type="button"
                onClick={() => {
                  setError('')
                  setNotice('')
                  setMode('login')
                }}
                className="w-full text-center text-xs font-semibold text-neutral-600 hover:text-ink"
              >
                Back to Admin Sign In
              </button>
            </form>
          )}

          {mode === 'forgot_reset' && (
            <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
              <label className="block text-sm">
                <span className="mb-1 block font-semibold">Registered Admin Email</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-neutral-300 bg-slate-50 px-3"
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1 block font-semibold">6-Digit Email OTP</span>
                <input
                  required
                  type="text"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 font-mono tracking-[0.25em]"
                />
              </label>

              <div className="block text-sm">
                <span className="mb-1 block font-semibold">New Password</span>
                <div className="relative">
                  <input
                    required
                    minLength={6}
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="min-h-11 w-full rounded-lg border border-neutral-300 pr-11 pl-3"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1.5 text-neutral-500 hover:bg-slate-100 hover:text-ink"
                  >
                    <Icon name={showNewPassword ? 'eyeOff' : 'eye'} size={18} />
                  </button>
                </div>
              </div>

              <label className="block text-sm">
                <span className="mb-1 block font-semibold">Confirm New Password</span>
                <input
                  required
                  minLength={6}
                  type={showNewPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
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
                {loading ? 'Updating Password...' : 'Reset Password & Sign In'}{' '}
                <Icon name="arrow" size={16} />
              </button>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setError('')
                    setMode('forgot_email')
                  }}
                  className="font-semibold text-brand hover:underline"
                >
                  Resend OTP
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
                  Back to Admin Sign In
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
