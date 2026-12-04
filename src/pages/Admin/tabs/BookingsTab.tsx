import React from 'react'
import { BookingSubmission } from '../../../types/travel'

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
  const filteredBookings = bookings.filter(
    (b) => bookingFilter === 'ALL' || b.status === bookingFilter
  )

  return (
    <div className="space-y-6 max-w-7xl font-inter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight font-inter-tight">
            Customer Bookings & Operations
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-1">
            Quotation-based reservation requests. Tap any booking to open the full audit & package view.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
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
              className={`shrink-0 px-3 py-1.5 rounded-lg font-medium transition-all ${
                bookingFilter === filter
                  ? 'bg-slate-900 text-white shadow-2xs font-inter-tight'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {filter}
            </button>
          ))}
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
              {filteredBookings.map((b) => {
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
