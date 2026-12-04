import React, { useRef, useState } from 'react'
import { CatalogPhotoCarousel } from '../components/CatalogPhotoCarousel'
import { PhotoGalleryModal } from '../components/PhotoGalleryModal'
import { catalogPhotoUrls } from '../data/catalogPhotos'
import { Currency, PackageCategory, PackageItem, RouteName, TravelSearch } from '../types/travel'
import { Icon } from '../components/Icon'
import { GoogleVerifiedBadge } from '../components/GoogleVerifiedBadge'
import {
  comparePackagesByDuration,
  getDisplayCategoryLabel,
  getPackageCategory,
  getPackageDurationChip,
  getPackageLowestPrice,
} from '../components/PackageCategoryCards'
import { formatPrice } from '../data/travelData'
import { dataStore, useDynamicStore } from '../services/dataStore'
import { dateLabel } from '../components/TravelDatePicker'

interface PackagesPageProps {
  packages?: PackageItem[]
  search?: TravelSearch
  initialCategory?: 'All' | PackageCategory
  navigate: (route: RouteName) => void
  onBook: (title: string, price: number, packageId: string, customAdults?: number) => void
  saved: string[]
  onToggleSave: (id: string) => void
  currency: Currency
}

const PRESET_GUEST_OPTIONS = new Set(['All', '2', '4', '6', '10', '12', '12+'])

const CATEGORY_FILTERS: readonly ('All' | PackageCategory)[] = [
  'All',
  'Couple',
  'Family',
  'Bachelors',
  'Adventure',
]

export function PackagesPage({
  packages,
  search,
  initialCategory = 'All',
  navigate,
  onBook,
  saved,
  onToggleSave,
  currency,
}: PackagesPageProps) {
  const store = useDynamicStore()
  const catalog = packages ?? store.packages
  const [selectedCategory, setSelectedCategory] = useState<'All' | PackageCategory>(initialCategory)
  const [selectedDuration, setSelectedDuration] = useState<string>('All')
  const [searchQuery, setSearchQuery] = useState(search?.destination ?? '')
  const [selectedGuests, setSelectedGuests] = useState<string>(
    search?.guests || (search?.adults ? String(search.adults) : 'All'),
  )
  const [isCustomGuests, setIsCustomGuests] = useState<boolean>(() => {
    const initial = search?.guests || (search?.adults ? String(search.adults) : 'All')
    return Boolean(initial) && !PRESET_GUEST_OPTIONS.has(initial)
  })
  const [customGuestsInput, setCustomGuestsInput] = useState<string>(() => {
    const initial = search?.guests || (search?.adults ? String(search.adults) : '')
    return initial && !PRESET_GUEST_OPTIONS.has(initial) ? initial.replace(/[^\d]/g, '') || '8' : '8'
  })
  const [backendFiltered, setBackendFiltered] = useState<PackageItem[] | null>(null)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const searchBoxRef = useRef<HTMLDivElement>(null)
  const [galleryModal, setGalleryModal] = useState<{ title: string; photos: string[] } | null>(null)

  React.useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const destinationOptions = React.useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>()
    const normalizeLabel = (raw: string) => {
      const lower = raw.toLowerCase()
      if (lower.includes('kerala') || lower.includes('munnar') || lower.includes('alleppey')) return 'Kerala'
      if (lower.includes('kashmir') || lower.includes('srinagar') || lower.includes('gulmarg')) return 'Kashmir'
      if (lower.includes('manali')) return 'Manali'
      if (lower.includes('kasol')) return 'Kasol'
      if (lower.includes('shimla')) return 'Shimla'
      return raw.split(',')[0].split('&')[0].trim()
    }
    for (const d of store.destinations) {
      const label = normalizeLabel(d.city)
      if (label && !counts.has(label.toLowerCase())) {
        counts.set(label.toLowerCase(), { label, count: 0 })
      }
    }
    for (const pkg of catalog) {
      const label = normalizeLabel(pkg.place || pkg.state)
      if (!label) continue
      const key = label.toLowerCase()
      const existing = counts.get(key)
      if (existing) {
        existing.count += 1
      } else {
        counts.set(key, { label, count: 1 })
      }
    }
    return Array.from(counts.values())
  }, [catalog, store.destinations])

  const isExactDestination = destinationOptions.some(
    (opt) => opt.label.toLowerCase() === searchQuery.trim().toLowerCase(),
  )
  const filteredDestinationOptions =
    isExactDestination || !searchQuery.trim()
      ? destinationOptions
      : destinationOptions.filter((opt) =>
          opt.label.toLowerCase().includes(searchQuery.trim().toLowerCase()),
        )

  React.useEffect(() => {
    setSelectedCategory(initialCategory)
  }, [initialCategory])

  React.useEffect(() => {
    if (!search) return
    setSearchQuery(search.destination ?? '')
    const nextGuests = search.guests || (search.adults ? String(search.adults) : 'All')
    setSelectedGuests(nextGuests)
    if (!PRESET_GUEST_OPTIONS.has(nextGuests)) {
      setIsCustomGuests(true)
      setCustomGuestsInput(nextGuests.replace(/[^\d]/g, '') || '8')
    } else {
      setIsCustomGuests(false)
    }
  }, [search])

  React.useEffect(() => {
    const trimmedDest = searchQuery.trim()
    const hasFilter =
      Boolean(trimmedDest) ||
      selectedCategory !== 'All' ||
      selectedDuration !== 'All' ||
      selectedGuests !== 'All'

    if (!hasFilter) {
      setBackendFiltered(null)
      return
    }

    let cancelled = false
    const timer = window.setTimeout(() => {
      void dataStore
        .searchPackages({
          destination: trimmedDest || undefined,
          guests: selectedGuests === 'All' ? undefined : selectedGuests,
          category: selectedCategory === 'All' ? undefined : selectedCategory,
          duration: selectedDuration === 'All' ? undefined : selectedDuration,
        })
        .then((items) => {
          if (!cancelled) {
            setBackendFiltered(items)
          }
        })
        .catch(() => {
          if (!cancelled) {
            setBackendFiltered(null)
          }
        })
    }, 120)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [searchQuery, selectedCategory, selectedDuration, selectedGuests])

  const filtered = (
    backendFiltered ??
    catalog.filter((pkg) => {
      const pkgCategory = getPackageCategory(pkg)
      const matchesCategory =
        selectedCategory === 'All' || pkgCategory === selectedCategory
      const matchesDuration =
        selectedDuration === 'All'
          ? true
          : selectedDuration === 'short'
          ? pkg.daysCount <= 5
          : selectedDuration === 'medium'
          ? pkg.daysCount >= 6 && pkg.daysCount <= 7
          : pkg.daysCount >= 8

      const query = searchQuery.toLowerCase()
      const matchesSearch =
        !query ||
        pkg.title.toLowerCase().includes(query) ||
        pkg.place.toLowerCase().includes(query) ||
        pkg.state.toLowerCase().includes(query) ||
        (pkg.routeSummary?.toLowerCase().includes(query) ?? false)

      return matchesCategory && matchesDuration && matchesSearch
    })
  )
    .slice()
    .sort(comparePackagesByDuration)

  return (
    <main className="pb-24 pt-6 bg-white">
      {/* Header Banner */}
      <section className="shell-wide mb-12">
        <div className="bg-gradient-to-r from-[#072f2b] to-[#0b4941] rounded-3xl p-8 sm:p-14 text-white relative overflow-hidden shadow-xl">
          <div className="max-w-2xl relative z-10">
            <span className="text-[#ef4934] font-bold text-xs uppercase tracking-widest flex items-center gap-2 mb-3">
              <Icon name="flight" size={16} /> Handcrafted Tour Packages
            </span>
            <h1 className="text-3xl sm:text-5xl font-serif text-white font-normal mb-4">
              Explore India, exactly as it was meant to be seen.
            </h1>
            <p className="text-[#dce9e6] text-sm sm:text-base leading-relaxed">
              Every itinerary includes handpicked verified stays, private air-conditioned vehicles, dedicated local guides, and 24/7 on-trip concierge assistance.
            </p>
          </div>
          <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-20 pointer-events-none flex items-center justify-center">
            <Icon name="compass" size={320} />
          </div>
        </div>
      </section>

      {/* Filter and Search Bar */}
      <section className="shell mb-10">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-[#e6dfd3] flex flex-col md:flex-row gap-4 items-center justify-between">
          {/* Searchable Destination Dropdown */}
          <div ref={searchBoxRef} className="w-full md:w-80 relative">
            <Icon name="search" size={18} className="absolute left-3.5 top-3 text-gray-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setDropdownOpen(true)}
              onClick={() => setDropdownOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setDropdownOpen(false)
              }}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setDropdownOpen(true)
              }}
              placeholder="Search or select destination..."
              aria-label="Search or select destination"
              aria-expanded={dropdownOpen}
              aria-haspopup="listbox"
              className="w-full pl-10 pr-14 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:border-[#ef4934]"
            />
            <div className="absolute right-2.5 top-2 flex items-center gap-1">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('')
                    setDropdownOpen(true)
                  }}
                  aria-label="Clear destination search"
                  className="grid size-6 place-items-center rounded-full text-gray-400 hover:bg-white hover:text-[#ef4934]"
                >
                  <Icon name="x" size={14} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setDropdownOpen((open) => !open)}
                aria-label="Toggle destinations list"
                className="grid size-6 place-items-center rounded-full text-gray-500 hover:bg-white hover:text-[#07274d]"
              >
                <Icon
                  name="chevron"
                  size={15}
                  className={`transition-transform duration-200 ${dropdownOpen ? '-rotate-90' : 'rotate-90'}`}
                />
              </button>
            </div>

            {dropdownOpen && (
              <div
                role="listbox"
                aria-label="Available destinations"
                className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-72 overflow-y-auto rounded-2xl border border-[#e6dfd3] bg-white p-1.5 shadow-xl"
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={searchQuery === ''}
                  onClick={() => {
                    setSearchQuery('')
                    setDropdownOpen(false)
                  }}
                  className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                    searchQuery === ''
                      ? 'bg-[#0b4941] text-white'
                      : 'bg-white text-[#173631] hover:bg-white hover:text-[#ef4934]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon name="compass" size={14} />
                    All Destinations
                  </span>
                  <span className="text-[11px] opacity-80">{catalog.length} packages</span>
                </button>
                {filteredDestinationOptions.map((opt) => {
                  const isSelected = searchQuery.trim().toLowerCase() === opt.label.toLowerCase()
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        setSearchQuery(opt.label)
                        setDropdownOpen(false)
                      }}
                      className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        isSelected
                          ? 'bg-[#0b4941] text-white'
                          : 'bg-white text-[#173631] hover:bg-white hover:text-[#ef4934]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Icon name="pin" size={14} className={isSelected ? 'text-white' : 'text-[#ef4934]'} />
                        {opt.label}
                      </span>
                      <span className="text-[11px] opacity-75">
                        {opt.count} {opt.count === 1 ? 'package' : 'packages'}
                      </span>
                    </button>
                  )
                })}
                {filteredDestinationOptions.length === 0 && (
                  <p className="px-3 py-2 text-xs text-gray-500">
                    Filtering packages matching "{searchQuery}"
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Category Filters (hide categories with 0 packages) */}
          <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
            {CATEGORY_FILTERS.filter(
              (cat) => cat === 'All' || catalog.some((pkg) => getPackageCategory(pkg) === cat),
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  selectedCategory === cat
                    ? 'bg-[#0b4941] text-white shadow-xs'
                    : 'bg-white border border-gray-200 text-[#465c55] hover:bg-white hover:border-[#0b4941]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Guests & Duration Selectors */}
          <div className="w-full md:w-auto flex flex-wrap items-center gap-3 text-xs font-semibold text-gray-600">
            <div className="flex items-center gap-1.5">
              <span>Persons:</span>
              {isCustomGuests ? (
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#0b4941] bg-white px-2.5 py-1">
                  <input
                    type="number"
                    min={1}
                    max={99}
                    inputMode="numeric"
                    aria-label="Custom number of persons"
                    value={customGuestsInput}
                    onChange={(e) => {
                      const raw = e.target.value
                      setCustomGuestsInput(raw)
                      const num = Number.parseInt(raw, 10)
                      if (Number.isFinite(num) && num >= 1) {
                        setSelectedGuests(String(Math.min(99, num)))
                      }
                    }}
                    className="w-14 bg-transparent text-xs font-semibold text-[#072f2b] focus:outline-none"
                  />
                  <span className="text-[11px] font-medium text-gray-500">persons</span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomGuests(false)
                      setSelectedGuests('All')
                    }}
                    aria-label="Back to preset group sizes"
                    title="Reset group size"
                    className="grid size-5 place-items-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-[#ef4934]"
                  >
                    <Icon name="x" size={12} />
                  </button>
                </div>
              ) : (
                <select
                  aria-label="Number of persons"
                  value={selectedGuests}
                  onChange={(e) => {
                    const val = e.target.value
                    if (val === 'custom') {
                      setIsCustomGuests(true)
                      const num = Math.max(1, Math.min(99, Number.parseInt(customGuestsInput, 10) || 8))
                      setCustomGuestsInput(String(num))
                      setSelectedGuests(String(num))
                      return
                    }
                    setIsCustomGuests(false)
                    setSelectedGuests(val)
                  }}
                  className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs focus:outline-none bg-white font-medium"
                >
                  <option value="All">All Group Sizes</option>
                  <option value="2">2 Persons</option>
                  <option value="4">4 Persons</option>
                  <option value="6">6 Persons</option>
                  <option value="10">10 Persons</option>
                  <option value="12">12 Persons</option>
                  <option value="12+">12+ Persons</option>
                  <option value="custom">Custom (Enter Persons)</option>
                </select>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <span>Duration:</span>
              <select
                aria-label="Package duration"
                value={selectedDuration}
                onChange={(e) => setSelectedDuration(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs focus:outline-none bg-white font-medium"
              >
                <option value="All">All Durations</option>
                <option value="short">Short (3–5 Days)</option>
                <option value="medium">Medium (6–7 Days)</option>
                <option value="long">Extended (8+ Days)</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Packages Grid */}
      <section className="shell">
        {(search || selectedGuests !== 'All') && (
          <p className="mb-4 text-sm text-[#355148]">
            {selectedGuests !== 'All'
              ? `${selectedGuests} persons`
              : `${search?.adults ?? 2} adults${(search?.children ?? 0) > 0 ? ` and ${search?.children} children` : ''}`}
            {search?.departure ? ` · ${dateLabel(search.departure)}` : ''}
            {' · Showing matching group & destination packages.'}
          </p>
        )}
        <div className="flex items-center justify-between mb-6">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">
            Showing {filtered.length} curated {filtered.length === 1 ? 'journey' : 'journeys'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All')
              setSelectedDuration('All')
              setSearchQuery('')
              setIsCustomGuests(false)
              setSelectedGuests('All')
              setBackendFiltered(null)
            }}
            className="text-xs text-[#b33326] font-semibold hover:underline"
          >
            Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.length === 0 && <p role="status">No journeys match these filters.</p>}
          {filtered.map((pkg) => {
            const category = getPackageCategory(pkg)
            const durationChip = getPackageDurationChip(pkg)
            const { amount, perUnit } = getPackageLowestPrice(pkg)
            return (
              <article
                key={pkg.id}
                className="bg-white rounded-3xl overflow-hidden border border-[#e6dfd3] shadow-sm hover:shadow-xl transition-all flex flex-col justify-between group"
              >
                <div>
                  {/* Package Image Carousel & Badges */}
                  <div className="relative h-64 overflow-hidden">
                    <CatalogPhotoCarousel
                      card
                      title={pkg.title}
                      cover={pkg.image}
                      gallery={pkg.gallery}
                      className="h-64"
                      frameClassName="h-64"
                      onViewAll={() => setGalleryModal({ title: pkg.title, photos: catalogPhotoUrls(pkg.image, pkg.gallery) })}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20 pointer-events-none" />
                    <div className="absolute left-4 right-16 top-4 flex flex-wrap gap-2 pointer-events-none z-10">
                      <span className="px-3 py-1 rounded-full bg-white/95 backdrop-blur-xs text-[#072f2b] text-[11px] font-bold">
                        {durationChip} · {pkg.duration}
                      </span>
                      {pkg.discount && (
                        <span className="px-2.5 py-1 rounded-full bg-[#bf392a] text-white text-[11px] font-bold">
                          {pkg.discount}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleSave(pkg.id)}
                      className={`absolute right-4 top-4 z-20 grid size-10 place-items-center rounded-full backdrop-blur-xs transition-colors ${
                        saved.includes(pkg.id)
                          ? 'bg-[#bf392a] text-white'
                          : 'bg-white/80 hover:bg-white text-gray-700'
                      }`}
                      aria-label={`Save ${pkg.title}`}
                      aria-pressed={saved.includes(pkg.id)}
                    >
                      <Icon name="heart" size={17} className={saved.includes(pkg.id) ? 'fill-current' : ''} />
                    </button>
                    <div className="absolute bottom-11 left-4 right-4 text-white pointer-events-none z-10">
                      <span className="text-xs text-[#ef4934] font-semibold uppercase tracking-wider block">
                        {pkg.routeSummary || `${pkg.place} · ${pkg.state}`}
                      </span>
                      <h3 className="text-lg font-bold font-serif leading-snug">{pkg.title}</h3>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-6 space-y-4">
                    <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                      {pkg.summary || pkg.overview}
                    </p>

                    <div className="space-y-1.5 pt-2 border-t border-gray-100">
                      {pkg.highlights.slice(0, 2).map((h, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs text-gray-700">
                          <Icon name="check" size={14} className="text-[#ef4934] flex-none mt-0.5" />
                          <span className="line-clamp-1">{h}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100">
                      <GoogleVerifiedBadge
                        rating={pkg.googleRating}
                        reviewsCount={pkg.googleReviewsCount}
                        mapsUrl={pkg.googleMapsUrl}
                        size="sm"
                      />
                      <span className="bg-[#0b4941]/10 text-[#0b4941] px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase tracking-wider">
                        {getDisplayCategoryLabel(category, pkg.destinationSlug)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Price & Action Footer */}
                <div className="p-6 pt-4 border-t border-gray-100 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-gray-500 block uppercase font-bold">
                      From · {perUnit}
                    </span>
                    <div className="flex items-baseline gap-2">
                      <strong className="text-xl font-bold text-[#0b4941]">
                        {formatPrice(amount, currency)}
                      </strong>
                      {(() => {
                        const compareNum = Number(pkg.originalPrice?.replace(/[^\d.]/g, '') || 0)
                        if (!compareNum || compareNum <= amount) return null
                        return (
                          <span className="text-xs text-gray-600 line-through">
                            {formatPrice(compareNum, currency)}
                          </span>
                        )
                      })()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`package/${pkg.id}` as RouteName)}
                      className="px-3.5 py-2 rounded-xl border border-[#0b4941] text-[#0b4941] hover:bg-[#0b4941] hover:text-white text-xs font-bold transition-all"
                    >
                      Itinerary
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const activeGuestCount =
                          selectedGuests === 'All'
                            ? undefined
                            : selectedGuests === '12+'
                              ? 13
                              : Math.min(99, Number.parseInt(selectedGuests, 10) || 2)
                        onBook(pkg.title, amount, pkg.id, activeGuestCount)
                      }}
                      className="px-4 py-2 rounded-xl bg-[#bf392a] hover:bg-[#a82e22] text-white text-xs font-bold transition-all shadow-md shadow-[#ef4934]/30"
                    >
                      Book
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>
      {galleryModal && (
        <PhotoGalleryModal
          title={galleryModal.title}
          photos={galleryModal.photos}
          onClose={() => setGalleryModal(null)}
        />
      )}
    </main>
  )
}
