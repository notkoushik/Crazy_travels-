import React, { useEffect, useRef, useState } from 'react'
import { CatalogPhoto } from './CatalogPhoto'
import { Icon } from './Icon'
import { LazyReelVideo } from './LazyReelVideo'
import { useAutoHorizontalScroll } from '../hooks/useAutoHorizontalScroll'
import { formatPrice } from '../data/travelData'
import type {
  Currency,
  DestinationItem,
  InstagramReelItem,
  PackageCategory,
  PackageItem,
} from '../types/travel'

const DESTINATION_MATCH_TOKENS: Record<string, string[]> = {
  manali: ['manali', 'kullu', 'solang', 'atal tunnel'],
  kasol: ['kasol', 'parvati', 'manikaran'],
  shimla: ['shimla', 'kufri'],
  kashmir: ['kashmir', 'srinagar', 'gulmarg', 'pahalgam', 'sonmarg', 'dal lake'],
  kerala: ['kerala', 'munnar', 'alleppey', 'thekkady', 'cochin', 'varkala', 'trivandrum', 'jatayu'],
}

function normalizeDestSlug(slug?: string): string {
  const s = (slug || '').toLowerCase().trim()
  return s === 'himachal' ? 'manali' : s
}

export function getPackageCategory(pkg: PackageItem): PackageCategory {
  if (pkg.category) return pkg.category
  if (pkg.theme === 'Honeymoon') return 'Couple'
  if (pkg.theme === 'Adventure') return 'Adventure'
  return 'Family'
}

export function getPackageDurationChip(pkg: PackageItem): string {
  const days = Number(pkg.daysCount) || 0
  const nights = pkg.nightsCount != null ? Number(pkg.nightsCount) : Math.max(0, days - 1)
  if (days > 0 && nights >= 0) {
    return `${days}D/${nights}N`
  }
  const match = pkg.duration?.match(/(\d+)\s*D(?:ays?)?\s*\/\s*(\d+)\s*N/i)
  if (match) return `${match[1]}D/${match[2]}N`
  return pkg.duration || 'Custom'
}

export function doesPackageMatchDestination(pkg: PackageItem, dest: DestinationItem): boolean {
  const destSlug = normalizeDestSlug(dest.slug)
  const pkgSlug = normalizeDestSlug(pkg.destinationSlug)

  if (pkgSlug && pkgSlug === destSlug) {
    return true
  }

  const routeText = [pkg.place, pkg.routeSummary, pkg.title]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  const tokens = DESTINATION_MATCH_TOKENS[destSlug] ?? [
    destSlug,
    dest.city.toLowerCase().trim(),
  ]

  return tokens.some((token) => token.length > 2 && routeText.includes(token))
}

export function getPackageLowestPrice(pkg: PackageItem): { amount: number; perUnit: string } {
  const tiers = pkg.pricingTiers?.tiers ?? []
  const validTierPrices = tiers
    .flatMap((t) => [t.offSeasonPrice, t.seasonPrice])
    .filter((p) => typeof p === 'number' && p > 0)
  const amount = validTierPrices.length > 0 ? Math.min(...validTierPrices) : pkg.priceNum
  const perUnit =
    pkg.pricingTiers?.perUnit || (getPackageCategory(pkg) === 'Couple' ? 'Per Couple' : 'Per Person')
  return { amount, perUnit }
}

export function getDisplayCategoryLabel(category: PackageCategory, destinationSlug?: string): string {
  if (category === 'Family' && destinationSlug?.toLowerCase().trim() === 'kashmir') {
    return 'Family / Friends'
  }
  return category
}

export function comparePackagesByDuration(a: PackageItem, b: PackageItem): number {
  const aDays = Number(a.daysCount) || 99
  const bDays = Number(b.daysCount) || 99
  if (aDays !== bDays) return aDays - bDays
  const aNights = Number(a.nightsCount ?? Math.max(0, aDays - 1))
  const bNights = Number(b.nightsCount ?? Math.max(0, bDays - 1))
  if (aNights !== bNights) return aNights - bNights
  return (Number(a.priceNum) || 0) - (Number(b.priceNum) || 0)
}

interface CategoryMeta {
  category: PackageCategory
  badge: string
  title: string
  subtitle: string
  defaultImages: readonly string[]
  icon: React.ReactNode
}

const CATEGORY_CARDS: readonly CategoryMeta[] = [
  {
    category: 'Couple',
    badge: 'COUPLE ESCAPES',
    title: 'Couple',
    subtitle: 'Romantic stays, private transfers & scenic moments for two.',
    defaultImages: [
      '/catalog-photos/groups/couple.jpg',
      '/catalog-photos/groups/Couple_3.jpg',
      '/catalog-photos/groups/Couple_4.jpg',
      '/catalog-photos/groups/Couple_2.jpg',
    ],
    icon: (
      <svg
        viewBox="0 0 24 24"
        className="w-3.5 h-3.5 text-[#e2553f] shrink-0"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
      </svg>
    ),
  },
  {
    category: 'Family',
    badge: 'FAMILY HOLIDAYS',
    title: 'Family',
    subtitle: 'Comfortable pacing, curated hotels & memories for every age.',
    defaultImages: [
      '/catalog-photos/groups/Family_2.jpg',
      '/catalog-photos/groups/Family.jpg',
      '/catalog-photos/groups/Family_4.jpg',
    ],
    icon: (
      <svg
        viewBox="0 0 24 24"
        className="w-3.5 h-3.5 text-[#b85032] shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="3.5" />
        <path d="M22 21v-2a3.5 3.5 0 0 0-3-3.4" />
        <circle cx="17" cy="8.5" r="2.5" />
      </svg>
    ),
  },
  {
    category: 'Bachelors',
    badge: "BACHELORS' TRIPS",
    title: 'Bachelors',
    subtitle: 'High-energy routes, mountain cafés & squad-friendly stays.',
    defaultImages: [
      '/catalog-photos/groups/Friends_3.jpg',
      '/catalog-photos/groups/Frineds.jpg',
      '/catalog-photos/groups/Friends_4.jpg',
      '/catalog-photos/groups/frineds_2.jpg',
      '/catalog-photos/groups/Friends_5.jpg',
    ],
    icon: (
      <svg
        viewBox="0 0 24 24"
        className="w-3.5 h-3.5 text-[#b85032] shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="3.5" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    category: 'Adventure',
    badge: 'ADVENTURE PICKS',
    title: 'Adventure',
    subtitle: 'High passes, treks & thrilling expeditions.',
    defaultImages: [
      '/catalog-photos/tsomgo-lake.jpg',
      '/Video/optimized/destination_ladakh_poster.jpg',
      '/Video/optimized/destination_adventure_poster.jpg',
    ],
    icon: (
      <svg
        viewBox="0 0 24 24"
        className="w-3.5 h-3.5 text-[#b85032] shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
      </svg>
    ),
  },
]

function CategoryCardTile({
  meta,
  images,
  packageCount,
  durations,
  variant,
  isSelected,
  staggerOffsetMs,
  onClick,
}: {
  meta: CategoryMeta
  images: readonly string[]
  packageCount: number
  durations: string[]
  variant: 'tall' | 'compact'
  isSelected: boolean
  staggerOffsetMs: number
  onClick: () => void
}) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const slideCount = images.length

  useEffect(() => {
    if (slideCount < 2 || isPaused) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let intervalId: number | undefined
    const delayTimer = window.setTimeout(() => {
      setActiveIndex((current) => (current + 1) % slideCount)
      intervalId = window.setInterval(() => {
        setActiveIndex((current) => (current + 1) % slideCount)
      }, 4600)
    }, 3400 + staggerOffsetMs)

    return () => {
      window.clearTimeout(delayTimer)
      if (intervalId !== undefined) window.clearInterval(intervalId)
    }
  }, [slideCount, isPaused, staggerOffsetMs])

  return (
    <article
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      aria-label={`Select ${meta.title} packages (${packageCount} available)`}
      className={`custom-group-card ${variant} ${
        isSelected ? 'ring-3 ring-[#ef4934] ring-offset-4 ring-offset-white' : ''
      }`}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onClick()
        }
      }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <div className="custom-group-slides" aria-hidden="true">
        {images.map((src, idx) => (
          <CatalogPhoto
            key={`${meta.category}-${src}-${idx}`}
            src={src}
            alt={idx === 0 ? meta.title : ''}
            loading="lazy"
            className={`custom-group-slide ${idx === activeIndex ? 'is-active' : ''}`}
          />
        ))}
      </div>

      <div className="custom-group-scrim" aria-hidden="true" />

      <div className="custom-group-top">
        <span className="custom-group-pill">
          {meta.icon}
          <span>{meta.badge}</span>
        </span>

        <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
          {packageCount} {packageCount === 1 ? 'package' : 'packages'}
        </span>
      </div>

      <div className="custom-group-footer">
        <div className="custom-group-copy">
          <h3>{meta.title}</h3>
          <p>{meta.subtitle}</p>
          {durations.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {durations.map((chip) => (
                <span
                  key={chip}
                  className="inline-flex items-center rounded-full border border-white/30 bg-white/15 px-2.5 py-0.5 text-[10.5px] font-bold text-white backdrop-blur-xs"
                >
                  {chip}
                </span>
              ))}
            </div>
          )}
        </div>
        <span className="custom-group-arrow" aria-hidden="true">
          <Icon name="arrow" size={16} />
        </span>
      </div>
    </article>
  )
}

interface PackageCategoryCardsProps {
  destination: DestinationItem
  initialCategory?: PackageCategory
  packages: PackageItem[]
  currency: Currency
  onOpenPackage: (packageId: string) => void
  onPlanCustom?: (category?: PackageCategory) => void
  onCategoryChange?: (category: PackageCategory | null) => void
}

export function PackageCategoryCards({
  destination,
  initialCategory,
  packages,
  currency,
  onOpenPackage,
  onCategoryChange,
}: PackageCategoryCardsProps) {
  const destinationPackages = packages.filter((pkg) => doesPackageMatchDestination(pkg, destination))

  const categoryBuckets = new Map<PackageCategory, PackageItem[]>()
  for (const meta of CATEGORY_CARDS) {
    categoryBuckets.set(
      meta.category,
      destinationPackages
        .filter((pkg) => getPackageCategory(pkg) === meta.category)
        .slice()
        .sort(comparePackagesByDuration),
    )
  }

  const isKashmir = destination.slug.toLowerCase().trim() === 'kashmir'

  // Strictly hide categories with 0 packages; show Adventure ONLY when destination.adventureEnabled && count > 0
  // Kashmir does not offer standalone Bachelors trips — Family covers Family / Friends
  const visibleCategories: CategoryMeta[] = CATEGORY_CARDS.filter((meta) => {
    const count = categoryBuckets.get(meta.category)?.length ?? 0
    if (count === 0) return false
    if (isKashmir && meta.category === 'Bachelors') return false
    if (meta.category === 'Adventure' && !destination.adventureEnabled) return false
    return true
  }).map((meta) =>
    isKashmir && meta.category === 'Family'
      ? {
          ...meta,
          badge: 'FAMILY / FRIENDS',
          title: 'Family / Friends',
          subtitle: 'Comfortable pacing, curated hotels & memories for families and friend groups.',
        }
      : meta,
  )

  const [selectedCategory, setSelectedCategory] = useState<PackageCategory | null>(initialCategory ?? null)
  const [selectedDuration, setSelectedDuration] = useState<string>('All')

  // Reset filters when switching destinations
  useEffect(() => {
    setSelectedCategory(initialCategory ?? null)
    setSelectedDuration('All')
    onCategoryChange?.(initialCategory ?? null)
  }, [destination.slug, initialCategory])

  const categoryFiltered = selectedCategory
    ? (categoryBuckets.get(selectedCategory) ?? [])
    : []

  const availableDurations = Array.from(new Set(categoryFiltered.map(getPackageDurationChip))).sort(
    (a, b) => {
      const aDays = parseInt(a, 10) || 99
      const bDays = parseInt(b, 10) || 99
      return aDays - bDays || a.localeCompare(b)
    },
  )

  const displayedPackages =
    selectedDuration === 'All'
      ? categoryFiltered
      : categoryFiltered.filter((pkg) => getPackageDurationChip(pkg) === selectedDuration)

  const handleCategorySelect = (category: PackageCategory) => {
    setSelectedCategory(category)
    setSelectedDuration('All')
    onCategoryChange?.(category)
    window.setTimeout(() => {
      document.getElementById('destination-packages-results')?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      })
    }, 50)
  }

  const handleClearCategory = () => {
    setSelectedCategory(null)
    setSelectedDuration('All')
    onCategoryChange?.(null)
  }

  const renderCategoryTile = (
    meta: CategoryMeta,
    variant: 'tall' | 'compact',
    staggerIndex: number,
  ) => {
    const catPkgs = categoryBuckets.get(meta.category) ?? []
    const pkgImages = catPkgs.map((p) => p.image).filter(Boolean)
    const cardImages =
      pkgImages.length > 0
        ? [...new Set([...pkgImages, ...meta.defaultImages])].slice(0, 4)
        : meta.defaultImages
    const durations = Array.from(new Set(catPkgs.map(getPackageDurationChip))).sort(
      (a, b) => (parseInt(a, 10) || 99) - (parseInt(b, 10) || 99),
    )
    return (
      <CategoryCardTile
        key={meta.category}
        meta={meta}
        images={cardImages}
        packageCount={catPkgs.length}
        durations={durations}
        variant={variant}
        isSelected={selectedCategory === meta.category}
        staggerOffsetMs={staggerIndex * 1000}
        onClick={() => handleCategorySelect(meta.category)}
      />
    )
  }

  return (
    <section
      className="customization-showcase scroll-mt-24 mb-16"
      id="packages"
      aria-labelledby="dest-category-heading"
    >
      <div className="customization-topo-bg" aria-hidden="true" />
      <div className="shell section">
        <div className="customization-header">
          <div>
            <div className="customization-kicker-row">
              <span>TAILORED FOR {destination.city.toUpperCase()}</span>
              <span className="customization-kicker-line" aria-hidden="true" />
            </div>
            <h2 id="dest-category-heading" className="customization-title">
              Choose Your Travel{' '}
              <span className="customization-title-accent">
                Category
                <svg
                  className="customization-brush-underline"
                  viewBox="0 0 240 12"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 9.5C64 2.8 172 1.8 237 7.2"
                    stroke="#eab992"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h2>
            <p className="customization-subtitle">
              Select who you’re traveling with in {destination.city} to reveal matching 3D/2N, 4D/3N, and 5D/4N itineraries plus real traveler video reviews.
            </p>
          </div>
          {selectedCategory ? (
            <button
              type="button"
              className="customization-cta-pill"
              onClick={handleClearCategory}
            >
              <span>All Categories</span>
              <Icon name="x" size={15} />
            </button>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-full border border-[#d9cfc0] bg-white px-4 py-2 text-xs font-bold text-[#072f2b]">
              <Icon name="sparkle" size={14} className="text-[#ef4934]" />
              <span>Pick a category card below</span>
            </span>
          )}
        </div>

        {/* Category Cards Grid (zero-count categories hidden) */}
        {visibleCategories.length === 4 ? (
          <div className="customization-bento">
            {visibleCategories.slice(0, 2).map((meta, idx) => renderCategoryTile(meta, 'tall', idx))}
            <div className="customization-stack">
              {visibleCategories
                .slice(2, 4)
                .map((meta, idx) => renderCategoryTile(meta, 'compact', idx + 2))}
            </div>
          </div>
        ) : visibleCategories.length === 3 ? (
          <div className="dest-category-grid-3">
            {visibleCategories.map((meta, idx) => renderCategoryTile(meta, 'tall', idx))}
          </div>
        ) : visibleCategories.length > 0 ? (
          <div
            className={`grid gap-5 ${
              visibleCategories.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 max-w-xl'
            }`}
          >
            {visibleCategories.map((meta, idx) => renderCategoryTile(meta, 'tall', idx))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#d8d0c2] bg-white/80 p-8 text-center">
            <p className="font-serif text-xl text-[#072f2b]">
              No curated departures listed for {destination.city} yet.
            </p>
            <p className="mt-1 text-xs text-[#51645d]">
              Reach out to our travel desk for a custom {destination.city} itinerary.
            </p>
          </div>
        )}

        {/* Filtered Packages & Duration Chips Panel — ONLY shown after a category is selected */}
        {selectedCategory !== null && (
          <div
            id="destination-packages-results"
            className="mt-10 rounded-[24px] border border-[#e6dfd3] bg-white/95 p-5 sm:p-7 shadow-[0_14px_38px_rgba(7,47,43,0.06)] scroll-mt-28"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#efe9de]">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#c25132]">
                  {getDisplayCategoryLabel(selectedCategory, destination.slug)} Departures
                </span>
                <h3 className="mt-1 font-serif text-2xl sm:text-3xl font-normal text-[#072f2b]">
                  {destination.city} {getDisplayCategoryLabel(selectedCategory, destination.slug)} Packages
                </h3>
              </div>

              {/* Category switcher pills (no "All", no 0-count categories) */}
              <div className="flex flex-wrap items-center gap-2">
                {visibleCategories.map((meta) => {
                  const count = categoryBuckets.get(meta.category)?.length ?? 0
                  const active = selectedCategory === meta.category
                  return (
                    <button
                      key={meta.category}
                      type="button"
                      onClick={() => handleCategorySelect(meta.category)}
                      aria-pressed={active}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                        active
                          ? 'bg-[#ef4934] text-white shadow-xs'
                          : 'bg-white border border-[#dfe5df] text-[#465c55] hover:bg-white hover:border-[#0e4d92]'
                      }`}
                    >
                      {meta.title} ({count})
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Available Duration Filter Pills for the chosen category */}
            {availableDurations.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#51645d] mr-1">
                  Durations:
                </span>
                {availableDurations.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSelectedDuration('All')}
                    className={`dest-duration-chip ${selectedDuration === 'All' ? 'is-active' : ''}`}
                  >
                    All ({categoryFiltered.length})
                  </button>
                )}
                {availableDurations.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setSelectedDuration(chip)}
                    className={`dest-duration-chip ${selectedDuration === chip ? 'is-active' : ''}`}
                  >
                    <Icon name="clock" size={12} />
                    <span>{chip}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Package Cards Grid */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedPackages.map((pkg) => {
                const pkgCategory = getPackageCategory(pkg)
                const durationChip = getPackageDurationChip(pkg)
                const { amount, perUnit } = getPackageLowestPrice(pkg)
                const siblingDurations = categoryFiltered
                  .filter((other) => other.place.toLowerCase() === pkg.place.toLowerCase())
                  .sort((a, b) => a.daysCount - b.daysCount)

                return (
                  <article
                    key={pkg.id}
                    className="group flex flex-col overflow-hidden rounded-[20px] border border-[#e7e2d8] bg-white transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-[0_18px_38px_rgba(7,47,43,0.12)]"
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => onOpenPackage(pkg.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          onOpenPackage(pkg.id)
                        }
                      }}
                      className="relative h-52 overflow-hidden cursor-pointer"
                    >
                      <CatalogPhoto
                        src={pkg.image}
                        alt={pkg.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#072f2b]/80 via-[#072f2b]/15 to-transparent" />
                      <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#072f2b] shadow-sm">
                          <Icon name="clock" size={12} className="text-[#ef4934]" />
                          {durationChip}
                        </span>
                        <span className="rounded-full bg-[#072f2b]/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-xs">
                          {getDisplayCategoryLabel(pkgCategory, pkg.destinationSlug || destination.slug)}
                        </span>
                      </div>
                      <div className="absolute bottom-3.5 left-3.5 right-3.5 text-white">
                        <p className="text-[11px] font-semibold text-[#ef4934] uppercase tracking-wider">
                          {pkg.routeSummary || `${pkg.place} · ${pkg.state}`}
                        </p>
                        <h4 className="mt-0.5 font-serif text-xl font-medium leading-snug text-white">
                          {pkg.title}
                        </h4>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-xs leading-relaxed text-[#51645d] line-clamp-2">
                        {pkg.summary || pkg.overview}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-1.5">
                        {(siblingDurations.length > 1 ? siblingDurations : [pkg]).map((variantPkg) => {
                          const chip = getPackageDurationChip(variantPkg)
                          const isCurrent = variantPkg.id === pkg.id
                          return (
                            <button
                              key={variantPkg.id}
                              type="button"
                              onClick={() => onOpenPackage(variantPkg.id)}
                              className={`dest-duration-chip ${isCurrent ? 'is-active' : ''}`}
                              title={`Open ${variantPkg.title} (${chip})`}
                            >
                              {chip}
                            </button>
                          )
                        })}
                      </div>

                      <div className="mt-auto pt-4 border-t border-[#eae4d9] flex items-end justify-between gap-3">
                        <div>
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6f817c]">
                            Starting from · {perUnit}
                          </span>
                          <strong className="font-jakarta text-xl font-bold text-[#072f2b]">
                            {formatPrice(amount, currency)}
                          </strong>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenPackage(pkg.id)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#0b4941] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#ef4934]"
                        >
                          <span>View &amp; Customize</span>
                          <Icon name="arrow" size={14} />
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

function CategoryReelTile({
  reel,
  index,
  isActive,
  onActivate,
  onOpen,
}: {
  reel: InstagramReelItem
  index: number
  isActive: boolean
  onActivate: () => void
  onOpen: () => void
}) {
  const [isMuted, setIsMuted] = useState(true)

  const toggleSound = (e: React.MouseEvent) => {
    e.stopPropagation()
    onActivate()
    setIsMuted((prev) => !prev)
  }

  return (
    <article
      role="button"
      tabIndex={0}
      data-reel-index={index}
      onClick={onOpen}
      onMouseEnter={onActivate}
      onFocus={onActivate}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen()
        }
      }}
      aria-label={`Play traveler video review by ${reel.customerName}`}
      className="group relative w-[240px] sm:w-[260px] aspect-[9/14] shrink-0 cursor-pointer overflow-hidden rounded-2xl border border-[#e6dfd3] bg-[#07274d] shadow-md transition-shadow duration-300 hover:shadow-xl"
    >
      <LazyReelVideo
        videoUrl={reel.videoUrl}
        posterUrl={reel.posterUrl}
        alt={`${reel.customerName} — ${reel.place}`}
        active={isActive}
        muted={isMuted}
        className="w-full h-full object-cover"
      />

      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/40 pointer-events-none" />

      <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 z-10">
        <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-bold text-[#ef4934] border border-white/15">
          <Icon name="instagram" size={11} className="text-[#ef4934]" />
          <span>{reel.category || `Review #${index + 1}`}</span>
        </span>
        <button
          type="button"
          onClick={toggleSound}
          aria-label={isMuted ? 'Unmute video preview' : 'Mute video preview'}
          className="grid size-7 place-items-center rounded-full bg-black/65 text-white border border-white/20 hover:bg-black/85"
        >
          <Icon name={isMuted ? 'volumeX' : 'volume'} size={13} />
        </button>
      </div>

      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 grid size-12 place-items-center rounded-full bg-white/90 text-[#07274d] shadow-xl transition-transform duration-300 group-hover:scale-110 pointer-events-none">
        <Icon name="play" size={17} className="translate-x-0.5 fill-[#07274d]" />
      </div>

      <div className="absolute bottom-3 inset-x-3 z-10 text-white space-y-1 pointer-events-none">
        <div className="flex items-center justify-between gap-2">
          <strong className="text-xs font-bold line-clamp-1">{reel.customerName}</strong>
          <span className="text-[10px] font-mono text-amber-300 shrink-0">{reel.duration}</span>
        </div>
        <p className="text-[10px] font-semibold text-[#ef4934] line-clamp-1">{reel.place}</p>
        <p className="text-[11px] leading-snug text-white/90 line-clamp-2 italic">
          “{reel.reviewQuote}”
        </p>
      </div>
    </article>
  )
}

interface CategoryVideoReviewsProps {
  category: PackageCategory
  reels: InstagramReelItem[]
  onOpenReel: (reel: InstagramReelItem, index: number, filteredReels: InstagramReelItem[]) => void
  subtitle?: string
}

export function CategoryVideoReviews({
  category,
  reels,
  onOpenReel,
  subtitle,
}: CategoryVideoReviewsProps) {
  const matchingReels = reels.filter((reel) => reel.category === category)
  const sectionRef = useRef<HTMLElement | null>(null)
  const trackRef = useRef<HTMLDivElement | null>(null)
  const [isSectionVisible, setIsSectionVisible] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [navState, setNavState] = useState({ previous: false, next: false })

  useAutoHorizontalScroll({
    trackRef,
    enabled: isSectionVisible,
    itemCount: matchingReels.length,
  })

  useEffect(() => {
    setActiveIndex(0)
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: 'auto' })
    }
  }, [category])

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const observer = new IntersectionObserver(
      (entries) => {
        setIsSectionVisible(entries.some((entry) => entry.isIntersecting))
      },
      { threshold: 0.01 }
    )
    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track || matchingReels.length === 0) {
      setNavState({ previous: false, next: false })
      return
    }

    const updateNav = () => {
      const maxScroll = track.scrollWidth - track.clientWidth
      setNavState({
        previous: track.scrollLeft > 8,
        next: maxScroll > 8 && track.scrollLeft < maxScroll - 8,
      })
    }

    updateNav()
    track.addEventListener('scroll', updateNav, { passive: true })
    window.addEventListener('resize', updateNav)

    // Activate only the single most-centered reel card in the horizontal track
    const itemObserver = new IntersectionObserver(
      (entries) => {
        let bestIdx = -1
        let bestRatio = 0.55
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= bestRatio) {
            const idx = Number((entry.target as HTMLElement).dataset.reelIndex)
            if (Number.isFinite(idx)) {
              bestRatio = entry.intersectionRatio
              bestIdx = idx
            }
          }
        }
        if (bestIdx >= 0) {
          setActiveIndex(bestIdx)
        }
      },
      { root: track, threshold: [0.55, 0.75, 0.95] }
    )

    const cards = track.querySelectorAll<HTMLElement>('[data-reel-index]')
    cards.forEach((card) => itemObserver.observe(card))

    return () => {
      track.removeEventListener('scroll', updateNav)
      window.removeEventListener('resize', updateNav)
      itemObserver.disconnect()
    }
  }, [matchingReels.length, category])

  const scrollTrack = (direction: number) => {
    const track = trackRef.current
    if (!track) return
    const step = Math.max(260, Math.round(track.clientWidth * 0.75))
    track.scrollBy({ left: direction * step, behavior: 'smooth' })
  }

  return (
    <section
      ref={sectionRef}
      id="category-video-reviews"
      className="shell mb-16 scroll-mt-28"
      aria-labelledby="category-reels-heading"
    >
      <div className="rounded-[28px] border border-[#e6dfd3] bg-white p-6 sm:p-8 shadow-[0_14px_38px_rgba(7,39,77,0.06)]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#efe9de]">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e9f3ef] border border-[#0b4941]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0b4941]">
              <Icon name="instagram" size={13} />
              <span>Real Guest Stories</span>
            </span>
            <h2
              id="category-reels-heading"
              className="mt-2 font-serif text-2xl sm:text-3xl font-normal text-[#07274d]"
            >
              Traveler Video Reviews · {category}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#51645d]">
              {subtitle ||
                `Verified ${category.toLowerCase()} journeys shared on @crazytourstravels. Click any video to watch with sound.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <a
              href="https://www.instagram.com/crazytourstravels/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#0e4d92] px-4 py-2 text-xs font-bold text-white hover:bg-[#07274d] transition-colors"
            >
              <Icon name="instagram" size={14} />
              <span>@crazytourstravels</span>
            </a>
            <a
              href="https://www.instagram.com/crazy_traveller_11/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[#0e4d92] bg-white px-4 py-2 text-xs font-bold text-[#0e4d92] hover:bg-white hover:border-[#07274d] transition-colors"
            >
              <Icon name="instagram" size={14} />
              <span>@crazy_traveller_11</span>
            </a>
          </div>
        </div>

        {matchingReels.length > 0 ? (
          <div className="social-track-wrap mt-6">
            {navState.previous && (
              <button
                type="button"
                onClick={() => scrollTrack(-1)}
                className="social-edge-arrow social-edge-arrow-left hidden sm:grid"
                aria-label="Previous video review"
              >
                <Icon name="chevron" size={20} className="rotate-180" />
              </button>
            )}
            <div ref={trackRef} className="social-track pb-2">
              {matchingReels.map((reel, idx) => (
                <div key={reel.id || idx} className="snap-start shrink-0">
                  <CategoryReelTile
                    reel={reel}
                    index={idx}
                    isActive={isSectionVisible && activeIndex === idx}
                    onActivate={() => setActiveIndex(idx)}
                    onOpen={() => onOpenReel(reel, idx, matchingReels)}
                  />
                </div>
              ))}
            </div>
            {navState.next && (
              <button
                type="button"
                onClick={() => scrollTrack(1)}
                className="social-edge-arrow social-edge-arrow-right hidden sm:grid"
                aria-label="Next video review"
              >
                <Icon name="chevron" size={20} />
              </button>
            )}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-[#ddd5c7] bg-white p-6 text-center text-xs text-[#51645d]">
            No traveler video reviews tagged under <strong>{category}</strong> yet. Check back soon or explore our other guest stories on Instagram.
          </div>
        )}
      </div>
    </section>
  )
}
