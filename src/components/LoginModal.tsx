'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/Icons'
import { DARK_BTN } from '@/components/SiteHeaderFooter'
import { useStore } from '@/components/StoreContext'
import type { User } from '@/types/store'

type ModalMode = 'login' | 'register' | 'forgot_email' | 'forgot_reset'

export function LoginModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const router = useRouter()
  const { setUser } = useStore()
  const dialogRef = useRef<HTMLDialogElement>(null)

  const [mode, setMode] = useState<ModalMode>('login')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [resetCode, setResetCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open) {
      if (!dialog.open) dialog.showModal()
      const prevOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        if (dialog.open) dialog.close()
        document.body.style.overflow = prevOverflow
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open])

  function switchMode(next: ModalMode) {
    setError('')
    setNotice('')
    setShowPassword(false)
    setShowNewPassword(false)
    setShowConfirmPassword(false)
    setMode(next)
  }

  function renderEyeIcon(visible: boolean) {
    return visible ? (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <path d="m1 1 22 22" />
      </svg>
    ) : (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    )
  }

  async function handleLogin(e: React.FormEvent) {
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
      onClose()
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.')
    } finally {
      setLoading(false)
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setNotice('')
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
      onClose()
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register.')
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
        error?: string
      }
      if (!res.ok || !data.user) {
        throw new Error(data.error || 'Unable to reset password.')
      }
      setUser(data.user)
      onClose()
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.')
    } finally {
      setLoading(false)
    }
  }

  if (!open) return null

  const heading =
    mode === 'login'
      ? 'Sign In'
      : mode === 'register'
        ? 'Create Account'
        : mode === 'forgot_email'
          ? 'Forgot Password'
          : 'Enter Reset Code'

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="login-modal-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-xl border border-slate-200 bg-white p-0 text-ink shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-[2px] backdrop:animate-fade-in animate-fade-up"
    >
      <div className="p-6 sm:p-8">
        <div className="grid grid-cols-[40px_1fr_40px] items-center">
          <h2
            id="login-modal-title"
            className="col-start-2 text-center font-display text-2xl font-bold tracking-tight sm:text-3xl"
          >
            {heading}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in popup"
            className="col-start-3 inline-flex size-10 shrink-0 items-center justify-center text-ink transition-colors hover:bg-neutral-100"
          >
            <Icon name="close" />
          </button>
        </div>

        <p className="mt-2 text-center text-sm text-neutral-600">
          {mode === 'login'
            ? 'Sign in to access your garage, saved wishlist, and order history.'
            : mode === 'register'
              ? 'Save your garage addresses, track orders, and sync your detailing wishlist.'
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
          <form onSubmit={handleLogin} className="mt-5 space-y-4">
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
                  onClick={() => switchMode('forgot_email')}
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
                  placeholder="••••••••"
                  className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 pr-11 placeholder:text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center text-neutral-500 hover:text-ink"
                >
                  {renderEyeIcon(showPassword)}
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
              className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-brand px-5 text-sm font-semibold text-white transition-all duration-200 hover:bg-navy active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign In'} <Icon name="arrow" size={16} />
            </button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister} className="mt-5 space-y-4">
            <label className="block text-sm">
              <span className="mb-1 block font-semibold">Full Name *</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Mehta"
                className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 placeholder:text-xs"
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
                className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 placeholder:text-xs"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-semibold">Phone (Optional)</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 placeholder:text-xs"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-semibold">Password (6+ characters) *</span>
              <div className="relative">
                <input
                  required
                  minLength={6}
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 pr-11 placeholder:text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center text-neutral-500 hover:text-ink"
                >
                  {renderEyeIcon(showPassword)}
                </button>
              </div>
            </label>

            {error && (
              <p role="alert" className="border border-red-300 bg-red-50 p-3 text-sm text-red-800">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-brand px-5 text-sm font-semibold text-white transition-all duration-200 hover:bg-navy active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Creating account...' : 'Create Account'} <Icon name="arrow" size={16} />
            </button>
          </form>
        )}

        {mode === 'forgot_email' && (
          <form onSubmit={handleSendResetCode} className="mt-5 space-y-4">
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

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-brand px-5 text-sm font-semibold text-white transition-all duration-200 hover:bg-navy active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Sending code...' : 'Send 6-Digit Reset Code'}{' '}
              <Icon name="arrow" size={16} />
            </button>

            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full py-2 text-center text-xs font-semibold text-neutral-600 hover:text-ink"
            >
              Back to Sign In
            </button>
          </form>
        )}

        {mode === 'forgot_reset' && (
          <form onSubmit={handleResetPassword} className="mt-5 space-y-4">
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
              <div className="relative">
                <input
                  required
                  minLength={6}
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 pr-11 placeholder:text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((v) => !v)}
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center text-neutral-500 hover:text-ink"
                >
                  {renderEyeIcon(showNewPassword)}
                </button>
              </div>
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-semibold">Confirm New Password</span>
              <div className="relative">
                <input
                  required
                  minLength={6}
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 pr-11 placeholder:text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center text-neutral-500 hover:text-ink"
                >
                  {renderEyeIcon(showConfirmPassword)}
                </button>
              </div>
            </label>

            {error && (
              <p role="alert" className="border border-red-300 bg-red-50 p-3 text-sm text-red-800">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-brand px-5 text-sm font-semibold text-white transition-all duration-200 hover:bg-navy active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
            >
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
                onClick={() => switchMode('login')}
                className="font-semibold text-neutral-600 hover:text-ink"
              >
                Back to Sign In
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 border-t border-slate-200 pt-5 text-center text-sm text-neutral-700">
          {mode === 'register' ? (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-bold text-brand hover:underline"
              >
                Sign in here
              </button>
            </>
          ) : (
            <>
              New to Moto Master?{' '}
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="font-bold text-brand hover:underline"
              >
                Create a customer account
              </button>
            </>
          )}
        </div>
      </div>
    </dialog>
  )
}

