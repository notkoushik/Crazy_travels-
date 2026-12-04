import React, { useMemo, useState } from 'react'
import { AdminTab } from '../types'
import { BookingSubmission, InquirySubmission } from '../../../types/travel'
import { Icon } from '../../../components/Icon'

interface DashboardTabProps {
  totalRevenue: number
  confirmedBookingsCount: number
  newInquiriesCount: number
  destinationsCount: number
  bookings: BookingSubmission[]
  inquiries: InquirySubmission[]
  setActiveTab: (tab: AdminTab) => void
  setSelectedBooking: (b: BookingSubmission) => void
  setSelectedInquiry: (inq: InquirySubmission) => void
  onAddNewDestination: () => void
  onAddNewPackage: () => void
}

export function DashboardTab({
  totalRevenue,
  confirmedBookingsCount,
  newInquiriesCount,
  destinationsCount,
  bookings,
  inquiries,
  setActiveTab,
  setSelectedBooking,
  setSelectedInquiry,
  onAddNewDestination,
  onAddNewPackage,
}: DashboardTabProps) {
  const [quickQuery, setQuickQuery] = useState('')

  const quickMatches = useMemo(() => {
    const q = quickQuery.trim().toLowerCase()
    if (!q) return { bookings: [] as BookingSubmission[], inquiries: [] as InquirySubmission[] }
    return {
      bookings: bookings
        .filter((b) =>
          [b.bookingId, b.customerName, b.customerPhone, b.packageName, b.travelDate, b.submittedAt?.slice(0, 10)]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(q),
        )
        .slice(0, 6),
      inquiries: inquiries
        .filter((i) =>
          [i.id, i.fullName, i.phone, i.preferredDestination, i.travelMonth, i.travelStart, i.createdAt?.slice(0, 10)]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(q),
        )
        .slice(0, 6),
    }
  }, [quickQuery, bookings, inquiries])

  const hasQuickQuery = quickQuery.trim().length > 0

  return (
    <div className="w-full space-y-6 font-inter">
      {/* Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight font-inter-tight">
            Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Overview of your destinations, bookings, and customer trip inquiries.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={onAddNewDestination}
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all shadow-2xs flex items-center gap-1.5"
          >
            <Icon name="plus" size={14} className="text-slate-500" /> Add Destination
          </button>
          <button
            onClick={onAddNewPackage}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-all shadow-xs flex items-center gap-1.5"
          >
            <Icon name="plus" size={14} /> Add Tour Package
          </button>
        </div>
      </div>

      {/* Global Booking & Lead Quick Search */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
        <div className="relative">
          <Icon name="search" size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="Quick find any Booking or Custom Lead by Reference ID (CT- / INQ-), customer name, phone, or travel date (YYYY-MM-DD)…"
            aria-label="Search bookings and inquiries by ID, customer name, phone, or date"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-9 py-2.5 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-slate-900 focus:bg-white focus:ring-2 focus:ring-slate-900/10"
          />
          {hasQuickQuery && (
            <button
              type="button"
              onClick={() => setQuickQuery('')}
              aria-label="Clear quick search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
            >
              <Icon name="x" size={14} />
            </button>
          )}
        </div>

        {hasQuickQuery && (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/40 overflow-hidden">
            {quickMatches.bookings.length === 0 && quickMatches.inquiries.length === 0 ? (
              <p className="px-4 py-3 text-xs text-slate-500">
                No bookings or custom leads matching “{quickQuery.trim()}”.
              </p>
            ) : (
              <>
                {quickMatches.bookings.map((b) => (
                  <button
                    key={b.bookingId}
                    type="button"
                    onClick={() => setSelectedBooking(b)}
                    className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-white transition-colors text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-bold text-slate-900 mr-2">{b.bookingId}</span>
                      <span className="font-semibold text-slate-800 mr-2">{b.customerName}</span>
                      <span className="text-slate-500 truncate">{b.packageName} · {b.travelDate || 'Flexible'}</span>
                    </div>
                    <span className="shrink-0 font-bold text-slate-900">Open Audit →</span>
                  </button>
                ))}
                {quickMatches.inquiries.map((inq) => (
                  <button
                    key={inq.id}
                    type="button"
                    onClick={() => setSelectedInquiry(inq)}
                    className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-white transition-colors text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-bold text-blue-700 mr-2">{inq.id}</span>
                      <span className="font-semibold text-slate-800 mr-2">{inq.fullName}</span>
                      <span className="text-slate-500 truncate">{inq.preferredDestination} · {inq.travelMonth}</span>
                    </div>
                    <span className="shrink-0 font-bold text-slate-900">Open Audit →</span>
                  </button>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      {/* 4 Clean Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Confirmed Quotations</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Icon name="wallet" size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-3 tracking-tight tabular-nums font-inter-tight">
            ₹{totalRevenue.toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-slate-500 mt-1.5">Quoted value of confirmed trips</p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('bookings')}
          className="text-left p-5 rounded-2xl bg-white border border-slate-200/80 hover:border-slate-300 shadow-2xs transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Bookings</span>
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
              <Icon name="calendar" size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-3 tracking-tight tabular-nums font-inter-tight">
            {bookings.length} total
          </div>
          <p className="text-xs text-slate-500 mt-1.5">{confirmedBookingsCount} confirmed</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('inquiries')}
          className="text-left p-5 rounded-2xl bg-white border border-slate-200/80 hover:border-slate-300 shadow-2xs transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Trip Inquiries</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <Icon name="messageSquare" size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-3 tracking-tight tabular-nums font-inter-tight">
            {inquiries.length} requests
          </div>
          <p className="text-xs text-blue-600 mt-1.5 font-semibold">
            {newInquiriesCount} new waiting for callback
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('destinations')}
          className="text-left p-5 rounded-2xl bg-white border border-slate-200/80 hover:border-slate-300 shadow-2xs transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Destinations</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <Icon name="map" size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-3 tracking-tight tabular-nums font-inter-tight">
            {destinationsCount} live
          </div>
          <p className="text-xs text-slate-500 mt-1.5">Active places on website</p>
        </button>
      </div>

      {/* Two Column Clean Lists: Recent Bookings & Trip Inquiries */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Bookings */}
        <section className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div>
              <h2 className="font-bold text-base text-slate-900 font-inter-tight">
                Recent Bookings
              </h2>
              <p className="text-xs text-slate-500">Latest customer reservations</p>
            </div>
            <button
              onClick={() => setActiveTab('bookings')}
              className="text-xs text-slate-700 hover:text-slate-900 font-semibold px-2.5 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              View All ({bookings.length}) →
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {bookings.slice(0, 5).map((b) => {
              const dialNumber = (b.customerPhone || '').replace(/[^0-9+]/g, '')
              return (
                <div
                  key={b.bookingId}
                  onClick={() => setSelectedBooking(b)}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/90 cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900 truncate">{b.customerName}</span>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          b.status === 'Confirmed' || b.status === 'Voucher Issued' || b.status === 'Completed'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {b.status}
                      </span>
                      {b.callStatus && b.callStatus !== 'Not Called' && (
                        <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                          {b.callStatus}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 truncate mt-0.5">
                      <span className="font-mono text-[11px] text-slate-400 mr-1.5">{b.bookingId}</span>
                      · {b.packageName}
                    </div>
                  </div>

                  <div className="text-right shrink-0 flex items-center gap-3">
                    {dialNumber && (
                      <a
                        href={`tel:${dialNumber}`}
                        onClick={(e) => e.stopPropagation()}
                        className="hidden sm:inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        Call
                      </a>
                    )}
                    <div>
                      <div
                        className={`font-bold text-sm tabular-nums font-inter-tight ${
                          b.totalPrice ? 'text-slate-900' : 'text-amber-700'
                        }`}
                      >
                        {b.totalPrice ? `₹${b.totalPrice.toLocaleString('en-IN')}` : 'Quote needed'}
                      </div>
                      <span className="text-[11px] text-slate-500 font-medium">Open Audit →</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Recent Trip Inquiries */}
        <section className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div>
              <h2 className="font-bold text-base text-slate-900 font-inter-tight">
                Recent Trip Inquiries
              </h2>
              <p className="text-xs text-slate-500">Customers requesting custom itineraries</p>
            </div>
            <button
              onClick={() => setActiveTab('inquiries')}
              className="text-xs text-slate-700 hover:text-slate-900 font-semibold px-2.5 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              View All ({inquiries.length}) →
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {inquiries.slice(0, 5).map((inq) => {
              const dialNumber = (inq.phone || '').replace(/[^0-9+]/g, '')
              return (
                <div
                  key={inq.id}
                  onClick={() => setSelectedInquiry(inq)}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/90 cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900 truncate">{inq.fullName}</span>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          inq.status === 'New'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {inq.status}
                      </span>
                      {inq.callStatus && inq.callStatus !== 'Not Called' && (
                        <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                          {inq.callStatus}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 truncate mt-0.5">
                      {inq.preferredDestination} · {inq.travelMonth} · {inq.phone}
                    </div>
                  </div>

                  <div className="text-right shrink-0 flex items-center gap-3">
                    {dialNumber && (
                      <a
                        href={`tel:${dialNumber}`}
                        onClick={(e) => e.stopPropagation()}
                        className="hidden sm:inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        Call
                      </a>
                    )}
                    <div>
                      <div className="text-xs font-semibold text-slate-700 font-mono">
                        {inq.quotedPrice
                          ? `₹${inq.quotedPrice.toLocaleString('en-IN')}`
                          : inq.budgetPerPerson || 'Custom'}
                      </div>
                      <span className="text-[11px] text-slate-500 font-medium">Open Audit →</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
