import React, { useMemo, useState } from 'react'
import { BookingSubmission } from '../../../types/travel'
import { Icon } from '../../../components/Icon'

interface BookingsTabProps {
  bookings: BookingSubmission[]
  bookingFilter: string
  setBookingFilter: (f: string) => void
  onSelectBooking: (b: BookingSubmission) => void
  onUpdateBookingStatus: (
    bookingId: string,
    status: BookingSubmission['status'],
    paymentStatus?: BookingSubmission['paymentStatus']
  ) => void
}

export function BookingsTab({
  bookings,
  bookingFilter,
  setBookingFilter,
  onSelectBooking,
  onUpdateBookingStatus,
}: BookingsTabProps) {
  const [searchQuery, setSearchQuery] = useState('')

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return bookings.filter((b) => {
      const statusOk = bookingFilter === 'ALL' || b.status === bookingFilter
      if (!statusOk) return false
      if (!q) return true
      const submittedIso = b.submittedAt ? b.submittedAt.slice(0, 10) : ''
      const haystack = [
        b.bookingId,
        b.customerName,
        b.customerPhone,
        b.customerEmail,
        b.packageName,
        b.packageId,
        b.travelDate,
        submittedIso,
        b.status,
        b.callStatus,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [bookings, bookingFilter, searchQuery])

  return (
    <div className="space-y-5 max-w-7xl font-inter">
      <div className="flex flex-col gap-4 pb-5 border-b border-slate-200">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight font-inter-tight">
              Customer Bookings &amp; Operations
            </h1>
            <p className="text-xs md:text-sm text-slate-500 mt-1">
              Search by Reference ID, customer name, phone, package, or travel date (YYYY-MM-DD). Tap any row to open full audit.
            </p>
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-88 shrink-0">
            <Icon name="search" size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Ref ID, name, phone, or date (2027-04-16)…"
              aria-label="Search bookings by Reference ID, customer name, phone, or date"
              className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-8 py-2 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear booking search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
              >
                <Icon name="x" size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Filter Pills (Wrap cleanly) */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              'ALL',
              'Pending',
              'Acknowledged',
              'Will Contact Soon',
              'Contacted',
              'Need Confirmation',
              'Confirmed',
              'Completed',
            ].map((filter) => (
              <button
                key={filter}
                onClick={() => setBookingFilter(filter)}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                  bookingFilter === filter
                    ? 'bg-slate-900 text-white shadow-2xs font-inter-tight'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
          <span className="text-[11px] font-medium text-slate-500">
            Showing {filteredBookings.length} of {bookings.length}
          </span>
        </div>
      </div>

      {/* Bookings Roster Table */}
      <div className="rounded-xl bg-white border border-slate-200/80 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase font-semibold text-[11px] tracking-wider font-inter-tight">
              <tr>
                <th className="py-3 px-4">Booking Ref</th>
                <th className="py-3 px-4">Traveler & Contact</th>
                <th className="py-3 px-4">Package</th>
                <th className="py-3 px-4">Date & Pax</th>
                <th className="py-3 px-4">Quotation & Call</th>
                <th className="py-3 px-4">Customer Status</th>
                <th className="py-3 px-4 text-right">Audit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-4 text-center text-slate-500">
                    <p className="font-semibold text-slate-800">No bookings found matching your filters</p>
                    <p className="mt-1 text-[11px] text-slate-500">Try a different Reference ID, customer name, phone number, or travel date.</p>
                    {(searchQuery || bookingFilter !== 'ALL') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('')
                          setBookingFilter('ALL')
                        }}
                        className="mt-3 rounded-lg bg-slate-900 px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800"
                      >
                        Reset search &amp; filters
                      </button>
                    )}
                  </td>
                </tr>
              ) : filteredBookings.map((b) => {
                const dialNumber = (b.customerPhone || '').replace(/[^0-9+]/g, '')
                return (
                  <tr
                    key={b.bookingId}
                    onClick={() => onSelectBooking(b)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-900">
                      {b.bookingId}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 font-inter-tight">{b.customerName}</div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                        <span className="font-mono">{b.customerPhone}</span>
                        {dialNumber && (
                          <a
                            href={`tel:${dialNumber}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            Call
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-800 max-w-[220px]">
                      <div className="truncate">{b.packageName}</div>
                      {b.packageId && (
                        <div className="font-mono text-[10px] text-slate-400 truncate">{b.packageId}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-slate-800 font-medium">{b.travelDate}</div>
                      <div className="text-slate-400 text-[11px]">
                        {b.adults} adults{b.children ? `, ${b.children} kids` : ''} · {b.hotelType}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div
                        className={`font-mono font-bold font-inter-tight ${
                          b.totalPrice ? 'text-slate-900' : 'text-amber-700'
                        }`}
                      >
                        {b.totalPrice ? `₹${b.totalPrice.toLocaleString('en-IN')}` : 'Quote needed'}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] text-slate-500 font-medium">
                          {b.paymentStatus === 'Fully Paid' || b.paymentStatus === 'Deposit Paid'
                            ? 'Confirmed offline'
                            : 'Quotation Only'}
                        </span>
                        {b.callStatus && b.callStatus !== 'Not Called' && (
                          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                            {b.callStatus}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={b.status || 'Pending'}
                        onChange={(e) =>
                          onUpdateBookingStatus(
                            b.bookingId,
                            e.target.value as BookingSubmission['status']
                          )
                        }
                        className="bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-lg px-2.5 py-1 outline-none focus:ring-1 focus:ring-slate-900"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Acknowledged">Acknowledged</option>
                        <option value="Will Contact Soon">Will Contact Soon</option>
                        <option value="Contacted">Contacted</option>
                        <option value="Need Confirmation">Need Confirmation</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Voucher Issued">Voucher Issued</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelectBooking(b)
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold transition-colors text-[11px]"
                      >
                        Open Audit →
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
