import React, { useMemo, useState } from 'react'
import { CatalogPhoto } from './CatalogPhoto'
import { Icon } from './Icon'
import type { StayItem } from '../types/travel'

interface HotelComingSoonShowcaseProps {
  onRequestStay?: () => void
  stays?: StayItem[]
  compact?: boolean
}

const DEFAULT_HOTEL_GALLERY = [
  {
    id: 'curated-resort',
    title: 'Boutique Courtyard Resort',
    place: 'Udaipur · Heritage & Hills',
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=88',
  },
  {
    id: 'curated-houseboat',
    title: 'Nigeen Lake Cedar Houseboat',
    place: 'Srinagar · Kashmir',
    image: 'https://images.unsplash.com/photo-1598091383021-15ddea10925d?auto=format&fit=crop&w=1200&q=88',
  },
  {
    id: 'curated-estate',
    title: 'Windermere Tea-Estate Retreat',
    place: 'Munnar · Kerala',
    image: 'https://images.unsplash.com/photo-1593693411515-c20261bcad6e?auto=format&fit=crop&w=1200&q=88',
  },
  {
    id: 'curated-cliff',
    title: 'Coastal Poolfront Sanctuary',
    place: 'Varkala · Coastal',
    image: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1200&q=88',
  },
]

export function HotelComingSoonShowcase({
  onRequestStay,
  stays,
  compact = false,
}: HotelComingSoonShowcaseProps) {
  const gallery = useMemo(() => {
    const dynamic = (stays ?? [])
      .filter((s) => Boolean(s?.image && s.image.trim()))
      .slice(0, 4)
      .map((s) => ({
        id: s.id,
        title: s.name,
        place: `${s.city} · ${s.state || s.type}`,
        image: s.image,
      }))
    return dynamic.length >= 2 ? dynamic : DEFAULT_HOTEL_GALLERY
  }, [stays])

  const [activeIndex, setActiveIndex] = useState(0)
  const featured = gallery[activeIndex] ?? gallery[0]

  return (
    <div className="rounded-[28px] border border-[#0b4941]/12 bg-white shadow-[0_18px_48px_rgba(7,47,43,0.08)] overflow-hidden">
      <div className={`grid items-stretch ${compact ? 'lg:grid-cols-[1.15fr_0.85fr]' : 'lg:grid-cols-[1.2fr_0.8fr]'}`}>
        {/* Curated Real Hotel Photography Stage */}
        <div className="relative bg-[#072f2b] p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#0a3c36]">
            <CatalogPhoto
              src={featured.image}
              alt={`${featured.title} (${featured.place})`}
              className="h-full w-full object-cover transition-all duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/25" />

            <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#072f2b]/85 backdrop-blur-md border border-white/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-xs">
                <span className="size-2 rounded-full bg-[#ef4934]" />
                Coming Soon
              </span>
              <span className="rounded-full bg-white/90 backdrop-blur-md px-3 py-1 text-[11px] font-semibold text-[#072f2b] shadow-xs">
                Verified Stays Preview
              </span>
            </div>

            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-white">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-200">
                {featured.place}
              </span>
              <p className="mt-0.5 font-serif text-xl sm:text-2xl font-normal leading-tight text-white">
                {featured.title}
              </p>
            </div>
          </div>

          {/* Interactive Photo Thumbnails */}
          <div className="grid grid-cols-4 gap-2.5">
            {gallery.map((item, idx) => {
              const selected = idx === activeIndex
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Preview ${item.title}`}
                  aria-pressed={selected}
                  className={`group relative aspect-[16/10] overflow-hidden rounded-xl border-2 transition-all ${
                    selected
                      ? 'border-[#ef4934] ring-2 ring-[#ef4934]/35'
                      : 'border-white/20 opacity-75 hover:opacity-100 hover:border-white/60'
                  }`}
                >
                  <CatalogPhoto
                    src={item.image}
                    alt={item.title}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2 py-1 text-left">
                    <span className="block truncate text-[10px] font-semibold text-white">
                      {item.place.split('·')[0].trim()}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Right Copy & Custom Stay Concierge CTA */}
        <div className="p-6 sm:p-10 flex flex-col justify-center space-y-5 bg-white">
          <div className="inline-flex self-start items-center gap-2 rounded-full border border-[#ef4934]/25 bg-[#ef4934]/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#b83222]">
            <Icon name="hotel" size={14} />
            <span>Stays Collection · Coming Soon</span>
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
