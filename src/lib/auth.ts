import crypto from 'node:crypto'
import { cookies } from 'next/headers'
import type { User } from '@/types/store'
import { getUserById } from './db/user-repo'

const SESSION_COOKIE = 'mm_session'
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 14 // 14 days

declare global {
  var __motoMasterDevAuthSecret: string | undefined
}

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET?.trim()
  if (process.env.NODE_ENV === 'production') {
    if (!secret || secret.length < 32) {
      throw new Error(
        'AUTH_SECRET environment variable must be set and at least 32 characters long in production.'
      )
    }
    return secret
  }
  if (secret && secret.length > 0) {
    return secret
  }
  if (!globalThis.__motoMasterDevAuthSecret) {
    globalThis.__motoMasterDevAuthSecret = crypto.randomBytes(32).toString('hex')
  }
  return globalThis.__motoMasterDevAuthSecret
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':')
  if (!salt || !keyHex) return false
  const derived = crypto.scryptSync(password, salt, 64)
  const expected = Buffer.from(keyHex, 'hex')
  if (derived.length !== expected.length) return false
  return crypto.timingSafeEqual(derived, expected)
}

export function hashResetCode(email: string, code: string): string {
  const normalized = `${email.trim().toLowerCase()}:${code.trim()}`
  return crypto.createHmac('sha256', getAuthSecret()).update(normalized).digest('hex')
}

interface SessionPayload {
  uid: number
  role: 'customer' | 'admin'
  exp: number
}

export function signSessionToken(payload: Omit<SessionPayload, 'exp'>): string {
  const full: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SEC,
  }
  const encoded = Buffer.from(JSON.stringify(full)).toString('base64url')
  const sig = crypto.createHmac('sha256', getAuthSecret()).update(encoded).digest('base64url')
  return `${encoded}.${sig}`
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [encoded, sig] = parts
  const expectedSig = crypto.createHmac('sha256', getAuthSecret()).update(encoded).digest('base64url')
  const sigBuf = Buffer.from(sig)
  const expBuf = Buffer.from(expectedSig)
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload
    if (!parsed.uid || parsed.exp < Math.floor(Date.now() / 1000)) return null
    return parsed
  } catch {
    return null
  }
}

function isSecureCookieContext(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SITE_URL?.startsWith('https://') || process.env.VERCEL === '1'
  )
}

export async function setSessionCookie(user: Pick<User, 'id' | 'role'>): Promise<void> {
  const token = signSessionToken({ uid: user.id, role: user.role })
  const store = await cookies()
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureCookieContext(),
    path: '/',
    maxAge: SESSION_MAX_AGE_SEC,
  })
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies()
  store.set(SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureCookieContext(),
    path: '/',
    maxAge: 0,
  })
  store.delete(SESSION_COOKIE)
}

export async function getSessionUser(): Promise<User | null> {
  const store = await cookies()
  const raw = store.get(SESSION_COOKIE)?.value
  if (!raw) return null
  const payload = verifySessionToken(raw)
  if (!payload) return null
  return getUserById(payload.uid)
}

export async function requireSessionUser(): Promise<User> {
  const user = await getSessionUser()
  if (!user) {
    throw new Error('UNAUTHORIZED')
  }
  return user
}

export async function requireAdminUser(): Promise<User> {
  const user = await getSessionUser()
  if (!user || user.role !== 'admin') {
    throw new Error('FORBIDDEN')
  }
  return user
}

