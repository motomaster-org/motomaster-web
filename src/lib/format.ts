import type { CurrencyCode } from '@/types/store'

export function formatMoney(
  amount: number,
  currencyCode: CurrencyCode = 'INR',
  currencySymbol = '₹'
): string {
  const locale = currencyCode === 'INR' ? 'en-IN' : 'en-US'
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)
  return `${currencySymbol}${formatted}`
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
}

