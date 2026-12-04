import React, { useMemo, useState } from 'react'
import {
  BookingStatus,
  BookingSubmission,
  CallStatus,
  PackageItem,
  RouteName,
} from '../../../types/travel'
import { Icon } from '../../../components/Icon'
import { buildTelUrl, buildWhatsAppUrl } from '../../../utils/contactPhone'
import { getDisplayCategoryLabel, getPackageCategory, getPackageDurationChip } from '../../../components/PackageCategoryCards'

const BOOKING_STATUS_OPTIONS: BookingStatus[] = [
  'Pending',
  'Acknowledged',
  'Will Contact Soon',
  'Contacted',
  'Need Confirmation',
  'Confirmed',
  'Voucher Issued',
  'Completed',
  'Cancelled',
]

const CALL_STATUS_OPTIONS: CallStatus[] = [
  'Not Called',
  'Call Attempted',
  'Spoke — Need Confirmation',
  'Call Done — Confirmed',
  'WhatsApp Only',
]

interface BookingAuditViewProps {
  booking: BookingSubmission
  packages: PackageItem[]
  onBack: () => void
  onNavigateDashboard: () => void
  onNavigate: (route: RouteName) => void
  onSaveAudit: (
    bookingId: string,
    status: BookingStatus,
    updates: {
      callStatus: CallStatus
      adminNotes: string
      totalPrice: number
    },
  ) => Promise<void>
  onToast: (msg: string) => void
}

function resolveBookedPackage(booking: BookingSubmission, packages: PackageItem[]): PackageItem | undefined {
  if (booking.packageId) {
    const byId = packages.find((p) => p.id === booking.packageId)
    if (byId) return byId
  }
  const cleanTitle = booking.packageName.replace(/\s*\([^)]*→[^)]*\)\s*$/, '').trim().toLowerCase()
  return (
    packages.find((p) => p.title.toLowerCase() === cleanTitle) ||
    packages.find((p) => cleanTitle.includes(p.title.toLowerCase())) ||
    packages.find((p) => p.title.toLowerCase().includes(cleanTitle))
  )
}

export function BookingAuditView({
  booking,
  packages,
  onBack,
  onNavigateDashboard,
  onNavigate,
  onSaveAudit,
  onToast,
}: BookingAuditViewProps) {
  const matchedPkg = useMemo(() => resolveBookedPackage(booking, packages), [booking, packages])
  const [status, setStatus] = useState<BookingStatus>(booking.status || 'Pending')
  const [callStatus, setCallStatus] = useState<CallStatus>(booking.callStatus || 'Not Called')
  const [totalPriceInput, setTotalPriceInput] = useState<string>(String(booking.totalPrice || 0))
  const [adminNotes, setAdminNotes] = useState<string>(booking.adminNotes || '')
  const [saving, setSaving] = useState(false)

  const tiers = matchedPkg?.pricingTiers?.tiers ?? []
  const perUnit = matchedPkg?.pricingTiers?.perUnit || (matchedPkg?.category === 'Couple' ? 'Per Couple' : 'Per Person')
  const suggestedBaseQuote = useMemo(() => {
    if (!matchedPkg) return 0
    const unitRate = matchedPkg.priceNum || 0
    if (/couple/i.test(perUnit)) {
      return unitRate * Math.max(1, Math.ceil((booking.adults || 2) / 2))
    }
    return unitRate * Math.max(1, booking.adults || 1)
  }, [matchedPkg, perUnit, booking.adults])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    const parsedPrice = Math.max(0, Math.round(Number(totalPriceInput) || 0))
    setSaving(true)
    try {
      await onSaveAudit(booking.bookingId, status, {
        callStatus,
        adminNotes: adminNotes.trim(),
        totalPrice: parsedPrice,
      })
      onToast(`Audit & status saved for ${booking.bookingId}`)
    } catch (err: any) {
      onToast(`Save failed: ${err?.message || 'Try again'}`)
    } finally {
      setSaving(false)
    }
  }

  const copyPhone = async () => {
    try {
      await navigator.clipboard.writeText(booking.customerPhone)
      onToast(`Copied ${booking.customerPhone}`)
    } catch {
      onToast(booking.customerPhone)
    }
  }

  return (
    <div className="space-y-6 max-w-6xl font-inter">
      {/* Top Breadcrumb & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <button
              type="button"
              onClick={onNavigateDashboard}
              className="hover:text-slate-900"
            >
              Dashboard
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={onBack}
              className="hover:text-slate-900 inline-flex items-center gap-1"
            >
              <Icon name="arrow" size={13} className="rotate-180" /> Bookings
            </button>
            <span>/</span>
            <span className="font-mono font-bold text-slate-900">{booking.bookingId}</span>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(booking.bookingId)
                  onToast(`Copied Reference ID ${booking.bookingId}`)
                } catch {
                  onToast(booking.bookingId)
                }
              }}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
              title="Copy customer tracking Reference ID"
            >
              <Icon name="copy" size={11} /> Copy ID
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight font-inter-tight">
              Booking Audit · {booking.customerName}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-amber-50 text-amber-800 border-amber-200">
              {status}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-slate-100 text-slate-700 border-slate-200">
              {callStatus}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Submitted: {new Date(booking.submittedAt).toLocaleString('en-IN')} · Quotation request only · Customer tracks without login via Reference ID{' '}
            <strong className="font-mono text-slate-800">{booking.bookingId}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="self-start sm:self-auto px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
        >
          <Icon name="arrow" size={14} className="rotate-180" /> Back to Bookings
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 Columns: Customer Contact, Traveler Submission & Exact Package Breakdown */}
        <div className="lg:col-span-2 space-y-6">
          {/* Customer Contact Card */}
          <section className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Customer Contact Information
                </span>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">{booking.customerName}</h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                  <span className="font-mono font-semibold text-slate-900">{booking.customerPhone}</span>
                  <span>{booking.customerEmail || 'No email provided (optional)'}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={buildTelUrl(booking.customerPhone)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs"
                >
                  <Icon name="phone" size={14} /> Call Customer
                </a>
                <a
                  href={buildWhatsAppUrl(
                    booking.customerPhone,
                    `Hi ${booking.customerName}, regarding your Crazy Tours Travels booking quote (${booking.bookingId}) for ${booking.packageName}.`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
                >
                  <Icon name="whatsapp" size={14} /> WhatsApp
                </a>
                <button
                  type="button"
                  onClick={copyPhone}
                  className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                >
                  Copy No.
                </button>
              </div>
            </div>
          </section>

          {/* Customer Trip Request Summary */}
          <section className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-2xs space-y-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Submitted Trip Preferences
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <span className="text-[11px] text-slate-500 block">Travel Date</span>
                <strong className="text-sm text-slate-900">{booking.travelDate || 'Flexible'}</strong>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <span className="text-[11px] text-slate-500 block">Travellers</span>
                <strong className="text-sm text-slate-900">
                  {booking.adults} Adults{booking.children > 0 ? `, ${booking.children} Kids` : ''}
                </strong>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <span className="text-[11px] text-slate-500 block">Stay Preference</span>
                <strong className="text-sm text-slate-900">{booking.hotelType}</strong>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <span className="text-[11px] text-slate-500 block">Recorded Quotation</span>
                <strong className="text-sm font-mono text-slate-900">
                  {booking.totalPrice > 0 ? `₹${booking.totalPrice.toLocaleString('en-IN')}` : '₹0 (Needs Quote)'}
                </strong>
              </div>
            </div>

            {booking.specialRequests && (
              <div className="rounded-xl bg-amber-50/60 border border-amber-200/70 p-4 text-xs text-slate-800 space-y-1">
                <span className="font-bold uppercase tracking-wider text-[10px] text-amber-800 block">
                  Customer Requests &amp; Notes
                </span>
                <p className="whitespace-pre-line leading-relaxed">{booking.specialRequests}</p>
              </div>
            )}
          </section>

          {/* Linked Booked Package Reference Card */}
          <section className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Booked Package Reference
                </span>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">{booking.packageName}</h2>
              </div>
              {matchedPkg && (
                <button
                  type="button"
                  onClick={() => onNavigate(`package/${matchedPkg.id}`)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5"
                >
                  <span>Open Live Itinerary</span>
                  <Icon name="arrow" size={14} />
                </button>
              )}
            </div>

            {matchedPkg ? (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-4 items-start rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <img
                    src={matchedPkg.image}
                    alt={matchedPkg.title}
                    className="w-full sm:w-32 h-24 rounded-lg object-cover shrink-0"
                  />
                  <div className="space-y-1.5 text-xs text-slate-600 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-slate-900 text-white font-bold text-[10px]">
                        {getPackageDurationChip(matchedPkg)}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                        {getDisplayCategoryLabel(getPackageCategory(matchedPkg), matchedPkg.destinationSlug)}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700 font-semibold text-[10px]">
                        {perUnit}
                      </span>
                      {matchedPkg.pricingTiers?.minPax && (
                        <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700 font-semibold text-[10px]">
                          Min {matchedPkg.pricingTiers.minPax} Pax
                        </span>
                      )}
                    </div>
                    <p className="font-semibold text-slate-900">{matchedPkg.place} ({matchedPkg.state})</p>
                    <p>{matchedPkg.routeSummary || matchedPkg.duration}</p>
                    <p className="font-mono text-[11px] text-slate-500">Package ID: {matchedPkg.id}</p>
                  </div>
                </div>

                {tiers.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                      <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold">
                        <tr>
                          <th className="py-2 px-3">Tier</th>
                          <th className="py-2 px-3">Off-Season ({matchedPkg.pricingTiers?.offSeasonDates || 'Off-Season'})</th>
                          <th className="py-2 px-3">Peak Season ({matchedPkg.pricingTiers?.seasonDates || 'Peak Season'})</th>
                          <th className="py-2 px-3">For {booking.adults} Adults ({perUnit})</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {tiers.map((tier) => {
                          const mult = /couple/i.test(perUnit) ? Math.max(1, Math.ceil((booking.adults || 2) / 2)) : Math.max(1, booking.adults || 1)
                          return (
                            <tr key={tier.name}>
                              <td className="py-2 px-3 font-bold text-slate-900">{tier.name}</td>
                              <td className="py-2 px-3 font-mono text-slate-700">₹{tier.offSeasonPrice.toLocaleString('en-IN')}</td>
                              <td className="py-2 px-3 font-mono text-slate-700">₹{tier.seasonPrice.toLocaleString('en-IN')}</td>
                              <td className="py-2 px-3 font-mono font-bold text-emerald-700">
                                ₹{(tier.offSeasonPrice * mult).toLocaleString('en-IN')} – ₹{(tier.seasonPrice * mult).toLocaleString('en-IN')}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500 rounded-xl bg-slate-50 p-4 border border-slate-100">
                Custom or standalone stay request — verify itinerary details directly with customer.
              </p>
            )}
          </section>
        </div>

        {/* Right Column: Audit Status, Call Tracking & Quotation Controls */}
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-2xs space-y-5 lg:sticky lg:top-6"
        >
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Booking Workflow &amp; Customer Tracking
            </span>
            <h2 className="text-base font-bold text-slate-900 mt-0.5">Update Audit Status</h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Changes immediately update what the customer sees on Track Booking (<span className="font-mono">{booking.bookingId}</span>).
            </p>
          </div>

          <label className="block space-y-1.5 text-xs">
            <span className="font-bold text-slate-700">Customer-Visible Status</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as BookingStatus)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-slate-900"
            >
              {BOOKING_STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5 text-xs">
            <span className="font-bold text-slate-700">Call Verification Status</span>
            <select
              value={callStatus}
              onChange={(e) => setCallStatus(e.target.value as CallStatus)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-slate-900"
            >
              {CALL_STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <label htmlFor="audit-quote-input" className="font-bold text-slate-700">
                Quotation Cost (₹ INR)
              </label>
              {suggestedBaseQuote > 0 && Number(totalPriceInput) !== suggestedBaseQuote && (
                <button
                  type="button"
                  onClick={() => setTotalPriceInput(String(suggestedBaseQuote))}
                  className="text-[11px] font-semibold text-blue-700 hover:underline"
                >
                  Apply ₹{suggestedBaseQuote.toLocaleString('en-IN')}
                </button>
              )}
            </div>
            <input
              id="audit-quote-input"
              type="number"
              min={0}
              value={totalPriceInput}
              onChange={(e) => setTotalPriceInput(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-mono text-sm font-bold text-slate-900 outline-none focus:border-slate-900"
            />
            <span className="block text-[11px] text-slate-500">
              No online payment gateway — quotation amount shared with customer.
            </span>
          </div>

          <label className="block space-y-1.5 text-xs">
            <span className="font-bold text-slate-700">Specialist Note (Visible on Tracking Page)</span>
            <textarea
              rows={3}
              maxLength={1500}
              placeholder="e.g. Acknowledged! Our Kashmir specialist will call between 4–6 PM with final quote including 2 kids."
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-800 outline-none focus:border-slate-900 resize-y"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold shadow-xs disabled:opacity-60"
          >
            {saving ? 'Saving Update…' : 'Save Audit & Update Status'}
          </button>
        </form>
      </div>
    </div>
  )
}
