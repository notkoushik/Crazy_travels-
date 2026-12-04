import React from 'react'
import { Icon } from './Icon'

interface HotelComingSoonShowcaseProps {
  onRequestStay?: () => void
  compact?: boolean
}

export function HotelComingSoonShowcase({
  onRequestStay,
  compact = false,
}: HotelComingSoonShowcaseProps) {
  return (
    <div className="rounded-[28px] border border-[#0b4941]/12 bg-white shadow-[0_18px_48px_rgba(7,47,43,0.08)] overflow-hidden">
      <div className={`grid items-center ${compact ? 'lg:grid-cols-[1.15fr_0.85fr]' : 'lg:grid-cols-[1.2fr_0.8fr]'}`}>
        {/* Bespoke Architectural Boutique Hotel Vector SVG */}
        <div className="relative bg-[#072f2b] p-4 sm:p-6 flex items-center justify-center">
          <svg
            viewBox="0 0 680 340"
            className="w-full h-auto max-h-[340px] rounded-2xl"
            role="img"
            aria-label="Boutique Hotels and Stays — Coming Soon"
          >
            <defs>
              <linearGradient id="hotel-sky-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#072f2b" />
                <stop offset="65%" stopColor="#0b4941" />
                <stop offset="100%" stopColor="#125e54" />
              </linearGradient>
              <linearGradient id="hotel-facade-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#eef4f2" />
              </linearGradient>
              <linearGradient id="hotel-wing-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f3f7f5" />
                <stop offset="100%" stopColor="#dfe9e5" />
              </linearGradient>
            </defs>

            {/* Night/twilight sky canvas */}
            <rect width="680" height="340" rx="18" fill="url(#hotel-sky-grad)" />

            {/* Crisp stars */}
            <g fill="#d1fae5" opacity="0.55">
              <circle cx="76" cy="52" r="1.8" />
              <circle cx="138" cy="84" r="1.4" />
              <circle cx="204" cy="40" r="2" />
              <circle cx="486" cy="46" r="1.6" />
              <circle cx="562" cy="72" r="2" />
              <circle cx="614" cy="44" r="1.4" />
            </g>

            {/* Distant mountain range */}
            <path
              d="M0 245 L88 188 L172 222 L258 174 L350 218 L442 168 L534 212 L614 182 L680 226 L680 340 L0 340 Z"
              fill="#0a3c36"
            />
            <path
              d="M0 264 L112 220 L214 252 L340 215 L470 246 L592 214 L680 248 L680 340 L0 340 Z"
              fill="#0d4a42"
            />

            {/* Left palm / pine silhouettes */}
            <g fill="#062824">
              <path d="M58 276 L72 224 L86 276 Z" />
              <path d="M90 276 L101 236 L112 276 Z" />
              <path d="M578 276 L590 232 L602 276 Z" />
              <path d="M604 276 L618 220 L632 276 Z" />
            </g>

            {/* Hotel Left Wing */}
            <rect x="136" y="156" width="108" height="120" rx="4" fill="url(#hotel-wing-grad)" />
            <rect x="132" y="150" width="116" height="8" rx="2" fill="#0f5a50" />
            {/* Left wing windows */}
            {[0, 1].map((col) =>
              [0, 1, 2].map((row) => (
                <rect
                  key={`lw-${col}-${row}`}
                  x={152 + col * 42}
                  y={170 + row * 30}
                  width="26"
                  height="18"
                  rx="3"
                  fill={row === 1 && col === 0 ? '#f59e0b' : '#0b4941'}
                  opacity={row === 1 && col === 0 ? '0.88' : '0.82'}
                />
              )),
            )}

            {/* Hotel Right Wing */}
            <rect x="436" y="156" width="108" height="120" rx="4" fill="url(#hotel-wing-grad)" />
            <rect x="432" y="150" width="116" height="8" rx="2" fill="#0f5a50" />
            {/* Right wing windows */}
            {[0, 1].map((col) =>
              [0, 1, 2].map((row) => (
                <rect
                  key={`rw-${col}-${row}`}
                  x={452 + col * 42}
                  y={170 + row * 30}
                  width="26"
                  height="18"
                  rx="3"
                  fill={row === 0 && col === 1 ? '#f59e0b' : '#0b4941'}
                  opacity={row === 0 && col === 1 ? '0.88' : '0.82'}
                />
              )),
            )}

            {/* Central Grand Boutique Pavilion */}
            <rect x="242" y="114" width="196" height="162" rx="6" fill="url(#hotel-facade-grad)" />
            <path d="M232 116 L340 82 L448 116 Z" fill="#ef4934" />
            <rect x="236" y="114" width="208" height="8" rx="2" fill="#072f2b" />

            {/* Roof Crest / Emblem */}
            <circle cx="340" cy="70" r="12" fill="#0b4941" stroke="#f59e0b" strokeWidth="2.5" />
            <path d="M340 62 L342.4 67 L348 67.6 L343.8 71.2 L345 76.6 L340 73.8 L335 76.6 L336.2 71.2 L332 67.6 L337.6 67 Z" fill="#f59e0b" />

            {/* Center suite arched windows */}
            {[0, 1, 2].map((col) => (
              <g key={`cw-${col}`}>
                <rect x={264 + col * 58} y="136" width="36" height="28" rx="18" fill="#0b4941" />
                <rect x={270 + col * 58} y="142" width="24" height="18" rx="12" fill={col === 1 ? '#fbbf24' : '#38bdf8'} opacity="0.72" />
                <rect x={264 + col * 58} y="178" width="36" height="24" rx="4" fill="#0b4941" />
                <rect x={270 + col * 58} y="182" width="24" height="16" rx="2" fill={col !== 1 ? '#fbbf24' : '#136b5f'} opacity="0.78" />
              </g>
            ))}

            {/* Grand Arched Canopy & Entry */}
            <rect x="294" y="218" width="92" height="58" rx="46" fill="#072f2b" />
            <rect x="304" y="226" width="72" height="50" rx="36" fill="#fbbf24" opacity="0.22" />
            <rect x="322" y="232" width="36" height="44" rx="18" fill="#fbbf24" opacity="0.82" />
            <rect x="282" y="216" width="116" height="9" rx="4" fill="#ef4934" />

            {/* Foreground courtyard & steps */}
            <rect x="0" y="276" width="680" height="64" fill="#062622" />
            <rect x="256" y="276" width="168" height="8" rx="2" fill="#dce9e6" />
            <rect x="236" y="284" width="208" height="8" rx="2" fill="#b7cfc8" />

            {/* Clear "Coming Soon..." Architectural Banner Ribbon inside SVG */}
            <rect
              x="166"
              y="18"
              width="348"
              height="42"
              rx="21"
              fill="#072f2b"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1.5"
            />
            <circle cx="192" cy="39" r="5" fill="#ef4934" />
            <circle cx="488" cy="39" r="5" fill="#ef4934" />
            <text
              x="340"
              y="45"
              textAnchor="middle"
              fill="#ffffff"
              style={{
                fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
                fontSize: '18px',
                fontWeight: 800,
                letterSpacing: '0.16em',
              }}
            >
              COMING SOON...
            </text>
          </svg>
        </div>

        {/* Right Copy & Custom Stay Concierge CTA */}
        <div className="p-6 sm:p-10 space-y-5 bg-white">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#ef4934]/25 bg-[#ef4934]/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#b83222]">
            <Icon name="hotel" size={14} />
            <span>Stays Collection · Coming Soon...</span>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-serif text-2xl sm:text-3xl font-normal leading-tight text-[#072f2b]">
              Handpicked hotels &amp; mountain retreats, arriving shortly.
            </h3>
            <p className="text-sm leading-relaxed text-[#51645d]">
              We are onboarding verified Srinagar houseboats, Munnar tea-estate resorts, Varkala cliff stays, and Himachal cedar chalets so you can reserve standalone hotels directly online.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {['Verified Stays', 'Direct Tariff Lock', '24/7 Telugu Desk'].map((pill) => (
              <span
                key={pill}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#0b4941]/15 bg-[#f7faf9] px-3 py-1 text-xs font-semibold text-[#0b4941]"
              >
                <Icon name="check" size={12} className="text-[#ef4934]" />
                {pill}
              </span>
            ))}
          </div>

          {onRequestStay && (
            <div className="pt-1">
              <button
                type="button"
                onClick={onRequestStay}
                className="inline-flex items-center gap-2 rounded-full bg-[#0b4941] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#072f2b]"
              >
                <span>Request a Custom Stay</span>
                <Icon name="arrow" size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
