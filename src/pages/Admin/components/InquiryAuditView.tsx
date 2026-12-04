import React, { useState } from 'react'
import { CallStatus, InquiryStatus, InquirySubmission, PackageItem, RouteName } from '../../../types/travel'
import { Icon } from '../../../components/Icon'
import { dateLabel } from '../../../components/TravelDatePicker'
import { buildTelUrl, buildWhatsAppUrl } from '../../../utils/contactPhone'

const INQUIRY_STATUS_OPTIONS: InquiryStatus[] = [
  'New',
  'Acknowledged',
  'Will Contact Soon',
  'Contacted',
  'Need Confirmation',
  'Quoted',
  'Converted',
  'Closed',
]

const CALL_STATUS_OPTIONS: CallStatus[] = [
  'Not Called',
  'Call Attempted',
  'Spoke — Need Confirmation',
  'Call Done — Confirmed',
  'WhatsApp Only',
]

interface InquiryAuditViewProps {
  inquiry: InquirySubmission
  packages: PackageItem[]
  onBack: () => void
  onNavigateDashboard: () => void
  onNavigate: (route: RouteName) => void
  onSaveAudit: (
    id: string,
    status: InquiryStatus,
    updates: {
      assignedAgent: string
      callStatus: CallStatus
      adminNotes: string
      quotedPrice: number
    },
  ) => Promise<void>
  onToast: (msg: string) => void
}

export function InquiryAuditView({
  inquiry,
  packages,
  onBack,
  onNavigateDashboard,
  onNavigate,
  onSaveAudit,
  onToast,
}: InquiryAuditViewProps) {
  const [status, setStatus] = useState<InquiryStatus>(inquiry.status || 'New')
  const [callStatus, setCallStatus] = useState<CallStatus>(inquiry.callStatus || 'Not Called')
  const [assignedAgent, setAssignedAgent] = useState<string>(inquiry.assignedAgent || '')
  const [quotedPriceInput, setQuotedPriceInput] = useState<string>(String(inquiry.quotedPrice || 0))
  const [adminNotes, setAdminNotes] = useState<string>(inquiry.adminNotes || '')
  const [saving, setSaving] = useState(false)

  const linkedPackage = inquiry.sourceTitle
    ? packages.find((p) => p.title.toLowerCase() === inquiry.sourceTitle?.toLowerCase())
    : undefined

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      await onSaveAudit(inquiry.id, status, {
        assignedAgent: assignedAgent.trim(),
        callStatus,
        adminNotes: adminNotes.trim(),
        quotedPrice: Math.max(0, Math.round(Number(quotedPriceInput) || 0)),
      })
      onToast(`Custom lead ${inquiry.id} updated`)
    } catch (err: any) {
      onToast(`Save failed: ${err?.message || 'Try again'}`)
    } finally {
      setSaving(false)
    }
  }

  const copyPhone = async () => {
    try {
      await navigator.clipboard.writeText(inquiry.phone)
      onToast(`Copied ${inquiry.phone}`)
    } catch {
      onToast(inquiry.phone)
    }
  }

  return (
    <div className="space-y-6 max-w-6xl font-inter">
      {/* Top Breadcrumb & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <button type="button" onClick={onNavigateDashboard} className="hover:text-slate-900">
              Dashboard
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={onBack}
              className="hover:text-slate-900 inline-flex items-center gap-1"
            >
              <Icon name="arrow" size={13} className="rotate-180" /> Custom Leads
            </button>
            <span>/</span>
            <span className="font-mono font-bold text-slate-900">{inquiry.id}</span>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(inquiry.id)
                  onToast(`Copied Lead ID ${inquiry.id}`)
                } catch {
                  onToast(inquiry.id)
                }
              }}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
              title="Copy customer tracking Lead ID"
            >
              <Icon name="copy" size={11} /> Copy ID
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight font-inter-tight">
              Custom Lead Audit · {inquiry.fullName}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-blue-50 text-blue-800 border-blue-200">
              {status}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-slate-100 text-slate-700 border-slate-200">
              {callStatus}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Submitted: {new Date(inquiry.createdAt).toLocaleString('en-IN')} · Custom Trip &amp; Callback Request · Customer self-tracks using{' '}
            <strong className="font-mono text-slate-800">{inquiry.id}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="self-start sm:self-auto px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
        >
          <Icon name="arrow" size={14} className="rotate-180" /> Back to Custom Leads
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          {/* Customer Contact Card */}
          <section className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Prospect Contact Details
                </span>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">{inquiry.fullName}</h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                  <span className="font-mono font-semibold text-slate-900">{inquiry.phone}</span>
                  <span>{inquiry.email || 'No email provided (optional)'}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={buildTelUrl(inquiry.phone)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs"
                >
                  <Icon name="phone" size={14} /> Call Customer
                </a>
                <a
                  href={buildWhatsAppUrl(
                    inquiry.phone,
                    `Hi ${inquiry.fullName}, regarding your custom trip inquiry (${inquiry.id}) for ${inquiry.preferredDestination}.`,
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

          {/* Lead Requirements */}
          <section className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Requested Destination &amp; Trip Scope
                </span>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">
                  {inquiry.sourceTitle || inquiry.preferredDestination}
                </h2>
              </div>
              {linkedPackage && (
                <button
                  type="button"
                  onClick={() => onNavigate(`package/${linkedPackage.id}`)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5"
                >
                  <span>Open Linked Package</span>
                  <Icon name="arrow" size={14} />
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <span className="text-[11px] text-slate-500 block">Destination</span>
                <strong className="text-sm text-slate-900">{inquiry.preferredDestination || 'Flexible'}</strong>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <span className="text-[11px] text-slate-500 block">Month / Dates</span>
                <strong className="text-sm text-slate-900">
                  {inquiry.travelStart && inquiry.travelEnd
                    ? `${dateLabel(inquiry.travelStart)} – ${dateLabel(inquiry.travelEnd)}`
                    : inquiry.travelMonth || 'Flexible'}
                </strong>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <span className="text-[11px] text-slate-500 block">Travellers</span>
                <strong className="text-sm text-slate-900">{inquiry.travelersCount || 'Not specified'}</strong>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <span className="text-[11px] text-slate-500 block">Trip Type / Style</span>
                <strong className="text-sm text-slate-900">{inquiry.tripType || inquiry.budgetPerPerson || 'Custom'}</strong>
              </div>
            </div>

            {inquiry.notes && (
              <div className="rounded-xl bg-amber-50/60 border border-amber-200/70 p-4 text-xs text-slate-800 space-y-1">
                <span className="font-bold uppercase tracking-wider text-[10px] text-amber-800 block">
                  Customer Preferences &amp; Notes
                </span>
                <p className="whitespace-pre-line leading-relaxed">{inquiry.notes}</p>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Lead Audit Workflow */}
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-2xs space-y-5 lg:sticky lg:top-6"
        >
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Custom Lead Workflow
            </span>
            <h2 className="text-base font-bold text-slate-900 mt-0.5">Update Lead &amp; Callback Status</h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Customers can track this live using <span className="font-mono font-semibold">{inquiry.id}</span> on Track Booking.
            </p>
          </div>

          <label className="block space-y-1.5 text-xs">
            <span className="font-bold text-slate-700">Lead Status (Visible to Customer)</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as InquiryStatus)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-slate-900"
            >
              {INQUIRY_STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5 text-xs">
            <span className="font-bold text-slate-700">Call Outcome Status</span>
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

          <label className="block space-y-1.5 text-xs">
            <span className="font-bold text-slate-700">Quoted Cost (₹ INR)</span>
            <input
              type="number"
              min={0}
              value={quotedPriceInput}
              onChange={(e) => setQuotedPriceInput(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-mono text-sm font-bold text-slate-900 outline-none focus:border-slate-900"
            />
          </label>

          <label className="block space-y-1.5 text-xs">
            <span className="font-bold text-slate-700">Assigned Specialist</span>
            <input
              type="text"
              maxLength={120}
              placeholder="e.g. Koushik / South Desk"
              value={assignedAgent}
              onChange={(e) => setAssignedAgent(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-900"
            />
          </label>

          <label className="block space-y-1.5 text-xs">
            <span className="font-bold text-slate-700">Specialist Note (Visible on Tracking Page)</span>
            <textarea
              rows={3}
              maxLength={1500}
              placeholder="e.g. Spoke on call, shared Kashmir 5D/4N Premium quote, awaiting final confirmation."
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
            {saving ? 'Saving Lead…' : 'Save Lead Audit'}
          </button>
        </form>
      </div>
    </div>
  )
}
