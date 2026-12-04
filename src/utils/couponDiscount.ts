import type { OfferDiscountType, OfferItem } from '../types/travel'
import { today } from '../components/TravelDatePicker'

export interface CouponEvaluationContext {
  subtotal: number
  adults: number
  children: number
  perUnitRate: number
}

export interface CouponEvaluationResult {
  status: 'none' | 'applied' | 'ineligible' | 'expired' | 'unknown'
  code: string
  offer?: OfferItem
  discountAmount: number
  finalPrice: number
  message: string
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

export function parseOfferExpiryIso(offer: Pick<OfferItem, 'expiresOn' | 'validTill'>): string | null {
  if (offer.expiresOn && /^\d{4}-\d{2}-\d{2}$/.test(offer.expiresOn)) {
    return offer.expiresOn
  }
  const raw = (offer.validTill || '').trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw
  const legacy = /^(?:valid (?:until|till)\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,})\s+(\d{4})$/i.exec(raw)
  if (!legacy) return null
  const monthIdx = MONTHS.indexOf(legacy[2].slice(0, 3).toLowerCase()) + 1
  if (monthIdx < 1) return null
  return `${legacy[3]}-${String(monthIdx).padStart(2, '0')}-${legacy[1].padStart(2, '0')}`
}

export function inferDiscountRule(offer: OfferItem): {
  type: OfferDiscountType
  value: number
} {
  if (offer.discountType && Number(offer.discountValue) > 0) {
    return {
      type: offer.discountType,
      value: Number(offer.discountValue),
    }
  }
  const text = `${offer.discountText || ''} ${offer.title || ''}`
  const pctMatch = /(\d+(?:\.\d+)?)\s*%/.exec(text)
  if (pctMatch) {
    return { type: 'percentage', value: Number(pctMatch[1]) }
  }
  const flatMatch = /(?:₹|rs\.?|inr)\s*([\d,]+)\s*(?:off|discount|save)?/i.exec(offer.discountText || '')
  if (flatMatch && /(?:off|discount|save|flat)/i.test(offer.discountText || '')) {
    return { type: 'flat', value: Number(flatMatch[1].replace(/,/g, '')) }
  }
  if (/free\s*child|child\s*free/i.test(text) || offer.discountType === 'free_child') {
    return { type: 'free_child', value: Number(offer.discountValue) || 2500 }
  }
  return { type: offer.discountType || 'flat', value: Number(offer.discountValue) || 0 }
}

function parseMinRequirements(minBooking?: string): { minAdults: number; minAmount: number } {
  const raw = minBooking || ''
  const paxMatch = /min(?:imum)?\.?\s*(\d+)\s*(?:paying\s*)?(?:adults?|travellers?|guests?|pax)/i.exec(raw)
  const amtMatch = /(?:₹|rs\.?|inr)\s*([\d,]+)/i.exec(raw)
  return {
    minAdults: paxMatch ? Number.parseInt(paxMatch[1], 10) : 0,
    minAmount: amtMatch ? Number.parseInt(amtMatch[1].replace(/,/g, ''), 10) : 0,
  }
}

export function evaluateCoupon(
  rawCode: string,
  offers: OfferItem[],
  ctx: CouponEvaluationContext,
): CouponEvaluationResult {
  const code = rawCode.trim().toUpperCase()
  const base = Math.max(0, Math.round(ctx.subtotal))
  if (!code) {
    return { status: 'none', code: '', discountAmount: 0, finalPrice: base, message: '' }
  }

  const offer = offers.find((o) => o.code.trim().toUpperCase() === code)
  if (!offer) {
    return {
      status: 'unknown',
      code,
      discountAmount: 0,
      finalPrice: base,
      message: `Promo code "${code}" does not match any live voucher. Clear or leave it for specialist verification.`,
    }
  }

  const expiry = parseOfferExpiryIso(offer)
  if (expiry && expiry < today()) {
    return {
      status: 'expired',
      code,
      offer,
      discountAmount: 0,
      finalPrice: base,
      message: `Voucher "${code}" expired (${offer.validTill}). Ask our team for current active discounts.`,
    }
  }

  const { minAdults, minAmount } = parseMinRequirements(offer.minBooking)
  if (minAdults > 0 && ctx.adults < minAdults) {
    return {
      status: 'ineligible',
      code,
      offer,
      discountAmount: 0,
      finalPrice: base,
      message: `${code} requires at least ${minAdults} paying adults (currently ${ctx.adults}).`,
    }
  }
  if (minAmount > 0 && base > 0 && base < minAmount) {
    return {
      status: 'ineligible',
      code,
      offer,
      discountAmount: 0,
      finalPrice: base,
      message: `${code} requires a minimum booking of ₹${minAmount.toLocaleString('en-IN')}.`,
    }
  }

  const rule = inferDiscountRule(offer)
  let discountAmount = 0

  if (rule.type === 'free_child') {
    if (ctx.children <= 0) {
      return {
        status: 'ineligible',
        code,
        offer,
        discountAmount: 0,
        finalPrice: base,
        message: `${code} (${offer.discountText}) applies when 1+ children (Ages 2–11) are added with ${Math.max(2, minAdults)} paying adults. You currently have 0 children.`,
      }
    }
    const perChildSaving = rule.value > 0 ? rule.value : Math.max(1500, Math.round((ctx.perUnitRate || 10000) * 0.2))
    discountAmount = Math.min(base, Math.round(perChildSaving * ctx.children))
  } else if (rule.type === 'percentage' && rule.value > 0) {
    discountAmount = Math.min(base, Math.round((base * rule.value) / 100))
  } else if (rule.type === 'flat' && rule.value > 0) {
    discountAmount = Math.min(base, Math.round(rule.value))
  }

  if (discountAmount <= 0 && base > 0) {
    return {
      status: 'ineligible',
      code,
      offer,
      discountAmount: 0,
      finalPrice: base,
      message: `${code} (${offer.discountText}) is verified as a complimentary perk — our specialist will include it on final review.`,
    }
  }

  const finalPrice = Math.max(0, base - discountAmount)
  const reasonLabel =
    rule.type === 'percentage'
      ? `${rule.value}% off applied`
      : rule.type === 'free_child'
        ? `Free child savings applied for ${ctx.children} ${ctx.children === 1 ? 'child' : 'children'}`
        : `${offer.discountText} applied`

  return {
    status: 'applied',
    code,
    offer,
    discountAmount,
    finalPrice,
    message: `${code} applied (${reasonLabel}): saving ₹${discountAmount.toLocaleString('en-IN')} off your quotation.`,
  }
}
