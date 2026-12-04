import { useEffect, useState, type FormEvent } from 'react'
import type { BookingStatus, InquiryStatus, RouteName } from '../types/travel'
import { Icon } from '../components/Icon'
import { dataStore } from '../services/dataStore'
import { buildTelUrl, buildWhatsAppUrl, formatDisplayPhone, PRIMARY_WHATSAPP_DIGITS } from '../utils/contactPhone'

interface LookupRecord {
  recordType?: 'booking' | 'inquiry'
  bookingId: string
  packageId?: string
  packageName: string
  travelDate: string
  adults: number
  children: number
  travelersCount?: string
  hotelType: string
  totalPrice?: number
  status?: BookingStatus | InquiryStatus | string
  callStatus?: string
  adminNotes?: string
  paymentStatus?: string
  submittedAt?: string
  statusUpdatedAt?: string
}

const TIMELINE_STEPS = [
  { key: 'received', label: 'Request Received', desc: 'Your trip details & quotation request are saved' },
  { key: 'acknowledged', label: 'Acknowledged', desc: 'Our team reviewed it and will contact you shortly' },
  { key: 'contacted', label: 'Team Contacted', desc: 'Call completed / finalizing itinerary & quote' },
  { key: 'confirmed', label: 'Confirmed', desc: 'Itinerary finalized & ready for departure' },
] as const

function getProgressStepIndex(status?: string): number {
  switch (status) {
    case 'Acknowledged':
    case 'Will Contact Soon':
      return 1
    case 'Contacted':
    case 'Need Confirmation':
    case 'Quoted':
      return 2
    case 'Confirmed':
    case 'Voucher Issued':
    case 'Completed':
    case 'Converted':
      return 3
    case 'Cancelled':
    case 'Closed':
      return -1
    default:
      return 0
  }
}

function getCustomerStatusDescription(status?: string, callStatus?: string): string {
  switch (status) {
    case 'Acknowledged':
      return 'We have acknowledged your request and assigned a travel specialist to review your dates.'
    case 'Will Contact Soon':
      return 'Your request is confirmed in our callback queue — a travel expert will call you shortly.'
    case 'Contacted':
      return 'Our travel specialist has contacted you to review your package options and pricing.'
    case 'Need Confirmation':
      return 'We spoke with you and are awaiting your final confirmation on hotels and travel dates.'
    case 'Quoted':
      return 'Your customized itinerary quotation is ready and shared with you.'
    case 'Confirmed':
      return 'Your trip itinerary is confirmed! Our team is coordinating all stays and transfers.'
    case 'Voucher Issued':
      return 'Trip confirmed and travel vouchers have been issued.'
    case 'Completed':
      return 'Completed journey — thank you for traveling with Crazy Tours Travels!'
    case 'Converted':
      return 'Custom trip lead converted into a confirmed itinerary.'
    case 'Cancelled':
    case 'Closed':
      return 'This request has been closed or cancelled. Contact us if you would like to reopen it.'
    default:
      return callStatus && callStatus !== 'Not Called'
        ? `Status update: ${callStatus}. Our team is reviewing your request.`
        : 'Request received — awaiting specialist acknowledgment. No advance payment has been taken.'
  }
}

export function ManageBookingPage({
  navigate,
  initialReference,
}: {
  navigate: (route: RouteName) => void
  initialReference?: string
}) {
  const [bookingId, setBookingId] = useState(initialReference ?? '')
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [record, setRecord] = useState<LookupRecord>()

  useEffect(() => {
    if (initialReference) {
      setBookingId(initialReference)
    }
  }, [initialReference])

  const lookup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    setError('')
    setRecord(undefined)
    setBusy(true)
    try {
      const result = await dataStore.lookupBooking(bookingId.trim(), phone.trim())
      setRecord(result as LookupRecord)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'We could not find that request.')
    } finally {
      setBusy(false)
    }
  }

  const displayStatus = !record?.status || record.status === 'Pending' || record.status === 'New'
    ? 'Awaiting Acknowledgment'
    : record.status
  const activeStepIdx = getProgressStepIndex(record?.status)
  const isClosed = activeStepIdx === -1

  return (
    <main className="min-h-[82vh] bg-white py-10 sm:py-14">
      <div className="shell max-w-3xl space-y-6">
        <header className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0b4941]/15 bg-[#f7faf8] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0b4941]">
            <Icon name="shield" size={13} className="text-[#ef4934]" /> Live Request Tracker
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-[#072f2b]">
            Track your booking or custom lead
          </h1>
          <p className="text-sm text-[#52635d] leading-relaxed">
            Enter your Booking (<span className="font-mono font-semibold text-[#072f2b]">CT-...</span>) or Custom Lead (<span className="font-mono font-semibold text-[#072f2b]">INQ-...</span>) reference along with the registered phone number to view live status and quotation updates.
          </p>
        </header>

        <form className="rounded-[24px] border border-[#dce5de] bg-white p-5 sm:p-7 shadow-xs space-y-4" onSubmit={lookup}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm">
              <span className="font-semibold text-[#173631]">Reference ID</span>
              <input
                autoCapitalize="characters"
                required
                placeholder="e.g. CT-0FA3A155A265 or INQ-..."
                value={bookingId}
                maxLength={60}
                onChange={(event) => setBookingId(event.target.value)}
                className="w-full rounded-xl border border-[#cfd8d2] bg-white px-3.5 py-2.5 font-mono text-sm text-[#173631] outline-none focus:border-[#0b4941] focus:ring-2 focus:ring-[#0b4941]/15"
              />
            </label>
            <label className="grid gap-1.5 text-sm">
              <span className="font-semibold text-[#173631]">Phone or WhatsApp</span>
              <input
                type="tel"
                autoComplete="tel"
                required
                placeholder="e.g. 98765 43210"
                value={phone}
                maxLength={60}
                onChange={(event) => setPhone(event.target.value)}
                className="w-full rounded-xl border border-[#cfd8d2] bg-white px-3.5 py-2.5 text-sm text-[#173631] outline-none focus:border-[#0b4941] focus:ring-2 focus:ring-[#0b4941]/15"
              />
            </label>
          </div>
          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700" role="alert">
              {error}
            </p>
          )}
          <button
            className="inline-flex items-center gap-2 rounded-full bg-[#ef4934] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#d83e2a] transition-colors disabled:opacity-60"
            type="submit"
            disabled={busy}
          >
            <span>{busy ? 'Checking live status…' : 'Check Live Status'}</span>
            <Icon name="arrow" size={16} />
          </button>
        </form>

        {record && (
          <section
            className="rounded-[26px] border border-[#dce5de] bg-white p-6 sm:p-8 shadow-sm space-y-6"
            aria-label="Live tracking details"
            aria-live="polite"
          >
            {/* Header & Status Pill */}
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#edf1ed]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#0b4941] bg-[#eef6f3] px-2.5 py-1 rounded-md">
                    {record.bookingId}
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5c706a]">
                    {record.recordType === 'inquiry' ? 'Custom Trip Lead' : 'Package Booking Request'}
                  </span>
                </div>
                <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-normal text-[#072f2b]">
                  {record.packageName}
                </h2>
              </div>

              <div className="flex flex-col items-end gap-1.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border ${
                    isClosed
                      ? 'bg-slate-100 text-slate-700 border-slate-200'
                      : activeStepIdx === 3
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : activeStepIdx >= 1
                          ? 'bg-blue-50 text-blue-800 border-blue-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {displayStatus}
                </span>
                {record.callStatus && record.callStatus !== 'Not Called' && (
                  <span className="text-[11px] font-semibold text-[#52635d]">
                    Call update: {record.callStatus}
                  </span>
                )}
              </div>
            </div>

            {/* Live Status Notice */}
            <div className="rounded-2xl border border-[#dce7e0] bg-[#f7faf8] p-4 space-y-1.5">
              <p className="text-sm font-semibold text-[#072f2b]">
                {getCustomerStatusDescription(record.status, record.callStatus)}
              </p>
              {record.adminNotes && (
                <p className="text-xs text-[#355148] bg-white rounded-xl border border-[#e3ece7] px-3 py-2 mt-2">
                  <strong className="text-[#0b4941]">Specialist note:</strong> {record.adminNotes}
                </p>
              )}
            </div>

            {/* 4-Step Visual Progress Stepper */}
            {!isClosed && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {TIMELINE_STEPS.map((step, index) => {
                  const completed = index <= activeStepIdx
                  const current = index === activeStepIdx
                  return (
                    <div
                      key={step.key}
                      className={`rounded-2xl border p-3 transition-colors ${
                        current
                          ? 'border-[#0b4941] bg-[#eef6f3]'
                          : completed
                            ? 'border-emerald-200 bg-emerald-50/40'
                            : 'border-[#e6ece7] bg-white opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
                            completed ? 'bg-[#0b4941] text-white' : 'bg-[#e3ece7] text-[#5c706a]'
                          }`}
                        >
                          {completed ? <Icon name="check" size={12} /> : index + 1}
                        </span>
                        <span className="text-xs font-bold text-[#072f2b]">{step.label}</span>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-snug text-[#52635d]">{step.desc}</p>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Detailed Summary */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-2xl border border-[#edf1ed] p-4 text-sm">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#5c706a]">Travel Window</dt>
                <dd className="mt-0.5 font-semibold text-[#173631]">{record.travelDate || 'Flexible'}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#5c706a]">Travellers</dt>
                <dd className="mt-0.5 font-semibold text-[#173631]">
                  {record.recordType === 'inquiry'
                    ? (record.travelersCount || 'Custom group')
                    : `${record.adults} ${record.adults === 1 ? 'adult' : 'adults'}${record.children > 0 ? `, ${record.children} ${record.children === 1 ? 'kid' : 'kids'}` : ''}`}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#5c706a]">Stay Preference</dt>
                <dd className="mt-0.5 font-semibold text-[#173631]">{record.hotelType || 'Standard'}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#5c706a]">Estimated Quote</dt>
                <dd className="mt-0.5 font-mono font-bold text-[#072f2b]">
                  {record.totalPrice && record.totalPrice > 0
                    ? `₹${record.totalPrice.toLocaleString('en-IN')}`
                    : 'Specialist quoting'}
                </dd>
                <span className="block text-[10px] text-[#5c706a]">No online payment required</span>
              </div>
            </dl>

            {/* Helpful Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {record.packageId && (
                <button
                  type="button"
                  onClick={() => navigate(`package/${record.packageId}`)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0b4941] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#072f2b]"
                >
                  <span>View Package Itinerary</span>
                  <Icon name="arrow" size={14} />
                </button>
              )}
              <a
                href={buildTelUrl(PRIMARY_WHATSAPP_DIGITS)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#cfd8d2] bg-white px-4 py-2.5 text-xs font-bold text-[#072f2b] hover:bg-[#f7faf8]"
              >
                <Icon name="phone" size={14} className="text-[#ef4934]" />
                <span>Call {formatDisplayPhone(PRIMARY_WHATSAPP_DIGITS)}</span>
              </a>
              <a
                href={buildWhatsAppUrl(
                  PRIMARY_WHATSAPP_DIGITS,
                  `Hi Crazy Tours Travels, checking status on my reference ${record.bookingId} (${record.packageName}).`,
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1c8a53] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#157042]"
              >
                <Icon name="whatsapp" size={14} />
                <span>WhatsApp Desk</span>
              </a>
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
