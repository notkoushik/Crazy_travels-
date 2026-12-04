import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CatalogPhoto } from '../components/CatalogPhoto'
import { Icon } from '../components/Icon'
import { dateLabel, today } from '../components/TravelDatePicker'
import { formatPrice } from '../data/travelData'
import { dataStore } from '../services/dataStore'
import type { BookingSubmission, Currency, RouteName, TravelSearch } from '../types/travel'

export interface TripRequestIntent {
  entryId: string
  packageId?: string
  title: string
  price: number
  returnTo: RouteName
  priceUnit?: string
  initialHotelType?: BookingSubmission['hotelType']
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

export function TripRequestPage({ request, currency, navigate, onTrack }: {
  request: TripRequestIntent | undefined
  currency: Currency
  navigate: (route: RouteName) => void
  onTrack: (reference: string) => void
}) {
  const [step, setStep] = useState(1)
  const [travelDate, setTravelDate] = useState(request?.travelSearch?.departure ?? '')
  const [adults, setAdults] = useState(request?.travelSearch?.adults ?? 2)
  const [children, setChildren] = useState(request?.travelSearch?.children ?? 0)
  const [hotelType, setHotelType] = useState<BookingSubmission['hotelType']>(
    request?.initialHotelType ?? 'Flexible',
  )
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [notes, setNotes] = useState('')
  const [offerCode, setOfferCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reference, setReference] = useState<string | undefined>(() => window.history.state?.tripRequestReference)
  const heading = useRef<HTMLHeadingElement>(null)
  const stepHeading = useRef<HTMLHeadingElement>(null)
  const pending = useRef(false)
  const attempt = useRef<{ fingerprint: string; reference: string }>(undefined)

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [reference])

  const backRoute = request?.returnTo ?? 'packages'
  const hasRate = !!request?.price && request.price > 0
  const priceUnit = request?.priceUnit?.toLowerCase()
  const estimate = hasRate && request
    ? priceUnit === 'per couple'
      ? Math.round(request.price * Math.max(1, Math.ceil(adults / 2)))
      : Math.round(request.price * adults)
    : 0
  const guests = `${adults} ${adults === 1 ? 'adult' : 'adults'}${children ? ` · ${children} ${children === 1 ? 'child' : 'children'}` : ''}`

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
    if (step === 1) {
      goToStep(2)
      return
    }
    const digits = phone.replace(/\D/g, '').replace(/^00/, '')
    if (!name.trim() || digits.length < 8 || digits.length > 15) {
      setError('Enter your name and a phone number where we can reach you.')
      return
    }
    const fullTitle = request.title.trim()
    const safePackageName =
      fullTitle.length > 255 ? `${fullTitle.slice(0, 252).trimEnd()}...` : fullTitle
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
        fullTitle.length > 255 ? `Selected Customized Package: ${fullTitle}` : '',
        request.detail && request.detail !== fullTitle ? `Route / Tier: ${request.detail}` : '',
        children > 0 ? `Children included: ${children} (child pricing to be added on final quotation)` : '',
        notes.trim(),
        offerCode.trim() && `Offer code for review: ${offerCode.trim()}`,
      ]
        .filter(Boolean)
        .join('\n')
        .slice(0, 1500),
      totalPrice: Math.round(estimate),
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
      setReference(savedReference)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'We could not send your request. Please try again.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  if (reference) {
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
                  <dd className="mt-0.5 text-sm font-semibold text-[#173631]">{request.title}</dd>
                </div>
              )}
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#5c706a]">Quotation estimate</dt>
                <dd className="mt-0.5 text-sm font-bold text-[#072f2b]">
                  {estimate > 0 ? formatPrice(estimate, currency) : 'Custom quote requested'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#5c706a]">Status &amp; Payment</dt>
                <dd className="mt-0.5 text-sm font-semibold text-blue-700">Pending Review · No payment taken</dd>
              </div>
            </dl>
            <p className="text-xs text-[#52635d]">
              Keep your reference. You can check the status using this reference and the phone number you submitted.
            </p>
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
            Tell us how you’d like to travel. A dedicated specialist will review availability and send a tailored quote for your group.
          </p>
        </header>

        <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.9fr)]">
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

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-sm">
                    <span className="font-semibold text-[#173631]">
                      Preferred departure <small className="font-normal text-[#5c706a]">Optional</small>
                    </span>
                    <input
                      type="date"
                      min={today()}
                      value={travelDate}
                      onChange={(event) => setTravelDate(event.target.value)}
                      className="w-full rounded-xl border border-[#cfd8d2] bg-white px-3.5 py-2.5 text-sm text-[#173631] outline-none focus:border-[#0b4941] focus:bg-white focus:ring-2 focus:ring-[#0b4941]/15"
                    />
                  </label>
                  <div className="rounded-xl border border-blue-100 bg-blue-50/55 px-4 py-3 flex items-center gap-3">
                    <Icon name="compass" size={18} className="shrink-0 text-blue-600" />
                    <p className="text-xs leading-relaxed text-[#354c46]">
                      Not sure about exact dates? Leave departure blank and we’ll suggest the best weather window.
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="block text-sm font-semibold text-[#173631]">Travellers</span>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <GuestCount label="Adults" value={adults} minimum={1} onChange={setAdults} />
                    <GuestCount label="Children" value={children} minimum={0} onChange={setChildren} />
                  </div>
                </div>

                <div className="space-y-2.5">
                  <span className="block text-sm font-semibold text-[#173631]">Accommodation preference</span>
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
                  <label className="grid gap-1.5 text-sm">
                    <span className="font-semibold text-[#173631]">
                      Offer code <small className="font-normal text-[#5c706a]">Optional</small>
                    </span>
                    <input
                      maxLength={40}
                      placeholder="e.g. WINTER10"
                      value={offerCode}
                      onChange={(event) => setOfferCode(event.target.value)}
                      className="w-full rounded-xl border border-[#cfd8d2] bg-white px-3.5 py-2.5 text-sm text-[#173631] outline-none focus:border-[#0b4941] focus:bg-white focus:ring-2 focus:ring-[#0b4941]/15"
                    />
                  </label>
                </div>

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
                className="inline-flex items-center gap-2 rounded-full bg-[#bd3b2b] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#a33123] transition-colors disabled:opacity-60"
                type="submit"
                disabled={busy}
              >
                {busy ? 'Sending request…' : step === 1 ? 'Continue to contact details' : 'Send quote request'}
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
                  {request.detail && (
                    <span className="inline-block rounded-full bg-white/20 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-semibold">
                      {request.detail}
                    </span>
                  )}
                  <h2 className="mt-1.5 font-serif text-2xl font-normal leading-tight">{request.title}</h2>
                </div>
              </div>
            )}

            <div className="p-5 sm:p-6 space-y-5">
              {!request.image && (
                <div>
                  {request.detail && <p className="text-xs font-semibold uppercase tracking-wider text-[#5c706a]">{request.detail}</p>}
                  <h2 className="mt-1 font-serif text-2xl text-[#072f2b]">{request.title}</h2>
                </div>
              )}

              <dl className="divide-y divide-[#edf1ed] text-sm">
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-[#52635d]">Departure</dt>
                  <dd className="font-semibold text-[#173631]">{travelDate ? dateLabel(travelDate) : 'Flexible'}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-[#52635d]">Travellers</dt>
                  <dd className="font-semibold text-[#173631]">{guests}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-[#52635d]">Stay preference</dt>
                  <dd className="font-semibold text-[#173631]">{selectedAccommodation?.label}</dd>
                </div>
                {offerCode.trim() && (
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-[#52635d]">Offer code</dt>
                    <dd className="font-mono font-bold text-blue-700">{offerCode.trim().toUpperCase()}</dd>
                  </div>
                )}
              </dl>

              {hasRate && (
                <div className="quote-pricing rounded-2xl border border-blue-200/80 bg-blue-50/70 p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-blue-900">
                      {estimate
                        ? `Estimated quotation (${adults} ${adults === 1 ? 'adult' : 'adults'})`
                        : request.priceUnit
                          ? `Listed rate · ${request.priceUnit}`
                          : 'Listed starting rate'}
                    </p>
                    <p className="text-[11px] text-blue-700/90 mt-0.5">
                      {children > 0
                        ? `Includes ${children} child/kids to be finalized on call · No online payment`
                        : 'No online payment · Final quote sent directly to you'}
                    </p>
                  </div>
                  <strong className="text-xl font-bold text-[#072f2b] shrink-0">
                    {formatPrice(estimate || request.price, currency)}
                  </strong>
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
