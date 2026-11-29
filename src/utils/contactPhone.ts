export const DEFAULT_WHATSAPP_DIGITS = '918894998808'

/**
 * Normalizes any phone or WhatsApp input into a digits-only number suitable for
 * `https://wa.me/<digits>`. Falls back to the default concierge number when
 * the input is empty or too short to be a valid phone number.
 */
export function normalizeWhatsAppNumber(raw?: string): string {
  const digits = (raw ?? '').replace(/\D/g, '')
  if (!digits || digits.length < 10) return DEFAULT_WHATSAPP_DIGITS
  if (digits.length === 10) return `91${digits}`
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`
  return digits
}

/**
 * Formats a normalized phone number for readable UI display (e.g. `+91 88949 98808`).
 */
export function formatDisplayPhone(raw?: string): string {
  const digits = normalizeWhatsAppNumber(raw)
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`
  }
  return `+${digits}`
}

/**
 * Returns a sanitized `tel:+...` href for the given phone number.
 */
export function buildTelUrl(raw?: string): string {
  return `tel:+${normalizeWhatsAppNumber(raw)}`
}

/**
 * Builds a `https://wa.me/<digits>?text=...` URL routed to the package handler's
 * number (or the default concierge number if unset).
 */
export function buildWhatsAppUrl(phone: string | undefined, message: string): string {
  const target = normalizeWhatsAppNumber(phone)
  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`
}
