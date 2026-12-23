import type {
  ShippingType,
  StoreSettings,
  WeightShippingSlab,
  WeightUnit,
} from '@/types/store'

export const DEFAULT_NON_WEIGHT_FREE_THRESHOLD = 1000
export const DEFAULT_NON_WEIGHT_FIXED_CHARGE = 149
export const DEFAULT_WEIGHT_BASE_GRAMS = 1000
export const DEFAULT_WEIGHT_BASE_CHARGE = 99
export const DEFAULT_WEIGHT_ADDITIONAL_KG_CHARGE = 50

export const DEFAULT_WEIGHT_SHIPPING_SLABS: WeightShippingSlab[] = [
  { id: 'slab-1kg', label: 'Up to 1 kg', minGrams: 0, maxGrams: 1000, charge: 99 },
  { id: 'slab-3kg', label: '1 kg – 3 kg', minGrams: 1001, maxGrams: 3000, charge: 149 },
  { id: 'slab-5kg', label: '3 kg – 5 kg', minGrams: 3001, maxGrams: 5000, charge: 249 },
  { id: 'slab-10kg', label: '5 kg – 10 kg', minGrams: 5001, maxGrams: 10000, charge: 399 },
  { id: 'slab-10kg-plus', label: 'Above 10 kg', minGrams: 10001, maxGrams: null, charge: 549 },
]

export function toGrams(weight: number | null | undefined, unit: WeightUnit | null | undefined): number {
  if (weight == null || !Number.isFinite(weight) || weight <= 0) return 0
  return unit === 'kg' ? Number((weight * 1000).toFixed(2)) : Number(weight.toFixed(2))
}

export function formatWeightFromGrams(grams: number): string {
  if (!Number.isFinite(grams) || grams <= 0) return '0 g'
  if (grams >= 1000) {
    const kg = grams / 1000
    return `${Number.isInteger(kg) ? kg : Number(kg.toFixed(2))} kg`
  }
  return `${Math.round(grams)} g`
}

export function normalizeWeightSlabs(slabs?: WeightShippingSlab[] | null): WeightShippingSlab[] {
  if (!Array.isArray(slabs) || slabs.length === 0) {
    return DEFAULT_WEIGHT_SHIPPING_SLABS
  }
  const valid = slabs
    .filter(
      (s) =>
        s &&
        typeof s.label === 'string' &&
        Number.isFinite(Number(s.minGrams)) &&
        Number(s.minGrams) >= 0 &&
        (s.maxGrams === null || s.maxGrams === undefined || (Number.isFinite(Number(s.maxGrams)) && Number(s.maxGrams) >= Number(s.minGrams))) &&
        Number.isFinite(Number(s.charge)) &&
        Number(s.charge) >= 0
    )
    .map((s, idx) => ({
      id: String(s.id || `slab-${idx + 1}`),
      label: s.label.trim() || `Slab ${idx + 1}`,
      minGrams: Number(s.minGrams),
      maxGrams: s.maxGrams === null || s.maxGrams === undefined ? null : Number(s.maxGrams),
      charge: Number(Number(s.charge).toFixed(2)),
    }))
    .sort((a, b) => a.minGrams - b.minGrams)

  return valid.length > 0 ? valid : DEFAULT_WEIGHT_SHIPPING_SLABS
}

export interface ShippingLineInput {
  unitPrice: number
  quantity: number
  shippingType: ShippingType
  weight: number | null
  weightUnit: WeightUnit
}

export type ShippingSettingsInput = Pick<
  StoreSettings,
  | 'nonWeightShippingEnabled'
  | 'nonWeightFixedCharge'
  | 'nonWeightFreeShippingThreshold'
  | 'weightShippingSlabs'
> &
  Partial<
    Pick<
      StoreSettings,
      'weightPricingMode' | 'weightBaseGrams' | 'weightBaseCharge' | 'weightAdditionalKgCharge'
    >
  >

export function calculateWeightChargeForGrams(
  totalWeightGrams: number,
  settings: Pick<
    ShippingSettingsInput,
    | 'weightPricingMode'
    | 'weightBaseGrams'
    | 'weightBaseCharge'
    | 'weightAdditionalKgCharge'
    | 'weightShippingSlabs'
  >
): { weightShippingFee: number; matchedWeightSlab: WeightShippingSlab | null } {
  if (!Number.isFinite(totalWeightGrams) || totalWeightGrams <= 0) {
    return { weightShippingFee: 0, matchedWeightSlab: null }
  }

  const mode = settings.weightPricingMode === 'slabs' ? 'slabs' : 'per_kg'
  if (mode === 'slabs') {
    const slabs = normalizeWeightSlabs(settings.weightShippingSlabs)
    const matchedWeightSlab =
      slabs.find(
        (slab) =>
          totalWeightGrams >= slab.minGrams &&
          (slab.maxGrams === null || totalWeightGrams <= slab.maxGrams)
      ) ?? slabs[slabs.length - 1]
    return {
      weightShippingFee: matchedWeightSlab ? Number(matchedWeightSlab.charge.toFixed(2)) : 0,
      matchedWeightSlab,
    }
  }

  const baseGrams = Math.max(1, Number(settings.weightBaseGrams) || DEFAULT_WEIGHT_BASE_GRAMS)
  const baseCharge = Math.max(0, Number(settings.weightBaseCharge ?? DEFAULT_WEIGHT_BASE_CHARGE) || 0)
  const additionalKgCharge = Math.max(
    0,
    Number(settings.weightAdditionalKgCharge ?? DEFAULT_WEIGHT_ADDITIONAL_KG_CHARGE) || 0
  )

  if (totalWeightGrams <= baseGrams) {
    return { weightShippingFee: Number(baseCharge.toFixed(2)), matchedWeightSlab: null }
  }

  const extraGrams = totalWeightGrams - baseGrams
  const additionalKgs = Math.ceil(extraGrams / 1000)
  const weightShippingFee = Number((baseCharge + additionalKgs * additionalKgCharge).toFixed(2))
  return { weightShippingFee, matchedWeightSlab: null }
}

export interface ShippingCalculationResult {
  subtotal: number
  weightBasedSubtotal: number
  nonWeightBasedSubtotal: number
  hasWeightBasedItems: boolean
  hasNonWeightBasedItems: boolean
  totalWeightGrams: number
  matchedWeightSlab: WeightShippingSlab | null
  weightShippingFee: number
  nonWeightShippingFee: number
  nonWeightShippingFree: boolean
  nonWeightShippingEnabled: boolean
  nonWeightFixedCharge: number
  nonWeightFreeShippingThreshold: number
  amountToFreeNonWeightShipping: number
  totalShippingFee: number
  totalAmount: number
}

export function calculateHybridShipping(
  items: ShippingLineInput[],
  settings: ShippingSettingsInput
): ShippingCalculationResult {
  let subtotal = 0
  let weightBasedSubtotal = 0
  let nonWeightBasedSubtotal = 0
  let hasWeightBasedItems = false
  let hasNonWeightBasedItems = false
  let totalWeightGrams = 0

  for (const item of items) {
    const qty = Math.max(0, Math.floor(Number(item.quantity) || 0))
    if (qty <= 0) continue
    const unitPrice = Math.max(0, Number(item.unitPrice) || 0)
    const lineTotal = unitPrice * qty
    subtotal += lineTotal

    if (item.shippingType === 'weight_based') {
      hasWeightBasedItems = true
      weightBasedSubtotal += lineTotal
      totalWeightGrams += toGrams(item.weight, item.weightUnit) * qty
    } else {
      hasNonWeightBasedItems = true
      nonWeightBasedSubtotal += lineTotal
    }
  }

  subtotal = Number(subtotal.toFixed(2))
  weightBasedSubtotal = Number(weightBasedSubtotal.toFixed(2))
  nonWeightBasedSubtotal = Number(nonWeightBasedSubtotal.toFixed(2))
  totalWeightGrams = Number(totalWeightGrams.toFixed(2))

  let matchedWeightSlab: WeightShippingSlab | null = null
  let weightShippingFee = 0

  if (hasWeightBasedItems && totalWeightGrams > 0) {
    const weightResult = calculateWeightChargeForGrams(totalWeightGrams, settings)
    matchedWeightSlab = weightResult.matchedWeightSlab
    weightShippingFee = weightResult.weightShippingFee
  }

  const nonWeightShippingEnabled = Boolean(settings.nonWeightShippingEnabled)
  const nonWeightFixedCharge = Math.max(0, Number(settings.nonWeightFixedCharge) || 0)
  const nonWeightFreeShippingThreshold = Math.max(
    0,
    Number(settings.nonWeightFreeShippingThreshold) || 0
  )

  let nonWeightShippingFee = 0
  let nonWeightShippingFree = false
  let amountToFreeNonWeightShipping = 0

  if (hasNonWeightBasedItems && !hasWeightBasedItems && subtotal > 0) {
    if (!nonWeightShippingEnabled) {
      nonWeightShippingFee = 0
      nonWeightShippingFree = true
    } else if (subtotal >= nonWeightFreeShippingThreshold) {
      nonWeightShippingFee = 0
      nonWeightShippingFree = true
    } else {
      nonWeightShippingFee = Number(nonWeightFixedCharge.toFixed(2))
      nonWeightShippingFree = false
      amountToFreeNonWeightShipping = Number(
        Math.max(0, nonWeightFreeShippingThreshold - subtotal).toFixed(2)
      )
    }
  }

  const totalShippingFee = Number((weightShippingFee + nonWeightShippingFee).toFixed(2))
  const totalAmount = Number((subtotal + totalShippingFee).toFixed(2))

  return {
    subtotal,
    weightBasedSubtotal,
    nonWeightBasedSubtotal,
    hasWeightBasedItems,
    hasNonWeightBasedItems,
    totalWeightGrams,
    matchedWeightSlab,
    weightShippingFee,
    nonWeightShippingFee,
    nonWeightShippingFree,
    nonWeightShippingEnabled,
    nonWeightFixedCharge,
    nonWeightFreeShippingThreshold,
    amountToFreeNonWeightShipping,
    totalShippingFee,
    totalAmount,
  }
}
