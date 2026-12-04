import React from 'react'
import { CatalogPhoto } from './CatalogPhoto'
import { Icon } from './Icon'

interface HotelComingSoonShowcaseProps {
  onBrowsePackages?: () => void
  compact?: boolean
}

export function HotelComingSoonShowcase({
  onBrowsePackages,
  compact = false,
}: HotelComingSoonShowcaseProps) {
  return (
    <div className="rounded-[28px] border border-[#0b4941]/12 bg-white shadow-[0_18px_48px_rgba(7,47,43,0.08)] overflow-hidden">
      <div className={`grid items-stretch ${compact ? 'lg:grid-cols-[1.1fr_0.9fr]' : 'lg:grid-cols-[1.15fr_0.85fr]'}`}>
        {/* Clean Coming Soon Visual Backdrop */}
        <div className="relative min-h-[280px] sm:min-h-[340px] overflow-hidden bg-[#072f2b]">
          <CatalogPhoto
            src="https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=88"
            alt="Boutique hotel and resort collection coming soon"
            className="h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#05211e]/95 via-[#072f2b]/55 to-[#072f2b]/45" />

          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-md border border-white/25 px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.2em] text-white shadow-sm">
              <span className="size-2 rounded-full bg-[#ef4934]" />
              Stays Coming Soon
            </span>
            <p className="font-serif text-2xl sm:text-3xl font-normal text-white max-w-md leading-snug">
              Hotel &amp; Resort Directory Arriving Shortly
            </p>
            <p className="text-xs sm:text-sm text-emerald-100/90 max-w-sm leading-relaxed">
              Standalone hotel details and stay requests are being curated and will open soon.
            </p>
          </div>
        </div>

        {/* Right Copy */}
        <div className="p-6 sm:p-10 flex flex-col justify-center space-y-5 bg-white">
          <div className="inline-flex self-start items-center gap-2 rounded-full border border-[#ef4934]/25 bg-[#ef4934]/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#b83222]">
            <Icon name="hotel" size={14} />
            <span>Stays &amp; Hotels · Coming Soon</span>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-serif text-2xl sm:text-3xl font-normal leading-tight text-[#072f2b]">
              Standalone stay listings &amp; requests are coming soon.
            </h3>
            <p className="text-sm leading-relaxed text-[#51645d]">
              We don’t have standalone hotel property information published yet. While our curated stays catalog is being finalized, all our holiday tour packages already include accommodation, transfers, and sightseeing.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {['Stays Coming Soon', 'Stay Requests Opening Soon', 'Hotels Included in Tour Packages'].map((pill) => (
              <span
                key={pill}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#0b4941]/15 bg-[#f7faf9] px-3 py-1 text-xs font-semibold text-[#0b4941]"
              >
                <Icon name="clock" size={12} className="text-[#ef4934]" />
                {pill}
              </span>
            ))}
          </div>

          {onBrowsePackages && (
            <div className="pt-1">
              <button
                type="button"
                onClick={onBrowsePackages}
                className="inline-flex items-center gap-2 rounded-full bg-[#0b4941] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#072f2b]"
              >
                <span>Explore Tour Packages</span>
                <Icon name="arrow" size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
