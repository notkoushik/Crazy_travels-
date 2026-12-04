import React, { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { CatalogPhoto } from '../CatalogPhoto'
import { Icon } from '../Icon'
import {
  doesPackageMatchDestination,
  getPackageCategory,
  getPackageDurationChip,
} from '../PackageCategoryCards'
import { formatPrice } from '../../data/travelData'
import { dataStore } from '../../services/dataStore'
import type { Currency, DestinationItem, PackageItem, RouteName } from '../../types/travel'

interface DestinationCallbackModalProps {
  isOpen: boolean
  onClose: () => void
  destination?: DestinationItem
  packageItem?: PackageItem
  destinations: DestinationItem[]
  currency: Currency
  navigate: (route: RouteName) => void
  onToast?: (msg: string) => void
}

const COUNTRY_CODES = [
  { code: '+91', label: '+91' },
  { code: '+1', label: '+1' },
  { code: '+44', label: '+44' },
  { code: '+971', label: '+971' },
  { code: '+65', label: '+65' },
  { code: '+61', label: '+61' },
] as const

export function DestinationCallbackModal({
  isOpen,
  onClose,
  destination,
  packageItem,
  destinations,
  currency,
  navigate,
  onToast,
}: DestinationCallbackModalProps) {
  const [name, setName] = useState('')
  const [countryCode, setCountryCode] = useState('+91')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [acceptedPolicy, setAcceptedPolicy] = useState(true)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const pendingRef = useRef(false)
  const nameInputRef = useRef<HTMLInputElement>(null)

  const resolvedDestination = useMemo(() => {
    if (destination) return destination
    if (!packageItem) return undefined
    return destinations.find((item) => doesPackageMatchDestination(packageItem, item))
  }, [destination, packageItem, destinations])

  const contextKey = packageItem
    ? `package:${packageItem.id}`
    : destination
      ? `destination:${destination.slug}`
      : ''

  // Reset transient form feedback whenever the opened destination/package changes
  useEffect(() => {
    setSent(false)
    setError('')
    setBusy(false)
    pendingRef.current = false
  }, [contextKey])

  // Close on Escape and focus the first input on open
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    const focusTimer = window.setTimeout(() => {
      nameInputRef.current?.focus({ preventScroll: true })
    }, 80)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.clearTimeout(focusTimer)
    }
  }, [isOpen, onClose, contextKey])

  if (!isOpen || (!destination && !packageItem)) return null

  const destinationName =
    resolvedDestination?.city || packageItem?.place || packageItem?.state || 'Your Trip'
  const regionLabel =
    resolvedDestination?.state || resolvedDestination?.country || packageItem?.state || ''

  // Prioritize the particular destination's photo, falling back to package artwork only if needed
  const heroPhoto =
    resolvedDestination?.image ||
    resolvedDestination?.posterUrl ||
    resolvedDestination?.gallery?.[0] ||
    packageItem?.image ||
    packageItem?.gallery?.[0] ||
    ''

  const isPackage = Boolean(packageItem)
  const packageCategory = packageItem ? getPackageCategory(packageItem) : undefined
  const packageDuration = packageItem ? getPackageDurationChip(packageItem) : undefined

  const heading = isPackage
    ? 'Have Questions About This Package?'
    : `Planning a Trip to ${destinationName}?`

  const subheading = isPackage
    ? `Get answers about ${destinationName} package inclusions, pricing, offers & customization options from our travel experts.`
    : `Get answers about ${destinationName} packages, stays, pricing & customization options from our travel experts.`

  const subjectTitle = packageItem
    ? packageItem.title
    : resolvedDestination?.tagline
      ? `${destinationName} — ${resolvedDestination.tagline}`
      : destinationName

  const pills: string[] = packageItem
    ? [
        packageDuration || '',
        packageCategory ? `${packageCategory} Tour` : '',
        resolvedDestination?.city || packageItem.place || '',
      ].filter(Boolean)
    : [
        resolvedDestination?.duration || resolvedDestination?.recommendedStayDays || 'Custom Trip',
        resolvedDestination?.priceNum ? `From ${formatPrice(resolvedDestination.priceNum, currency)}` : '',
        resolvedDestination?.idealFor?.split(',')[0]?.trim() || regionLabel,
      ].filter(Boolean)

  const trimmedPhone = phone.trim()
  const digitsOnly = trimmedPhone.replace(/\D/g, '')
  const isInternational = /^(?:\+|00)/.test(trimmedPhone)
  const internationalDigits = isInternational
    ? digitsOnly.replace(/^00/, '')
    : countryCode.slice(1) + digitsOnly
  const formattedPhone = isInternational ? `+${internationalDigits}` : `${countryCode} ${trimmedPhone}`

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pendingRef.current) return
    setError('')

    const trimmedName = name.trim()
    const trimmedEmail = email.trim()

    if (!trimmedName) {
      setError('Please enter your name.')
      return
    }
    if ((!isInternational && digitsOnly.length < 7) || !/^[1-9]\d{7,14}$/.test(internationalDigits)) {
      setError('Please enter a valid mobile number.')
      return
    }
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.')
      return
    }
    if (!acceptedPolicy) {
      setError('Please accept the Privacy Policy so our experts can contact you.')
      return
    }

    pendingRef.current = true
    setBusy(true)

    try {
      await dataStore.addInquiry({
        id: `INQ-${crypto.randomUUID()}`,
        fullName: trimmedName,
        email: trimmedEmail,
        phone: formattedPhone,
        preferredDestination: destinationName,
        travelMonth:
          resolvedDestination?.season ||
          packageItem?.pricingTiers?.offSeasonDates ||
          'Flexible',
        sourcePage: packageItem
          ? `package/${packageItem.id}`
          : `destination/${resolvedDestination?.slug}`,
        sourceTitle: packageItem ? packageItem.title : destinationName,
        travelersCount: packageItem
          ? packageItem.travellerGroup || packageCategory || 'Flexible'
          : resolvedDestination?.idealFor || 'Flexible',
        budgetPerPerson: packageItem
          ? formatPrice(packageItem.priceNum, currency)
          : resolvedDestination?.priceNum
            ? formatPrice(resolvedDestination.priceNum, currency)
            : '',
        tripType: packageItem
          ? `${packageCategory || 'Package'} · Callback Popup`
          : `${destinationName} · Destination Callback Popup`,
        notes: packageItem
          ? `Popup Callback | Package: ${packageItem.title} (${packageDuration}) | Destination: ${destinationName}`
          : `Popup Callback | Destination: ${destinationName}${regionLabel ? ` (${regionLabel})` : ''}`,
        status: 'New',
        createdAt: new Date().toISOString(),
      })
      setSent(true)
      onToast?.(`Callback requested for ${destinationName}! Our travel experts will reach out shortly.`)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not submit callback request. Please try again.',
      )
    } finally {
      pendingRef.current = false
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-5 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dest-callback-heading"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="relative grid w-full max-w-[880px] max-h-[92vh] overflow-y-auto md:overflow-hidden rounded-3xl bg-white shadow-2xl border border-slate-200/80 grid-cols-1 md:grid-cols-12">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close popup"
          className="absolute right-3.5 top-3.5 z-20 grid size-9 place-items-center rounded-full bg-white/90 md:bg-slate-100/80 text-slate-600 hover:bg-slate-200 hover:text-slate-900 shadow-sm md:shadow-none transition-colors"
        >
          <Icon name="x" size={18} />
        </button>

        {/* Left Column: Destination-specific Photo with soft white fade */}
        <div className="relative h-52 sm:h-60 md:col-span-6 md:h-auto md:min-h-[470px] overflow-hidden bg-slate-900">
          <CatalogPhoto
            key={heroPhoto}
            src={heroPhoto}
            alt={`${destinationName} scenic view`}
            className="h-full w-full object-cover"
          />

          {/* Soft gradient feather blending photo into the white right panel (desktop) & bottom (mobile) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 hidden w-28 bg-gradient-to-l from-white via-white/75 to-transparent md:block"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white via-white/75 to-transparent md:hidden"
          />

          {/* Subtle Destination Badge */}
          <div className="absolute bottom-3 left-3 md:bottom-5 md:left-5 z-10 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md border border-white/15 shadow-md">
            <Icon name="pin" size={13} className="text-[#ffd0c7] shrink-0" />
            <span>
              {regionLabel && regionLabel.toLowerCase() !== destinationName.toLowerCase()
                ? `${destinationName}, ${regionLabel}`
                : destinationName}
            </span>
          </div>
        </div>

        {/* Right Column: Clean Callback Form */}
        <div className="flex flex-col justify-center bg-white p-6 sm:p-8 md:col-span-6 md:pl-3 md:pr-8">
          {sent ? (
            <div className="space-y-4 py-4 text-left" role="status">
              <div className="inline-flex size-12 items-center justify-center rounded-2xl bg-emerald-50 text-[#0b4941] border border-emerald-200">
                <Icon name="check" size={22} />
              </div>
              <div className="space-y-1.5">
                <h2
                  id="dest-callback-heading"
                  className="font-jakarta text-xl font-bold text-slate-900"
                >
                  Callback Request Received!
                </h2>
                <p className="text-sm leading-relaxed text-slate-600">
                  Thank you, <span className="font-semibold text-slate-800">{name.trim()}</span>.
                  Our {destinationName} specialist will call you at{' '}
                  <span className="font-semibold text-slate-800">
                    {formattedPhone}
                  </span>{' '}
                  shortly.
                </p>
              </div>
              <div className="rounded-2xl bg-[#fbfaf7] border border-slate-200/80 p-3.5 text-xs text-slate-600 space-y-1">
                <p className="font-semibold text-[#0b4941]">{subjectTitle}</p>
                {pills.length > 0 && <p>{pills.join(' · ')}</p>}
              </div>
              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 h-11 rounded-xl bg-[#0b4941] hover:bg-[#072f2b] text-white text-sm font-semibold transition-colors"
                >
                  Continue Exploring {destinationName}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="pr-8">
                <h2
                  id="dest-callback-heading"
                  className="font-jakarta text-[20px] sm:text-[22px] font-bold leading-snug text-slate-900"
                >
                  {heading}
                </h2>
                <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">
                  {subheading}
                </p>
              </div>

              <p className="mt-3.5 text-[14px] font-semibold leading-snug text-[#0b4941]">
                {subjectTitle}
              </p>

              {pills.length > 0 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  {pills.map((pill) => (
                    <span
                      key={pill}
                      className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
                    >
                      {pill}
                    </span>
                  ))}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-4 space-y-3" noValidate>
                <input
                  ref={nameInputRef}
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter Name"
                  aria-label="Enter Name"
                  autoComplete="name"
                  maxLength={160}
                  required
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0b4941] focus:outline-none focus:ring-2 focus:ring-[#0b4941]/15"
                />

                <div className="flex h-11 w-full items-center overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-[#0b4941] focus-within:ring-2 focus-within:ring-[#0b4941]/15">
                  <select
                    aria-label="Country code"
                    value={countryCode}
                    onChange={(event) => setCountryCode(event.target.value)}
                    className="h-full border-r border-slate-200 bg-transparent pl-3 pr-2 text-sm font-medium text-slate-700 focus:outline-none cursor-pointer"
                  >
                    {COUNTRY_CODES.map((entry) => (
                      <option key={entry.code} value={entry.code}>
                        {entry.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="Mobile No."
                    aria-label="Mobile No."
                    autoComplete="tel-national"
                    maxLength={25}
                    required
                    className="h-full flex-1 bg-transparent px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>

                <div className="flex h-11 w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 focus-within:border-[#0b4941] focus-within:ring-2 focus-within:ring-[#0b4941]/15">
                  <Icon name="mail" size={16} className="shrink-0 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="Enter Mail ID"
                    aria-label="Enter Mail ID"
                    autoComplete="email"
                    maxLength={180}
                    className="h-full flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>

                <label className="flex items-start gap-2.5 pt-0.5 text-xs leading-relaxed text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={acceptedPolicy}
                    onChange={(event) => setAcceptedPolicy(event.target.checked)}
                    className="mt-0.5 size-4 shrink-0 rounded border-slate-300 accent-[#0b4941] cursor-pointer"
                  />
                  <span>
                    I accept the{' '}
                    <button
                      type="button"
                      onClick={(event) => {
                        event.preventDefault()
                        onClose()
                        navigate('privacy')
                      }}
                      className="font-semibold text-[#0b4941] underline hover:text-[#ef4934]"
                    >
                      Privacy Policy
                    </button>{' '}
                    and authorize Crazy Tours &amp; Travels to contact me with details.
                  </span>
                </label>

                {error && (
                  <p role="alert" className="text-xs font-semibold text-[#c83c2c]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0b4941] hover:bg-[#072f2b] px-4 text-sm font-semibold text-white shadow-sm transition-colors disabled:opacity-65"
                >
                  <span>{busy ? 'Sending Request…' : 'Request a Callback'}</span>
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M7 17 17 7" />
                    <path d="M7 7h10v10" />
                  </svg>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
