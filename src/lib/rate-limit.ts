import { NextResponse } from 'next/server'

interface RateLimitBucket {
  count: number
  resetAt: number
}

declare global {
  var __motoMasterRateLimits: Map<string, RateLimitBucket> | undefined
}

const store =
  globalThis.__motoMasterRateLimits ??
  (globalThis.__motoMasterRateLimits = new Map<string, RateLimitBucket>())

function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }
  const realIp = req.headers.get('x-real-ip')?.trim()
  if (realIp) return realIp
  return 'unknown'
}

function pruneExpired(now: number) {
  if (store.size < 500) return
  for (const [key, bucket] of store.entries()) {
    if (bucket.resetAt <= now) {
      store.delete(key)
    }
  }
}

export interface RateLimitOptions {
  keyPrefix: string
  limit: number
  windowMs: number
}

/**
 * Checks per-IP rate limits using an in-memory fixed window.
 * Returns a 429 NextResponse when exceeded, or null when allowed.
 */
export function enforceRateLimit(
  req: Request,
  { keyPrefix, limit, windowMs }: RateLimitOptions
): NextResponse | null {
  const now = Date.now()
  pruneExpired(now)

  const ip = getClientIp(req)
  const key = `${keyPrefix}:${ip}`
  const existing = store.get(key)

  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs })
    return null
  }

  if (existing.count >= limit) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000))
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment and try again.' },
      {
        status: 429,
        headers: { 'Retry-After': String(retryAfterSec) },
      }
    )
  }

  existing.count += 1
  return null
}

