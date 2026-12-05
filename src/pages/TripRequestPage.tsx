import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { CatalogPhoto } from '../components/CatalogPhoto'
import { Icon } from '../components/Icon'
import { ReferenceTicketCard } from '../components/ReferenceTicketCard'
import { dateLabel, today } from '../components/TravelDatePicker'
import { allPackages as staticPackages, formatPrice, offers as staticOffers } from '../data/travelData'
import { dataStore } from '../services/dataStore'
import type { BookingSubmission, Currency, OfferItem, PackageItem, RouteName, TravelSearch } from '../types/travel'
import { evaluateCoupon } from '../utils/couponDiscount'
import {
  DEFAULT_OFF_SEASON_DATES,
  DEFAULT_PEAK_SEASON_DATES,
  getTierUnitPrice,
  hotelTypeForTierName,
  isDateInPeakSeason,
  resolvePackageTier,
  tierMetaSummary,
  validateSeasonLock,
  type TravelSeasonKey,
} from '../utils/seasonPricing'

export interface TripRequestIntent {
  entryId: string
  packageId?: string
  title: string
  price: number
  returnTo: RouteName
  priceUnit?: string
  initialHotelType?: BookingSubmission['hotelType']
  initialTierName?: string
  initialSeason?: TravelSeasonKey
  daysCount?: number
  initialOfferCode?: string
  image?: string
  detail?: string
  travelSearch?: TravelSearch
}

const accommodationOptions: { value: BookingSubmission['hotelType']; label: string; hint: string }[] = [
  { value: 'Flexible', label: 'Help me choose', hint: 'Best-value match for your dates' },
  { value: 'Standard', label: 'Comfort stays', hint: 'Clean 3-star & homestay picks' },
  { value: 'Deluxe', label: 'Boutique or heritage stays', hint: 'Scenic views & curated dining' },
  { value: 'Luxury 5-Star', label: 'Luxury stays', hint: '5-star resorts & private suites' },
]

const quickPreferenceNotes = [
  'Telugu-speaking tour captain',
  'Honeymoon room setup',
  'Pure veg meals',
  'Private cab throughout',
]

function GuestCount({ label, value, minimum, onChange }: {
  label: string
  value: number
  minimum: number
  onChange: (value: number) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#dfe5df] bg-white px-4 py-3">
      <div>
        <span className="block text-sm font-semibold text-[#173631]">{label}</span>
        <span className="block text-[11px] text-[#52635d]">
          {label === 'Adults' ? 'Ages 12+' : 'Ages 2–11'}
        </span>
      </div>
      <div className="inline-flex items-center gap-2">
        <button
          type="button"
          aria-label={`Remove one from ${label.toLowerCase()}`}
          disabled={value <= minimum}
          onClick={() => onChange(Math.max(minimum, value - 1))}
          className="grid size-8 place-items-center rounded-full border border-[#cfd8d2] bg-white text-[#173631] transition-colors hover:border-[#0b4941] hover:bg-[#eef5f2] disabled:opacity-35"
        >
          <Icon name="minus" size={14} />
        </button>
        <input
          type="number"
          min={minimum}
          max={99}
          inputMode="numeric"
          aria-label={`${label} count`}
          value={value}
          onChange={(event) => {
            const parsed = Number.parseInt(event.target.value, 10)
            if (!Number.isFinite(parsed)) {
              onChange(minimum)
              return
            }
            onChange(Math.max(minimum, Math.min(99, parsed)))
          }}
          className="w-12 rounded-lg border border-[#dce4df] bg-[#f8fbf9] py-1 text-center text-sm font-bold text-[#072f2b] outline-none focus:border-[#0b4941] focus:bg-white"
        />
        <button
          type="button"
          aria-label={`Add one to ${label.toLowerCase()}`}
          disabled={value >= 99}
          onClick={() => onChange(Math.min(99, value + 1))}
          className="grid size-8 place-items-center rounded-full border border-[#cfd8d2] bg-white text-[#173631] transition-colors hover:border-[#0b4941] hover:bg-[#eef5f2] disabled:opacity-35"
        >
          <Icon name="plus" size={14} />
        </button>
      </div>
    </div>
  )
}

function computeSubtotal(unitPrice: number, adults: number, priceUnit?: string): number {
  if (!unitPrice || unitPrice <= 0) return 0
  if (priceUnit?.toLowerCase() === 'per couple') {
    return Math.round(unitPrice * Math.max(1, Math.ceil(adults / 2)))
  }
  return Math.round(unitPrice * adults)
}

export function TripRequestPage({
  request,
  packages,
  offers,
  currency,
  navigate,
  onTrack,
}: {
  request: TripRequestIntent | undefined
  packages?: PackageItem[]
  offers?: OfferItem[]
  currency: Currency
  navigate: (route: RouteName) => void
  onTrack: (reference: string) => void
}) {
  const catalogPackages = packages && packages.length > 0 ? packages : staticPackages
  const catalogOffers = offers && offers.length > 0 ? offers : staticOffers

  const linkedPackage = useMemo(() => {
    if (!request?.packageId) return undefined
    return catalogPackages.find((pkg) => pkg.id === request.packageId)
  }, [catalogPackages, request?.packageId])

  const tiers = linkedPackage?.pricingTiers?.tiers ?? []
  const hasTieredPricing = tiers.length > 0
  const tripDays = Math.max(1, request?.daysCount ?? linkedPackage?.daysCount ?? 1)

  const [step, setStep] = useState(1)
  const [travelDate, setTravelDate] = useState(request?.travelSearch?.departure ?? '')
  const [selectedSeason, setSelectedSeason] = useState<TravelSeasonKey>(() => {
    if (request?.initialSeason) return request.initialSeason
    const dep = request?.travelSearch?.departure
    if (dep && isDateInPeakSeason(dep, linkedPackage?.pricingTiers)) return 'season'
    return 'offSeason'
  })
  const [selectedTierName, setSelectedTierName] = useState<string>(() => {
    const resolved = resolvePackageTier(linkedPackage, request?.initialTierName, request?.initialHotelType)
    return resolved?.name || request?.initialTierName || 'Standard'
  })
  const [adults, setAdults] = useState(request?.travelSearch?.adults ?? 2)
  const [children, setChildren] = useState(request?.travelSearch?.children ?? 0)
  const [hotelType, setHotelType] = useState<BookingSubmission['hotelType']>(() => {
    if (hasTieredPricing) {
      const resolved = resolvePackageTier(linkedPackage, request?.initialTierName, request?.initialHotelType)
      return hotelTypeForTierName(resolved?.name)
    }
    return request?.initialHotelType ?? 'Flexible'
  })
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [notes, setNotes] = useState('')
  const [promoDraft, setPromoDraft] = useState(request?.initialOfferCode ?? '')
  const [appliedPromoCode, setAppliedPromoCode] = useState(request?.initialOfferCode ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reference, setReference] = useState<string | undefined>(() => window.history.state?.tripRequestReference)
  const [submittedQuote, setSubmittedQuote] = useState<number | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const stepHeading = useRef<HTMLHeadingElement>(null)
  const pending = useRef(false)
  const attempt = useRef<{ fingerprint: string; reference: string }>(undefined)

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [reference])

  const backRoute = request?.returnTo ?? 'packages'
  const priceUnit = linkedPackage?.pricingTiers?.perUnit ?? request?.priceUnit

  const activeTier = useMemo(() => {
    if (!hasTieredPricing) return null
    return resolvePackageTier(linkedPackage, selectedTierName, hotelType) ?? tiers[0]
  }, [hasTieredPricing, linkedPackage, selectedTierName, hotelType, tiers])

  const activeUnitRate = hasTieredPricing
    ? getTierUnitPrice(activeTier, selectedSeason, request?.price ?? 0)
    : (request?.price ?? 0)

  const offSeasonUnitRate = hasTieredPricing
    ? getTierUnitPrice(activeTier, 'offSeason', activeUnitRate)
    : activeUnitRate

  const peakSeasonUnitRate = hasTieredPricing
    ? getTierUnitPrice(activeTier, 'season', activeUnitRate)
    : activeUnitRate

  const subtotalEstimate = computeSubtotal(activeUnitRate, adults, priceUnit)
  const offSeasonSubtotal = computeSubtotal(offSeasonUnitRate, adults, priceUnit)
  const peakSeasonSubtotal = computeSubtotal(peakSeasonUnitRate, adults, priceUnit)
  const hasRate = activeUnitRate > 0

  const couponResult = useMemo(
    () =>
      evaluateCoupon(appliedPromoCode, catalogOffers, {
        subtotal: subtotalEstimate,
        adults,
        children,
        perUnitRate: activeUnitRate,
      }),
    [appliedPromoCode, catalogOffers, subtotalEstimate, adults, children, activeUnitRate],
  )

  const finalEstimate = hasRate ? couponResult.finalPrice : 0

  const seasonValidation = useMemo(() => {
    if (!travelDate || (!hasTieredPricing && !linkedPackage?.pricingTiers)) {
      return { blocked: false, kind: 'valid' as const, message: null, analysis: null }
    }
    return validateSeasonLock(selectedSeason, travelDate, tripDays, linkedPackage?.pricingTiers, today())
  }, [travelDate, hasTieredPricing, linkedPackage?.pricingTiers, selectedSeason, tripDays])

  const guests = `${adults} ${adults === 1 ? 'adult' : 'adults'}${children ? ` · ${children} ${children === 1 ? 'child' : 'children'}` : ''}`
  const activeSeasonLabel = selectedSeason === 'season' ? 'Peak Season' : 'Off-Season'
  const activeTierSummary = hasTieredPricing
    ? `${activeTier?.name || selectedTierName} (${activeSeasonLabel})`
    : request?.detail

  const handleSelectTier = (tierName: string) => {
    setSelectedTierName(tierName)
    setHotelType(hotelTypeForTierName(tierName))
    setError('')
  }

  const handleApplyPromo = () => {
    const cleaned = promoDraft.trim().toUpperCase()
    setPromoDraft(cleaned)
    setAppliedPromoCode(cleaned)
  }

  const handleClearPromo = () => {
    setPromoDraft('')
    setAppliedPromoCode('')
  }

  const goToStep = (next: number) => {
    setError('')
    setStep(next)
    requestAnimationFrame(() => {
      const title = stepHeading.current
      if (!title) return
      title.focus({ preventScroll: true })
      title.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    })
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!request || pending.current) return
    if (travelDate && travelDate < today()) {
      setStep(1)
      setError('Choose today or a future departure date.')
      return
    }
    if (seasonValidation.blocked) {
      setStep(1)
      setError(seasonValidation.message || 'Resolve the Peak / Off-Season date conflict before continuing.')
      return
    }
    if (step === 1) {
      goToStep(2)
      return
    }
    const digits = phone.replace(/\D/g, '').replace(/^00/, '')
    if (!name.trim() || digits.length < 8 || digits.length > 15) {
      setError('Enter your name and a phone number where we can reach you.')
      return
    }

    const baseTitle = request.title.trim()
    const seasonSuffix = hasTieredPricing ? ` · ${activeTier?.name || selectedTierName} (${activeSeasonLabel})` : ''
    const displayPackageTitle =
      seasonSuffix && !baseTitle.includes(activeSeasonLabel) ? `${baseTitle}${seasonSuffix}` : baseTitle
    const safePackageName =
      displayPackageTitle.length > 255
        ? `${displayPackageTitle.slice(0, 252).trimEnd()}...`
        : displayPackageTitle

    const couponLine =
      couponResult.status === 'applied'
        ? `Promo ${couponResult.code} applied (-₹${couponResult.discountAmount.toLocaleString('en-IN')} off ₹${subtotalEstimate.toLocaleString('en-IN')})`
        : appliedPromoCode.trim()
          ? `Offer code noted (${couponResult.status}): ${appliedPromoCode.trim().toUpperCase()}`
          : ''

    const details = {
      packageId: request.packageId,
      packageName: safePackageName,
      travelDate,
      adults,
      children,
      hotelType,
      customerName: name.trim(),
      customerPhone: phone.trim(),
      customerEmail: email.trim(),
      specialRequests: [
        displayPackageTitle.length > 255 ? `Selected Package: ${displayPackageTitle}` : '',
        request.detail && request.detail !== baseTitle ? `Route / Duration: ${request.detail}` : '',
        hasTieredPricing ? `Season Lock: ${activeSeasonLabel} · Tier: ${activeTier?.name || selectedTierName}` : '',
        children > 0 ? `Children included: ${children} (Ages 2–11)` : '',
        couponLine,
        notes.trim(),
      ]
        .filter(Boolean)
        .join('\n')
        .slice(0, 1500),
      totalPrice: Math.round(finalEstimate),
    }

    const fingerprint = JSON.stringify(details)
    if (attempt.current?.fingerprint !== fingerprint) {
      attempt.current = { fingerprint, reference: `CT-${crypto.randomUUID().slice(0, 13).replace('-', '').toUpperCase()}` }
    }
    const requestId = attempt.current.reference
    pending.current = true
    setBusy(true)
    setError('')
    try {
      const savedReference = await dataStore.addBooking({
        ...details,
        bookingId: requestId,
        submittedAt: new Date().toISOString(),
        status: 'Pending',
        paymentStatus: 'Unpaid',
      })
      if (window.location.hash === '#/trip-request' && window.history.state?.tripRequest?.entryId === request.entryId) {
        window.history.replaceState({ ...window.history.state, tripRequestReference: savedReference }, '')
        window.scrollTo({ top: 0, behavior: 'instant' })
      }
      setSubmittedQuote(Math.round(finalEstimate))
      setReference(savedReference)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'We could not send your request. Please try again.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  if (reference) {
    const confirmedAmount = submittedQuote ?? finalEstimate
    return (
      <main className="min-h-[75vh] bg-white py-12 sm:py-16">
        <div className="shell max-w-2xl">
          <div className="rounded-[28px] border border-[#dce5de] bg-white p-6 sm:p-10 shadow-sm text-center space-y-6">
            <div className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-50 border border-emerald-200 text-[#0b4941]">
              <Icon name="check" size={26} />
            </div>
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-700">
                Quote Request Confirmed
              </span>
              <h1 ref={heading} tabIndex={-1} className="font-serif text-3xl sm:text-4xl text-[#072f2b]">
                Request received
              </h1>
              <p className="text-sm text-[#52635d] max-w-md mx-auto">
                Our travel specialist will review availability and contact you with a personalised quote.
              </p>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-[#e6ece7] bg-white p-4 text-left">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#5c706a]">Request reference</dt>
                <dd className="quote-reference mt-0.5 font-mono text-base font-bold text-[#072f2b]">{reference}</dd>
              </div>
              {request && (
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#5c706a]">Journey</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#173631]">
                    {request.title}
                    {hasTieredPricing ? ` · ${activeTier?.name || selectedTierName} (${activeSeasonLabel})` : ''}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#5c706a]">Quotation estimate</dt>
                <dd className="mt-0.5 text-sm font-bold text-[#072f2b]">
                  {confirmedAmount > 0 ? formatPrice(confirmedAmount, currency) : 'Custom quote requested'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#5c706a]">Status &amp; Payment</dt>
                <dd className="mt-0.5 text-sm font-semibold text-blue-700">Pending Review · No payment taken</dd>
              </div>
            </dl>
            <ReferenceTicketCard
              reference={reference}
              journeyTitle={
                request
                  ? `${request.title}${hasTieredPricing ? ` · ${activeTier?.name || selectedTierName} (${activeSeasonLabel})` : ''}`
                  : undefined
              }
              quoteText={confirmedAmount > 0 ? formatPrice(confirmedAmount, currency) : undefined}
            />
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                className="inline-flex items-center gap-2 rounded-full bg-[#0b4941] px-6 py-3 text-sm font-semibold text-white hover:bg-[#072f2b] transition-colors"
                type="button"
                onClick={() => onTrack(reference)}
              >
                Track this request <Icon name="arrow" size={16} />
              </button>
              <button
                className="inline-flex items-center gap-2 rounded-full border border-[#cfd8d2] bg-white px-6 py-3 text-sm font-semibold text-[#173631] hover:bg-[#f4f7f5] transition-colors"
                type="button"
                onClick={() => navigate(backRoute)}
              >
                Back to your journey
              </button>
            </div>
          </div>
        </div>
      </main>
    )
  }

  if (!request) {
    return (
      <main className="min-h-[70vh] bg-white py-16">
        <div className="shell max-w-lg text-center space-y-5 rounded-[28px] border border-[#dce5de] bg-white p-8 shadow-sm">
          <h1 ref={heading} tabIndex={-1} className="font-serif text-3xl text-[#072f2b]">Choose a journey</h1>
          <p className="text-sm text-[#52635d]">Select a trip to start your private quote request.</p>
          <button
            className="inline-flex items-center gap-2 rounded-full bg-[#0b4941] px-6 py-3 text-sm font-semibold text-white hover:bg-[#072f2b]"
            type="button"
            onClick={() => navigate('packages')}
          >
            Browse holiday packages <Icon name="arrow" size={16} />
          </button>
        </div>
      </main>
    )
  }

  const selectedAccommodation = accommodationOptions.find((item) => item.value === hotelType)
  const addQuickNote = (chip: string) => {
    setNotes((prev) => {
      if (prev.toLowerCase().includes(chip.toLowerCase())) return prev
      return prev.trim() ? `${prev.trim()}, ${chip}` : chip
    })
  }

  return (
    <main className="min-h-[82vh] bg-white py-8 sm:py-12">
      <div className="shell max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0b4941] hover:underline disabled:opacity-50"
            onClick={() => navigate(backRoute)}
            disabled={busy}
          >
            <Icon name="arrow" size={16} className="rotate-180" /> Back to your journey
          </button>
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/80 px-3.5 py-1.5 text-xs font-semibold text-blue-800">
            <Icon name="shield" size={14} className="text-blue-600" />
            Specialist reply within 30 mins · No payment required
          </span>
        </div>

        <header className="space-y-2 max-w-2xl">
          <h1 ref={heading} tabIndex={-1} className="font-serif text-3xl sm:text-5xl font-normal tracking-tight text-[#072f2b]">
            Request a private quote
          </h1>
          <p className="text-sm sm:text-base text-[#52635d] leading-relaxed">
            Confirm your season, stay tier, and travel dates below. Your quote updates automatically with zero online payment required.
          </p>
        </header>

        <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.3fr)_minmax(340px,0.95fr)]">
          <form className="rounded-[26px] border border-[#dce5de] bg-white p-5 sm:p-8 shadow-xs space-y-6" onSubmit={submit}>
            {/* Step progress bar */}
            <div className="space-y-3 border-b border-[#edf1ed] pb-5">
              <ol className="grid grid-cols-2 gap-3" aria-label="Quote request progress">
                <li
                  aria-current={step === 1 ? 'step' : undefined}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                    step === 1
                      ? 'bg-[#eef6f3] text-[#0b4941] border border-[#c5ddd4]'
                      : 'bg-emerald-50/60 text-[#0b4941]'
                  }`}
                >
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#0b4941] text-white text-xs font-bold">
                    {step > 1 ? <Icon name="check" size={13} /> : '1'}
                  </span>
                  <span>Trip details</span>
                </li>
                <li
                  aria-current={step === 2 ? 'step' : undefined}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                    step === 2
                      ? 'bg-[#eef6f3] text-[#0b4941] border border-[#c5ddd4]'
                      : 'bg-[#f6f8f7] text-[#5c706a]'
                  }`}
                >
                  <span
                    className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
                      step === 2 ? 'bg-[#0b4941] text-white' : 'bg-[#dce4df] text-[#455b55]'
                    }`}
                  >
                    2
                  </span>
                  <span>Contact &amp; review</span>
                </li>
              </ol>
            </div>

            {step === 1 ? (
              <div className="space-y-6">
                <h2 ref={stepHeading} tabIndex={-1} className="font-serif text-2xl text-[#072f2b]">
                  Plan your departure
                </h2>

                {/* Travel Season Selection */}
                {hasTieredPricing && (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="block text-sm font-semibold text-[#173631]">
                        Select Travel Season
                      </span>
                      <span className="text-[11px] font-medium text-[#5c706a]">
                        Peak &amp; standard Off-Season calendars carry separate seasonal tariffs
                      </span>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSeason('offSeason')
                          setError('')
                        }}
                        aria-pressed={selectedSeason === 'offSeason'}
                        className={`rounded-2xl border p-3.5 text-left transition-all ${
                          selectedSeason === 'offSeason'
                            ? 'border-[#072f2b] bg-[#eef6f3] ring-2 ring-[#072f2b]/15'
                            : 'border-[#dfe5df] bg-white hover:border-[#b9c8c0]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#072f2b]">Off-Season</span>
                          <span className="text-sm font-bold text-[#0b4941]">
                            {formatPrice(offSeasonSubtotal, currency)}
                          </span>
                        </div>
                        <span className="mt-1 block text-[11px] text-[#52635d]">
                          {linkedPackage?.pricingTiers?.offSeasonDates || DEFAULT_OFF_SEASON_DATES}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSeason('season')
                          setError('')
                        }}
                        aria-pressed={selectedSeason === 'season'}
                        className={`rounded-2xl border p-3.5 text-left transition-all ${
                          selectedSeason === 'season'
                            ? 'border-[#072f2b] bg-[#eef6f3] ring-2 ring-[#072f2b]/15'
                            : 'border-[#dfe5df] bg-white hover:border-[#b9c8c0]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#072f2b]">Peak Season</span>
                          <span className="text-sm font-bold text-[#ef4934]">
                            {formatPrice(peakSeasonSubtotal, currency)}
                          </span>
                        </div>
                        <span className="mt-1 block text-[11px] text-[#52635d]">
                          {linkedPackage?.pricingTiers?.seasonDates || DEFAULT_PEAK_SEASON_DATES}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-sm">
                    <span className="font-semibold text-[#173631]">
                      Preferred departure <small className="font-normal text-[#5c706a]">Optional</small>
                    </span>
                    <input
                      type="date"
                      min={today()}
                      value={travelDate}
                      onChange={(event) => {
                        setTravelDate(event.target.value)
                        setError('')
                      }}
                      className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#173631] outline-none focus:ring-2 ${
                        seasonValidation.blocked
                          ? 'border-amber-400 focus:border-amber-500 focus:ring-amber-500/15'
                          : 'border-[#cfd8d2] focus:border-[#0b4941] focus:ring-[#0b4941]/15'
                      }`}
                    />
                  </label>
                  <div className="rounded-xl border border-blue-100 bg-blue-50/55 px-4 py-3 flex items-center gap-3">
                    <Icon name="compass" size={18} className="shrink-0 text-blue-600" />
                    <p className="text-xs leading-relaxed text-[#354c46]">
                      {hasTieredPricing
                        ? `Your ${tripDays}-day trip follows the ${activeSeasonLabel} calendar. Dates outside ${activeSeasonLabel} are unavailable under this rate.`
                        : 'Not sure about exact dates? Leave departure blank and we’ll suggest the best weather window.'}
                    </p>
                  </div>
                </div>

                {/* Friendly Seasonal Date Guidance Banner */}
                {seasonValidation.blocked && seasonValidation.message && (
                  <div
                    role="alert"
                    className="rounded-2xl border border-amber-200 bg-amber-50/85 p-4 space-y-3 text-xs text-slate-800"
                  >
                    <div className="flex items-start gap-2.5">
                      <Icon name="calendar" size={16} className="shrink-0 text-amber-700 mt-0.5" />
                      <div className="space-y-1">
                        <p className="font-bold text-slate-900">
                          {seasonValidation.kind === 'split-season'
                            ? 'Selected dates cross between Off-Season & Peak Season'
                            : seasonValidation.analysis?.classification === 'pure-peak'
                              ? 'Selected date falls in Peak Season'
                              : 'Selected date falls in Off-Season'}
                        </p>
                        <p className="leading-relaxed text-slate-700">{seasonValidation.message}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {seasonValidation.kind === 'opposite-season' && seasonValidation.analysis && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSeason(
                              seasonValidation.analysis!.classification === 'pure-peak' ? 'season' : 'offSeason',
                            )
                            setError('')
                          }}
                          className="rounded-full bg-[#0b4941] px-4 py-2 text-xs font-bold text-white hover:bg-[#072f2b]"
                        >
                          Switch to{' '}
                          {seasonValidation.analysis.classification === 'pure-peak'
                            ? `Peak Season (${formatPrice(peakSeasonSubtotal, currency)})`
                            : `Off-Season (${formatPrice(offSeasonSubtotal, currency)})`}
                        </button>
                      )}

                      {seasonValidation.kind === 'split-season' && seasonValidation.analysis && (
                        <>
                          {seasonValidation.analysis.suggestedPureOffStart && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSeason('offSeason')
                                setTravelDate(seasonValidation.analysis!.suggestedPureOffStart!)
                                setError('')
                              }}
                              className="rounded-full bg-[#0b4941] px-4 py-2 text-xs font-bold text-white hover:bg-[#072f2b]"
                            >
                              Choose Off-Season ({dateLabel(seasonValidation.analysis.suggestedPureOffStart)})
                            </button>
                          )}
                          {seasonValidation.analysis.suggestedPurePeakStart && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSeason('season')
                                setTravelDate(seasonValidation.analysis!.suggestedPurePeakStart!)
                                setError('')
                              }}
                              className="rounded-full bg-[#ef4934] px-4 py-2 text-xs font-bold text-white hover:bg-[#d83e2a]"
                            >
                              Choose Peak Season ({dateLabel(seasonValidation.analysis.suggestedPurePeakStart)})
                            </button>
                          )}
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setTravelDate('')
                          setError('')
                        }}
                        className="rounded-full border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Clear date
                      </button>
                    </div>
                  </div>
                )}

                {travelDate && !seasonValidation.blocked && seasonValidation.analysis && hasTieredPricing && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-2.5 text-xs font-medium text-emerald-900 flex items-center gap-2">
                    <Icon name="check" size={14} className="text-emerald-700 shrink-0" />
                    <span>
                      Confirmed <strong>{activeSeasonLabel}</strong> dates:{' '}
                      {dateLabel(seasonValidation.analysis.startIso)} – {dateLabel(seasonValidation.analysis.endIso)}
                    </span>
                  </div>
                )}

                <div className="space-y-2">
                  <span className="block text-sm font-semibold text-[#173631]">Travellers</span>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <GuestCount label="Adults" value={adults} minimum={1} onChange={setAdults} />
                    <GuestCount label="Children" value={children} minimum={0} onChange={setChildren} />
                  </div>
                </div>

                {/* Tier Selection: Actual Package Pricing Tiers if present, else generic accommodation */}
                {hasTieredPricing ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="block text-sm font-semibold text-[#173631]">
                        Stay &amp; Comfort Tier ({activeSeasonLabel})
                      </span>
                      <span className="text-[11px] font-semibold text-[#5c706a]">
                        Updates quote live
                      </span>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      {tiers.map((tier) => {
                        const unitPrice = getTierUnitPrice(tier, selectedSeason, activeUnitRate)
                        const active = activeTier?.name === tier.name
                        const meta = tierMetaSummary(tier.name)
                        return (
                          <button
                            key={tier.name}
                            type="button"
                            onClick={() => handleSelectTier(tier.name)}
                            aria-pressed={active}
                            className={`rounded-2xl border p-3.5 text-left transition-all ${
                              active
                                ? 'border-[#0b4941] bg-[#eef6f3] ring-2 ring-[#0b4941]/15'
                                : 'border-[#dfe5df] bg-white hover:border-[#b9c8c0]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-sm font-bold text-[#072f2b]">{tier.name}</span>
                              {active && <Icon name="check" size={15} className="text-[#0b4941] shrink-0" />}
                            </div>
                            {meta.badge && (
                              <span className="mt-1 inline-block rounded-full bg-[#ef4934] px-2 py-0.5 text-[10px] font-bold text-white">
                                {meta.badge}
                              </span>
                            )}
                            <span className="mt-1.5 block text-base font-extrabold text-[#0b4941]">
                              {formatPrice(unitPrice, currency)}
                            </span>
                            <span className="block text-[10px] text-[#52635d]">{priceUnit || 'Per Couple'}</span>
                            <span className="mt-1 block text-[11px] text-[#52635d]">{meta.shortLabel}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="block text-sm font-semibold text-[#173631]">Accommodation preference</span>
                      <span className="text-[11px] font-medium text-[#5c706a]">
                        Standalone stays coming soon · shared during specialist review
                      </span>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {accommodationOptions.map((option) => {
                        const active = hotelType === option.value
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => setHotelType(option.value)}
                            aria-pressed={active}
                            className={`rounded-2xl border p-3.5 text-left transition-all ${
                              active
                                ? 'border-[#0b4941] bg-[#eef6f3] ring-2 ring-[#0b4941]/15'
                                : 'border-[#dfe5df] bg-white hover:border-[#b9c8c0]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-[#072f2b]">{option.label}</span>
                              {active && <Icon name="check" size={15} className="text-[#0b4941]" />}
                            </div>
                            <span className="mt-1 block text-xs text-[#52635d]">{option.hint}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-5">
                <h2 ref={stepHeading} tabIndex={-1} className="font-serif text-2xl text-[#072f2b]">
                  How should we reach you?
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-sm">
                    <span className="font-semibold text-[#173631]">Full name</span>
                    <input
                      autoComplete="name"
                      required
                      maxLength={160}
                      placeholder="e.g. Karthik Reddy"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      className="w-full rounded-xl border border-[#cfd8d2] bg-white px-3.5 py-2.5 text-sm text-[#173631] outline-none focus:border-[#0b4941] focus:bg-white focus:ring-2 focus:ring-[#0b4941]/15"
                    />
                  </label>
                  <label className="grid gap-1.5 text-sm">
                    <span className="font-semibold text-[#173631]">Phone or WhatsApp</span>
                    <input
                      type="tel"
                      autoComplete="tel"
                      required
                      maxLength={45}
                      placeholder="e.g. +91 98765 43210"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      className="w-full rounded-xl border border-[#cfd8d2] bg-white px-3.5 py-2.5 text-sm text-[#173631] outline-none focus:border-[#0b4941] focus:bg-white focus:ring-2 focus:ring-[#0b4941]/15"
                    />
                  </label>
                  <label className="grid gap-1.5 text-sm">
                    <span className="font-semibold text-[#173631]">
                      Email <small className="font-normal text-[#5c706a]">Optional</small>
                    </span>
                    <input
                      type="email"
                      autoComplete="email"
                      maxLength={200}
                      placeholder="you@example.com"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="w-full rounded-xl border border-[#cfd8d2] bg-white px-3.5 py-2.5 text-sm text-[#173631] outline-none focus:border-[#0b4941] focus:bg-white focus:ring-2 focus:ring-[#0b4941]/15"
                    />
                  </label>
                  <div className="grid gap-1.5 text-sm">
                    <span className="font-semibold text-[#173631]">
                      Offer / Promo code <small className="font-normal text-[#5c706a]">Optional</small>
                    </span>
                    <div className="flex gap-2">
                      <input
                        maxLength={40}
                        placeholder="e.g. FAMILYFUN"
                        value={promoDraft}
                        onChange={(event) => {
                          const val = event.target.value.toUpperCase()
                          setPromoDraft(val)
                          setAppliedPromoCode(val)
                        }}
                        className="min-w-0 flex-1 rounded-xl border border-[#cfd8d2] bg-white px-3.5 py-2.5 text-sm font-mono font-semibold text-[#173631] outline-none focus:border-[#0b4941] focus:ring-2 focus:ring-[#0b4941]/15"
                      />
                      {appliedPromoCode && (
                        <button
                          type="button"
                          onClick={handleClearPromo}
                          className="rounded-xl border border-[#cfd8d2] px-3 text-xs font-semibold text-[#52635d] hover:bg-[#f4f7f5]"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {couponResult.status !== 'none' && couponResult.message && (
                  <p
                    className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                      couponResult.status === 'applied'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : 'border-amber-200 bg-amber-50 text-amber-900'
                    }`}
                  >
                    {couponResult.message}
                  </p>
                )}

                <div className="space-y-2">
                  <label className="grid gap-1.5 text-sm">
                    <span className="font-semibold text-[#173631]">
                      Anything we should know? <small className="font-normal text-[#5c706a]">Optional</small>
                    </span>
                    <textarea
                      rows={3}
                      maxLength={1200}
                      placeholder="Room preferences, dietary needs, or a special occasion"
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      className="w-full rounded-xl border border-[#cfd8d2] bg-white px-3.5 py-2.5 text-sm text-[#173631] outline-none focus:border-[#0b4941] focus:bg-white focus:ring-2 focus:ring-[#0b4941]/15 resize-y"
                    />
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-medium text-[#5c706a] mr-1">Quick add:</span>
                    {quickPreferenceNotes.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => addQuickNote(chip)}
                        className="rounded-full border border-[#d6e0da] bg-[#f7faf8] px-2.5 py-1 text-[11px] font-medium text-[#173631] hover:border-[#0b4941] hover:bg-[#eef6f3]"
                      >
                        + {chip}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {error && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700" role="alert">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#edf1ed]">
              {step === 2 ? (
                <button
                  className="inline-flex items-center gap-2 rounded-full border border-[#cfd8d2] bg-white px-5 py-3 text-sm font-semibold text-[#173631] hover:bg-[#f4f7f5] disabled:opacity-50"
                  type="button"
                  onClick={() => goToStep(1)}
                  disabled={busy}
                >
                  Edit trip details
                </button>
              ) : (
                <span className="text-xs text-[#5c706a]">Step 1 of 2 · Takes under 30 seconds</span>
              )}
              <button
                className="inline-flex items-center gap-2 rounded-full bg-[#bd3b2b] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#a33123] transition-colors disabled:opacity-50"
                type="submit"
                disabled={busy || seasonValidation.blocked}
              >
                {busy
                  ? 'Sending request…'
                  : seasonValidation.blocked
                    ? 'Choose matching seasonal dates'
                    : step === 1
                      ? 'Continue to contact details'
                      : 'Send quote request'}
                <Icon name="arrow" size={16} />
              </button>
            </div>
          </form>

          <aside className="rounded-[26px] border border-[#dce5de] bg-white overflow-hidden shadow-xs lg:sticky lg:top-24" aria-label="Trip summary">
            {request.image && (
              <div className="relative h-48 w-full overflow-hidden bg-[#072f2b]">
                <CatalogPhoto src={request.image} alt="" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                  {activeTierSummary && (
                    <span className="inline-block rounded-full bg-white/20 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-semibold">
                      {activeTierSummary}
                    </span>
                  )}
                  <h2 className="mt-1.5 font-serif text-2xl font-normal leading-tight">{request.title}</h2>
                </div>
              </div>
            )}

            <div className="p-5 sm:p-6 space-y-5">
              {!request.image && (
                <div>
                  {activeTierSummary && (
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#5c706a]">{activeTierSummary}</p>
                  )}
                  <h2 className="mt-1 font-serif text-2xl text-[#072f2b]">{request.title}</h2>
                </div>
              )}

              <dl className="divide-y divide-[#edf1ed] text-sm">
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-[#52635d]">Departure</dt>
                  <dd className="font-semibold text-[#173631]">{travelDate ? dateLabel(travelDate) : 'Flexible'}</dd>
                </div>
                {hasTieredPricing && (
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-[#52635d]">Season Rate</dt>
                    <dd className={`font-semibold ${selectedSeason === 'season' ? 'text-[#ef4934]' : 'text-[#0b4941]'}`}>
                      {activeSeasonLabel}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-[#52635d]">Travellers</dt>
                  <dd className="font-semibold text-[#173631]">{guests}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-[#52635d]">Stay tier</dt>
                  <dd className="font-semibold text-[#173631]">
                    {hasTieredPricing ? (activeTier?.name || selectedTierName) : selectedAccommodation?.label}
                  </dd>
                </div>
              </dl>

              {/* Interactive Coupon Apply Box in Summary */}
              {hasRate && (
                <div className="rounded-2xl border border-[#e3eae4] bg-[#f8fbf9] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#173631]">Have a promo code?</span>
                    {appliedPromoCode && (
                      <button
                        type="button"
                        onClick={handleClearPromo}
                        className="text-[11px] font-semibold text-[#ef4934] hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={40}
                      placeholder="Enter promo code (e.g. FAMILYFUN)"
                      value={promoDraft}
                      onChange={(e) => setPromoDraft(e.target.value.toUpperCase())}
                      className="min-w-0 flex-1 rounded-xl border border-[#cfd8d2] bg-white px-3 py-2 text-xs font-mono font-bold text-[#072f2b] outline-none focus:border-[#0b4941]"
                    />
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      className="shrink-0 rounded-xl bg-[#072f2b] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0b4941]"
                    >
                      Apply
                    </button>
                  </div>
                  {couponResult.status !== 'none' && couponResult.message && (
                    <p
                      className={`text-[11px] leading-snug font-medium ${
                        couponResult.status === 'applied' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {couponResult.message}
                    </p>
                  )}
                </div>
              )}

              {hasRate && (
                <div className="quote-pricing rounded-2xl border border-blue-200/80 bg-blue-50/70 p-4 space-y-2">
                  {couponResult.status === 'applied' && couponResult.discountAmount > 0 && (
                    <>
                      <div className="flex items-center justify-between text-xs text-blue-900">
                        <span>Base {activeSeasonLabel.toLowerCase()} estimate</span>
                        <span className="font-semibold">{formatPrice(subtotalEstimate, currency)}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-emerald-700 font-semibold">
                        <span>Promo ({couponResult.code})</span>
                        <span>-{formatPrice(couponResult.discountAmount, currency)}</span>
                      </div>
                    </>
                  )}
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div>
                      <p className="text-xs font-semibold text-blue-900">
                        {finalEstimate
                          ? `Estimated quotation (${adults} ${adults === 1 ? 'adult' : 'adults'})`
                          : priceUnit
                            ? `Listed rate · ${priceUnit}`
                            : 'Listed starting rate'}
                      </p>
                      <p className="text-[11px] text-blue-700/90 mt-0.5">
                        {children > 0
                          ? `Includes ${children} child/kids · No online payment`
                          : 'No online payment · Final quote sent directly to you'}
                      </p>
                    </div>
                    <strong className="text-xl font-bold text-[#072f2b] shrink-0">
                      {formatPrice(finalEstimate || activeUnitRate, currency)}
                    </strong>
                  </div>
                </div>
              )}

              <div className="rounded-xl bg-white border border-[#e6ece7] p-3.5 text-xs text-[#52635d] space-y-1.5">
                <p className="font-semibold text-[#173631] flex items-center gap-1.5">
                  <Icon name="check" size={14} className="text-[#0b4941]" />
                  Zero advance payment at this step
                </p>
                <p>Your specialist will confirm room availability, transfers, and final pricing before any payment is requested.</p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  )
}
