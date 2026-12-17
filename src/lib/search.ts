import type { Product } from '@/types/store'

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function editDistance(a: string, b: string, maxLimit = 3): number {
  const m = a.length
  const n = b.length
  if (Math.abs(m - n) > maxLimit) return maxLimit + 1
  if (m === 0) return n
  if (n === 0) return m

  let prev = Array.from({ length: n + 1 }, (_, i) => i)
  for (let i = 1; i <= m; i++) {
    const curr = new Array<number>(n + 1)
    curr[0] = i
    let rowMin = i
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      const v = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost)
      curr[j] = v
      if (v < rowMin) rowMin = v
    }
    if (rowMin > maxLimit) return maxLimit + 1
    prev = curr
  }
  return prev[n]
}

function isSubsequence(needle: string, haystack: string): boolean {
  if (needle.length < 3 || needle.length > haystack.length) return false
  let i = 0
  for (let j = 0; j < haystack.length && i < needle.length; j++) {
    if (needle[i] === haystack[j]) i++
  }
  return i === needle.length
}

function scoreTokenAgainstWords(token: string, words: string[]): number {
  let best = 0
  const maxTypos = token.length <= 2 ? 0 : token.length <= 5 ? 1 : 2

  for (const word of words) {
    if (word === token) return 100
    if (word.startsWith(token)) {
      best = Math.max(best, 85)
      continue
    }
    if (word.includes(token)) {
      best = Math.max(best, 72)
      continue
    }
    if (maxTypos > 0 && word.length >= 3) {
      const dist = editDistance(token, word, maxTypos)
      if (dist <= maxTypos) {
        best = Math.max(best, dist === 1 ? 58 : 42)
        continue
      }
      // Also allow prefix-typo match against longer words (e.g. "glss" -> "glassy", "mensrn" -> "menzerna")
      if (word.length > token.length) {
        const prefixSlice = word.slice(0, Math.min(word.length, token.length + 1))
        const prefixDist = editDistance(token, prefixSlice, 1)
        if (prefixDist <= 1) {
          best = Math.max(best, 52)
          continue
        }
      }
      if (isSubsequence(token, word) && token.length >= 3 && word.length - token.length <= 4) {
        best = Math.max(best, 38)
      }
    }
  }

  return best
}

export function searchProducts(products: Product[], rawQuery: string): Product[] {
  const normalizedQuery = normalize(rawQuery)
  if (!normalizedQuery) return products

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean)
  const scored: Array<{ product: Product; score: number }> = []

  for (const product of products) {
    const titleBrandText = normalize(`${product.brandName} ${product.name} ${product.sku}`)
    const categorySubtitleText = normalize(
      `${product.categoryName} ${product.subtitle} ${product.volumeLabel}`
    )
    const descriptionText = normalize(product.description)

    const titleWords = titleBrandText.split(/\s+/).filter(Boolean)
    const metaWords = categorySubtitleText.split(/\s+/).filter(Boolean)
    const descWords = descriptionText.split(/\s+/).filter(Boolean)

    let totalScore = 0
    let matchedTokens = 0

    // Direct full-phrase boost
    if (titleBrandText.includes(normalizedQuery)) {
      totalScore += 180
    } else if (categorySubtitleText.includes(normalizedQuery)) {
      totalScore += 95
    }

    for (const token of tokens) {
      const titleScore = scoreTokenAgainstWords(token, titleWords)
      const metaScore = scoreTokenAgainstWords(token, metaWords)
      const descScore = token.length >= 3 ? scoreTokenAgainstWords(token, descWords) : 0

      const bestForToken = Math.max(titleScore * 1.4, metaScore * 1.0, descScore * 0.55)
      if (bestForToken > 0) {
        matchedTokens += 1
        totalScore += bestForToken
      }
    }

    // Require either all tokens matching (for 1-2 words) or majority of tokens matching (for longer queries)
    const minRequired = tokens.length <= 2 ? tokens.length : Math.ceil(tokens.length * 0.6)
    if (matchedTokens >= minRequired && totalScore > 0) {
      // Bonus if every token matched
      if (matchedTokens === tokens.length) totalScore += 40
      if (product.isBestSeller) totalScore += 6
      if (product.isFeatured) totalScore += 4
      scored.push({ product, score: totalScore })
    }
  }

  scored.sort((a, b) => b.score - a.score)
  return scored.map((entry) => entry.product)
}

