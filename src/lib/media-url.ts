/**
 * Adds on-the-fly Cloudinary WebP + quality + max-width transformations
 * without mutating the underlying database URL.
 */
export function toOptimizedProductWebpUrl(url: string, maxWidth = 1000): string {
  const trimmed = url.trim()
  if (!trimmed || !trimmed.startsWith('https://res.cloudinary.com/')) {
    return trimmed
  }
  const marker = '/image/upload/'
  const idx = trimmed.indexOf(marker)
  if (idx === -1) return trimmed

  const prefix = trimmed.slice(0, idx + marker.length)
  const rest = trimmed.slice(idx + marker.length)
  // Avoid double-transforming URLs that already specify f_ or q_ directives.
  const firstSegment = rest.split('/')[0] || ''
  if (!/^v\d+$/.test(firstSegment) && (firstSegment.includes('f_') || firstSegment.includes('q_'))) {
    return trimmed
  }
  return `${prefix}f_webp,q_auto:good,w_${maxWidth},c_limit/${rest}`
}

