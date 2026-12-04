import type { BookingSubmission, PackageItem, PackagePricingTier, PackagePricingTiers } from '../types/travel'

export type TravelSeasonKey = 'offSeason' | 'season'

export interface MonthDayRange {
  start: string // MM-DD
  end: string   // MM-DD
}

export interface TripSeasonWindowAnalysis {
  classification: 'pure-off' | 'pure-peak' | 'split-season'
  startIso: string
  endIso: string
  daysCount: number
  peakDatesList: string[]
  offSeasonDatesList: string[]
  suggestedPureOffStart: string | null
  suggestedPurePeakStart: string | null
}

export interface SeasonLockValidation {
  blocked: boolean
  kind: 'valid' | 'opposite-season' | 'split-season'
  message: string | null
  analysis: TripSeasonWindowAnalysis | null
}

const MONTH_INDEX: Record<string, string> = {
  jan: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  may: '05',
  jun: '06',
  jul: '07',
  aug: '08',
  sep: '09',
  oct: '10',
  nov: '11',
  dec: '12',
}

export const DEFAULT_PEAK_SEASON_DATES = 'Apr 16 - Jul 05 & Dec 16 - Jan 05'
export const DEFAULT_OFF_SEASON_DATES = 'Jan 06 - Apr 15 & Jul 06 - Dec 15'

function toMonthDay(monthText: string, dayText: string): string | null {
  const month = MONTH_INDEX[monthText.slice(0, 3).toLowerCase()]
  if (!month) return null
  const day = Number.parseInt(dayText, 10)
  if (!Number.isFinite(day) || day < 1 || day > 31) return null
  const paddedDay = month === '02' && day === 28 ? '29' : String(day).padStart(2, '0')
  return `${month}-${paddedDay}`
}

export function parseMonthDayRanges(label?: string): MonthDayRange[] {
  const source = (label || '').trim() || DEFAULT_PEAK_SEASON_DATES
  const matches = source.matchAll(/([A-Za-z]{3,})\s+(\d{1,2})\s*[-–to]+\s*([A-Za-z]{3,})\s+(\d{1,2})/gi)
  const ranges: MonthDayRange[] = []
  for (const match of matches) {
    const start = toMonthDay(match[1], match[2])
    const end = toMonthDay(match[3], match[4])
    if (start && end) {
      ranges.push({ start, end })
    }
  }
  if (ranges.length > 0) return ranges
  if (source !== DEFAULT_PEAK_SEASON_DATES) {
    return parseMonthDayRanges(DEFAULT_PEAK_SEASON_DATES)
  }
  return [
    { start: '04-16', end: '07-05' },
    { start: '12-16', end: '01-05' },
  ]
}

export function addIsoDays(isoDate: string, offsetDays: number): string {
  const date = new Date(`${isoDate}T12:00:00Z`)
  if (Number.isNaN(date.getTime())) return isoDate
  date.setUTCDate(date.getUTCDate() + offsetDays)
  return date.toISOString().slice(0, 10)
}

export function isIsoDateInRange(isoDate: string, range: MonthDayRange): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false
  const mmdd = isoDate.slice(5)
  if (range.start <= range.end) {
    return mmdd >= range.start && mmdd <= range.end
  }
  // Wraps across Dec -> Jan (e.g. Dec 16 - Jan 05)
  return mmdd >= range.start || mmdd <= range.end
}

export function isDateInPeakSeason(isoDate: string, pricingTiers?: PackagePricingTiers): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false
  const ranges = parseMonthDayRanges(pricingTiers?.seasonDates)
  return ranges.some((range) => isIsoDateInRange(isoDate, range))
}

function findNearestPureStart(
  anchorIso: string,
  daysCount: number,
  target: 'pure-off' | 'pure-peak',
  pricingTiers?: PackagePricingTiers,
  direction: 'backward' | 'forward' = 'forward',
  minIso?: string,
): string | null {
  const span = Math.max(1, Math.min(30, daysCount))
  for (let step = 1; step <= 60; step++) {
    const candidate = addIsoDays(anchorIso, direction === 'backward' ? -step : step)
    if (minIso && candidate < minIso) continue
    let matchesAll = true
    for (let d = 0; d < span; d++) {
      const peak = isDateInPeakSeason(addIsoDays(candidate, d), pricingTiers)
      if ((target === 'pure-peak' && !peak) || (target === 'pure-off' && peak)) {
        matchesAll = false
        break
      }
    }
    if (matchesAll) return candidate
  }
  return null
}

export function analyzeTripSeasonWindow(
  startIso: string,
  daysCount: number,
  pricingTiers?: PackagePricingTiers,
  minIso?: string,
): TripSeasonWindowAnalysis | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startIso)) return null
  const span = Math.max(1, Math.min(30, daysCount || 1))
  const peakDatesList: string[] = []
  const offSeasonDatesList: string[] = []

  for (let i = 0; i < span; i++) {
    const currentIso = addIsoDays(startIso, i)
    if (isDateInPeakSeason(currentIso, pricingTiers)) {
      peakDatesList.push(currentIso)
    } else {
      offSeasonDatesList.push(currentIso)
    }
  }

  const classification: TripSeasonWindowAnalysis['classification'] =
    peakDatesList.length === 0
      ? 'pure-off'
      : offSeasonDatesList.length === 0
        ? 'pure-peak'
        : 'split-season'

  return {
    classification,
    startIso,
    endIso: addIsoDays(startIso, span - 1),
    daysCount: span,
    peakDatesList,
    offSeasonDatesList,
    suggestedPureOffStart:
      classification === 'pure-off'
        ? startIso
        : findNearestPureStart(startIso, span, 'pure-off', pricingTiers, 'backward', minIso) ||
          findNearestPureStart(startIso, span, 'pure-off', pricingTiers, 'forward', minIso),
    suggestedPurePeakStart:
      classification === 'pure-peak'
        ? startIso
        : findNearestPureStart(startIso, span, 'pure-peak', pricingTiers, 'forward', minIso) ||
          findNearestPureStart(startIso, span, 'pure-peak', pricingTiers, 'backward', minIso),
  }
}

export function formatShortIso(isoDate: string): string {
  const date = new Date(`${isoDate}T12:00:00Z`)
  if (Number.isNaN(date.getTime())) return isoDate
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export function validateSeasonLock(
  selectedSeason: TravelSeasonKey,
  startIso: string,
  daysCount: number,
  pricingTiers?: PackagePricingTiers,
  minIso?: string,
): SeasonLockValidation {
  if (!startIso) {
    return { blocked: false, kind: 'valid', message: null, analysis: null }
  }
  const analysis = analyzeTripSeasonWindow(startIso, daysCount, pricingTiers, minIso)
  if (!analysis) {
    return { blocked: false, kind: 'valid', message: null, analysis: null }
  }

  const peakWindowLabel = pricingTiers?.seasonDates || DEFAULT_PEAK_SEASON_DATES
  const offWindowLabel = pricingTiers?.offSeasonDates || DEFAULT_OFF_SEASON_DATES

  if (analysis.classification === 'split-season') {
    const firstPeak = formatShortIso(analysis.peakDatesList[0])
    const firstOff = formatShortIso(analysis.offSeasonDatesList[0])
    const startsInPeak = isDateInPeakSeason(startIso, pricingTiers)
    const spanOrder = startsInPeak
      ? `Peak Season (${firstPeak}) and extends into Off-Season (${firstOff})`
      : `Off-Season (${firstOff}) and continues into Peak Season (${firstPeak})`
    return {
      blocked: true,
      kind: 'split-season',
      message: `Your ${analysis.daysCount}-day journey starts in ${spanOrder}. Because Peak Season (${peakWindowLabel}) and Off-Season (${offWindowLabel}) use different tariffs, dates that cross between both seasons are unavailable together—please pick dates that stay within one season.`,
      analysis,
    }
  }

  if (selectedSeason === 'offSeason' && analysis.classification === 'pure-peak') {
    return {
      blocked: true,
      kind: 'opposite-season',
      message: `${formatShortIso(startIso)} falls during Peak Season (${peakWindowLabel}), so those dates are unavailable under Off-Season pricing. Switch to Peak Season rates below or choose an Off-Season departure date.`,
      analysis,
    }
  }

  if (selectedSeason === 'season' && analysis.classification === 'pure-off') {
    return {
      blocked: true,
      kind: 'opposite-season',
      message: `${formatShortIso(startIso)} falls during Off-Season (${offWindowLabel}), so those dates are unavailable under Peak Season pricing. Switch to Off-Season rates below or choose a Peak Season departure date.`,
      analysis,
    }
  }

  return { blocked: false, kind: 'valid', message: null, analysis }
}

export function getTierUnitPrice(
  tier: PackagePricingTier | undefined | null,
  season: TravelSeasonKey,
  fallback = 0,
): number {
  if (!tier) return fallback
  if (season === 'season') {
    return Number(tier.seasonPrice) || Number(tier.offSeasonPrice) || fallback
  }
  return Number(tier.offSeasonPrice) || Number(tier.seasonPrice) || fallback
}

export function resolvePackageTier(
  pkg: PackageItem | undefined,
  preferredTierName?: string,
  preferredHotelType?: BookingSubmission['hotelType'],
): PackagePricingTier | null {
  const tiers = pkg?.pricingTiers?.tiers ?? []
  if (tiers.length === 0) return null

  if (preferredTierName) {
    const exact = tiers.find((t) => t.name.toLowerCase() === preferredTierName.trim().toLowerCase())
    if (exact) return exact
  }

  if (preferredHotelType === 'Luxury 5-Star') {
    return tiers.find((t) => /premium|luxury/i.test(t.name)) ?? tiers[tiers.length - 1]
  }
  if (preferredHotelType === 'Deluxe') {
    return (
      tiers.find((t) => /plus|deluxe|boutique/i.test(t.name)) ??
      tiers.find((t) => /premium/i.test(t.name)) ??
      tiers[0]
    )
  }
  return tiers.find((t) => /^standard$/i.test(t.name)) ?? tiers[0]
}

export function hotelTypeForTierName(tierName?: string): BookingSubmission['hotelType'] {
  if (!tierName) return 'Standard'
  if (/premium|luxury/i.test(tierName)) return 'Luxury 5-Star'
  if (/plus|deluxe|boutique/i.test(tierName)) return 'Deluxe'
  if (/standard/i.test(tierName)) return 'Standard'
  return 'Flexible'
}

export function tierMetaSummary(tierName: string): { badge: string; shortLabel: string } {
  const lower = tierName.toLowerCase()
  if (lower.includes('premium')) {
    return { badge: 'Luxury Pick', shortLabel: '4★ Resorts · Prime Locations' }
  }
  if (lower.includes('plus')) {
    return { badge: 'Most Popular', shortLabel: '3★ Deluxe Stays · Balcony / View' }
  }
  return { badge: '', shortLabel: 'Clean 2–3★ Stays · Best Value' }
}
