import React, { useMemo, useState } from 'react'
import { InquirySubmission } from '../../../types/travel'
import { Icon } from '../../../components/Icon'

interface InquiriesTabProps {
  inquiries: InquirySubmission[]
  onUpdateInquiryStatus: (id: string, status: InquirySubmission['status']) => void
  onSelectInquiry?: (inq: InquirySubmission) => void
}

export function InquiriesTab({
  inquiries,
  onUpdateInquiryStatus,
  onSelectInquiry,
}: InquiriesTabProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const filteredInquiries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return inquiries.filter((inq) => {
      if (statusFilter !== 'ALL' && inq.status !== statusFilter) return false
      if (!q) return true
      const createdIso = inq.createdAt ? inq.createdAt.slice(0, 10) : ''
      const haystack = [
        inq.id,
        inq.fullName,
        inq.phone,
        inq.email,
        inq.preferredDestination,
        inq.sourceTitle,
        inq.travelMonth,
        inq.travelStart,
        inq.travelEnd,
        createdIso,
        inq.status,
        inq.callStatus,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [inquiries, searchQuery, statusFilter])

  return (
    <div className="space-y-5 max-w-7xl font-inter">
      <div className="flex flex-col gap-4 pb-5 border-b border-slate-200">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight font-inter-tight">
              Custom Trip Inquiries CRM
            </h1>
            <p className="text-xs md:text-sm text-slate-500 mt-1">
              Search leads by Reference ID, customer name, phone, destination, or travel date.
            </p>
          </div>

          <div className="relative w-full lg:w-88 shrink-0">
            <Icon name="search" size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search INQ ID, name, phone, destination, or month…"
              aria-label="Search custom inquiries by ID, customer name, phone, or date"
              className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-8 py-2 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear inquiry search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
              >
                <Icon name="x" size={13} />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {['ALL', 'New', 'Acknowledged', 'Will Contact Soon', 'Contacted', 'Need Confirmation', 'Quoted', 'Converted'].map(
              (filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setStatusFilter(filter)}
                  className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                    statusFilter === filter
                      ? 'bg-slate-900 text-white shadow-2xs font-inter-tight'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {filter}
                </button>
              ),
            )}
          </div>
          <span className="text-[11px] font-medium text-slate-500">
            Showing {filteredInquiries.length} of {inquiries.length}
          </span>
        </div>
      </div>

      {filteredInquiries.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <p className="text-sm font-bold text-slate-900">No matching custom leads found</p>
          <p className="text-xs text-slate-500">Try a different Reference ID, customer name, phone, or clear the filters.</p>
          {(searchQuery || statusFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setStatusFilter('ALL')
              }}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : null}

      {/* Inquiry Lead Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredInquiries.map((inq) => {
          const dialNumber = (inq.phone || '').replace(/[^0-9+]/g, '')
          const waNumber = (inq.phone || '').replace(/[^0-9]/g, '')
          return (
            <div
              key={inq.id}
              onClick={() => onSelectInquiry?.(inq)}
              className="p-5 rounded-xl bg-white border border-slate-200/80 shadow-2xs hover:shadow-xs hover:border-slate-300 transition-all space-y-4 flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                  <span className="font-mono text-xs font-semibold text-slate-500">{inq.id}</span>
                  <select
                    value={inq.status}
                    onChange={(e) =>
                      onUpdateInquiryStatus(inq.id, e.target.value as InquirySubmission['status'])
                    }
                    className="bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 rounded-md px-2 py-0.5 outline-none focus:ring-1 focus:ring-slate-900"
                  >
                    <option value="New">New</option>
                    <option value="Acknowledged">Acknowledged</option>
                    <option value="Will Contact Soon">Will Contact Soon</option>
                    <option value="Contacted">Contacted</option>
                    <option value="Need Confirmation">Need Confirmation</option>
                    <option value="Quoted">Quoted</option>
                    <option value="Converted">Converted</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900 font-inter-tight">
                    {inq.fullName}
                  </h3>
                  {inq.tripType && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                      {inq.tripType}
                    </span>
                  )}
                  {inq.callStatus && inq.callStatus !== 'Not Called' && (
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                      {inq.callStatus}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-600 font-medium">
                  {inq.preferredDestination}
                </div>
                {inq.sourceTitle && (
                  <div className="mt-1 text-[11px] font-semibold text-[#0b4941] line-clamp-2">
                    {inq.sourceTitle}
                  </div>
                )}

                <div className="mt-3 p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs space-y-1.5 text-slate-600">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Month:</span>
                    <span className="font-semibold text-slate-900">
                      {inq.travelMonth}
                      {inq.travelSeason ? ` · ${inq.travelSeason}` : ''}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Travelers:</span>
                    <span className="font-semibold text-slate-900">{inq.travelersCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Budget:</span>
                    <span className="font-semibold text-slate-900 font-mono">{inq.budgetPerPerson}</span>
                  </div>
                  {inq.quotedPrice ? (
                    <div className="flex justify-between border-t border-slate-200/70 pt-1.5">
                      <span className="text-slate-400">Quoted Price:</span>
                      <span className="font-bold text-emerald-700 font-mono">
                        ₹{inq.quotedPrice.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ) : null}
                </div>

                {inq.notes && (
                  <p className="text-xs text-slate-500 mt-3 line-clamp-2 italic">
                    "{inq.notes}"
                  </p>
                )}
              </div>

              <div
                className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs"
                onClick={(e) => e.stopPropagation()}
              >
                <span className="text-slate-600 font-mono font-medium">{inq.phone}</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {dialNumber && (
                    <a
                      href={`tel:${dialNumber}`}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold inline-flex items-center gap-1 transition-colors"
                    >
                      <Icon name="phone" size={12} /> Call
                    </a>
                  )}
                  {waNumber && (
                    <a
                      href={`https://wa.me/${waNumber}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1 transition-colors shadow-2xs"
                    >
                      <Icon name="whatsapp" size={12} /> Chat
                    </a>
                  )}
                  {onSelectInquiry && (
                    <button
                      type="button"
                      onClick={() => onSelectInquiry(inq)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold transition-colors"
                    >
                      Open Audit →
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
