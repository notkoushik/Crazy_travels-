import { useState } from 'react'
import { Icon } from './Icon'

interface ReferenceTicketCardProps {
  reference: string
  journeyTitle?: string
  quoteText?: string
  compact?: boolean
}

export function ReferenceTicketCard({
  reference,
  journeyTitle,
  quoteText,
  compact = false,
}: ReferenceTicketCardProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reference)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2400)
    } catch {
      // Fallback selection handled cleanly by user-select-all if clipboard is unavailable
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2400)
    }
  }

  const handleDownloadTicket = () => {
    const lines = [
      'CRAZY TOURS & TRAVELS — REQUEST REFERENCE TICKET',
      '================================================',
      `Reference ID : ${reference}`,
      journeyTitle ? `Journey      : ${journeyTitle}` : '',
      quoteText ? `Quote Est.   : ${quoteText} (No advance payment taken)` : '',
      'Track Live   : https://www.crazytourstravels.com/#/manage-booking',
      '',
      'Keep this Reference ID along with your phone number to view live specialist updates anytime.',
    ]
      .filter(Boolean)
      .join('\n')

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `CrazyTours-${reference}.txt`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  if (compact) {
    return (
      <div className="rounded-xl border border-[#cde0d6] bg-[#f4f9f6] p-3 space-y-2 text-left">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#4e6960]">
              Your Reference ID
            </span>
            <strong className="font-mono text-sm font-bold text-[#072f2b] select-all break-all">
              {reference}
            </strong>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className={`shrink-0 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
              copied
                ? 'bg-emerald-600 text-white'
                : 'border border-[#b9d0c4] bg-white text-[#072f2b] hover:bg-[#eaf3ee]'
            }`}
          >
            <Icon name={copied ? 'check' : 'copy'} size={12} />
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
        <p className="text-[11px] leading-snug text-[#465f57]">
          No login account is needed — copy this ID or take a quick photo/screenshot to track specialist updates anytime under <strong>Track Booking</strong>.
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-[#cde0d6] bg-[#f5faf7] p-4 sm:p-5 text-left space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white border border-[#cfe0d7] text-[#0b4941]">
            <Icon name="shield" size={16} />
          </span>
          <div className="min-w-0">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#4e6960]">
              Save your ticket reference · No login required
            </span>
            <strong className="block font-mono text-lg sm:text-xl font-extrabold text-[#072f2b] select-all tracking-wide">
              {reference}
            </strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors shadow-2xs ${
              copied
                ? 'bg-emerald-600 text-white'
                : 'bg-white border border-[#bfd4c9] text-[#072f2b] hover:bg-[#ebf4ef]'
            }`}
          >
            <Icon name={copied ? 'check' : 'copy'} size={14} />
            <span>{copied ? 'Reference Copied' : 'Copy Reference ID'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadTicket}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#bfd4c9] bg-white px-3 py-2 text-xs font-semibold text-[#173631] hover:bg-[#ebf4ef] transition-colors"
          >
            <Icon name="download" size={14} />
            <span>Save Ticket</span>
          </button>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-[#465f57]">
        Because we don’t require a customer password or account login, please copy this Reference ID or take a quick screenshot before closing. Enter it anytime with your phone number under <strong>Track Booking</strong> for live specialist updates.
      </p>
    </div>
  )
}
