import { useMemo, useState } from 'react'
import { Icon } from './Icon'

interface ReferenceTicketCardProps {
  reference: string
  journeyTitle?: string
  quoteText?: string
  compact?: boolean
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function truncateText(value: string, maxLen: number): string {
  const clean = value.trim()
  if (clean.length <= maxLen) return clean
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`
}

export function buildTicketSvg({
  reference,
  journeyTitle,
  quoteText,
}: {
  reference: string
  journeyTitle?: string
  quoteText?: string
}): string {
  const safeRef = escapeXml(reference)
  const safeJourney = escapeXml(truncateText(journeyTitle || 'Custom Holiday Quotation Request', 46))
  const safeQuote = escapeXml(truncateText(quoteText || 'Specialist Reviewing Quote', 28))

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 250" width="560" height="250" role="img" aria-label="Booking Reference Ticket ${safeRef}">
  <defs>
    <linearGradient id="ct-hdr" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#072f2b"/>
      <stop offset="100%" stop-color="#0b4941"/>
    </linearGradient>
  </defs>
  <rect width="560" height="250" rx="20" fill="#f3f8f5"/>
  <rect x="10" y="10" width="540" height="230" rx="16" fill="#ffffff" stroke="#cfe0d7" stroke-width="1.5"/>
  <path d="M10 26 C10 17 17 10 26 10 H534 C543 10 550 17 550 26 V68 H10 Z" fill="url(#ct-hdr)"/>
  <circle cx="10" cy="148" r="10" fill="#f3f8f5" stroke="#cfe0d7" stroke-width="1.5"/>
  <circle cx="550" cy="148" r="10" fill="#f3f8f5" stroke="#cfe0d7" stroke-width="1.5"/>
  <rect x="0" y="136" width="9" height="24" fill="#f3f8f5"/>
  <rect x="551" y="136" width="9" height="24" fill="#f3f8f5"/>
  <line x1="26" y1="148" x2="534" y2="148" stroke="#d5e3db" stroke-width="1.5" stroke-dasharray="5 5"/>
  <text x="28" y="34" fill="#ffffff" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="13" font-weight="800" letter-spacing="1.4">CRAZY TOURS &amp; TRAVELS</text>
  <text x="28" y="52" fill="#b9dcd0" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="10" font-weight="600">QUOTATION PASS · NO LOGIN REQUIRED</text>
  <rect x="412" y="23" width="120" height="26" rx="13" fill="#ef4934"/>
  <text x="472" y="40" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="10" font-weight="700">SAVE REFERENCE</text>
  <text x="28" y="92" fill="#587068" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="10" font-weight="700" letter-spacing="1">REFERENCE ID</text>
  <text x="28" y="122" fill="#072f2b" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="24" font-weight="800" letter-spacing="1">${safeRef}</text>
  <text x="532" y="92" text-anchor="end" fill="#587068" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="10" font-weight="700" letter-spacing="1">ESTIMATE (NO PAYMENT)</text>
  <text x="532" y="119" text-anchor="end" fill="#0b4941" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="17" font-weight="800">${safeQuote}</text>
  <text x="28" y="172" fill="#587068" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="10" font-weight="700" letter-spacing="1">JOURNEY</text>
  <text x="28" y="191" fill="#173631" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="13" font-weight="700">${safeJourney}</text>
  <text x="28" y="218" fill="#465f57" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="10.5" font-weight="600">Track status anytime at crazytourstravels.com/#/manage-booking with your phone number.</text>
</svg>`
}

export function ReferenceTicketCard({
  reference,
  journeyTitle,
  quoteText,
  compact = false,
}: ReferenceTicketCardProps) {
  const [copied, setCopied] = useState(false)

  const ticketSvgMarkup = useMemo(
    () => buildTicketSvg({ reference, journeyTitle, quoteText }),
    [reference, journeyTitle, quoteText],
  )

  const ticketPreviewSrc = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(ticketSvgMarkup)}`,
    [ticketSvgMarkup],
  )

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reference)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2400)
    } catch {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2400)
    }
  }

  const handleDownloadSvgTicket = () => {
    const blob = new Blob([ticketSvgMarkup], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `CrazyTours-${reference}.svg`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  if (compact) {
    return (
      <div className="rounded-xl border border-[#cde0d6] bg-[#f4f9f6] p-3 space-y-2.5 text-left">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#4e6960]">
              Your Reference ID
            </span>
            <strong className="font-mono text-sm font-bold text-[#072f2b] select-all break-all">
              {reference}
            </strong>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                copied
                  ? 'bg-emerald-600 text-white'
                  : 'border border-[#b9d0c4] bg-white text-[#072f2b] hover:bg-[#eaf3ee]'
              }`}
            >
              <Icon name={copied ? 'check' : 'copy'} size={12} />
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSvgTicket}
              title="Download compact SVG ticket card"
              className="inline-flex items-center gap-1 rounded-lg border border-[#b9d0c4] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#072f2b] hover:bg-[#eaf3ee]"
            >
              <Icon name="download" size={12} />
              <span>SVG</span>
            </button>
          </div>
        </div>
        <p className="text-[11px] leading-snug text-[#465f57]">
          No login account is needed — copy or save this SVG pass to track specialist updates anytime under <strong>Track Booking</strong>.
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-[#cde0d6] bg-[#f5faf7] p-4 sm:p-5 text-left space-y-4">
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
            onClick={handleDownloadSvgTicket}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b4941] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#072f2b] transition-colors shadow-2xs"
          >
            <Icon name="download" size={14} />
            <span>Save Ticket (SVG)</span>
          </button>
        </div>
      </div>

      {/* Compact Visual Pass Preview for Mobile & Web */}
      <div className="overflow-hidden rounded-xl border border-[#d6e4dc] bg-white shadow-2xs">
        <img
          src={ticketPreviewSrc}
          alt={`Compact reference ticket SVG for ${reference}`}
          className="w-full max-w-[520px] mx-auto h-auto block"
        />
      </div>

      <p className="text-xs leading-relaxed text-[#465f57]">
        Because we don’t create a separate customer login or password, save this lightweight SVG ticket to your phone/computer or copy the ID. Enter it anytime with your phone number under <strong>Track Booking</strong>.
      </p>
    </div>
  )
}
