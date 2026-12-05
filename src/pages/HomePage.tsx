import React, { type CSSProperties, FormEvent, useEffect, useRef, useState } from 'react'
import { CatalogPhoto } from '../components/CatalogPhoto'
import { DeferredHeroVideo } from '../components/DeferredHeroVideo'
import { CatalogPhotoCarousel } from '../components/CatalogPhotoCarousel'
import { PhotoGalleryModal } from '../components/PhotoGalleryModal'
import { catalogPhotoUrls } from '../data/catalogPhotos'
import { CustomizationGroupCard, type CustomizationGroupCardData } from '../components/CustomizationGroupCard'
import { heroVideoConfig } from '../data/destinationVideos'
import { Currency, DestinationItem, InstagramReelItem, PackageCategory, PackageItem, RouteName, TravelSearch } from '../types/travel'
import { Icon } from '../components/Icon'
import { LazyReelVideo } from '../components/LazyReelVideo'
import { useAutoHorizontalScroll } from '../hooks/useAutoHorizontalScroll'
import { CrazyToursLogo } from '../components/CrazyToursLogo'
import { HotelComingSoonShowcase } from '../components/HotelComingSoonShowcase'
import { resolveDestinationCardImage } from '../data/destinationMedia'
import { comparePackagesByDuration, getPackageLowestPrice } from '../components/PackageCategoryCards'
import { today } from '../components/TravelDatePicker'
import { GoogleVerifiedBadge } from '../components/GoogleVerifiedBadge'
import { defaultStorefrontConfig, useDynamicStore } from '../services/dataStore'
import {
  directoryGroups,
  faqs,
  formatPrice,
  heroSlides,
  allPackages,
} from '../data/travelData'

interface HomePageProps {
  navigate: (route: RouteName) => void
  onSearch: (criteria: TravelSearch) => void
  onSearchVisibilityChange: (visible: boolean) => void
  onCustomize: (category?: PackageCategory) => void
  saved: string[]
  onToggleSave: (city: string) => void
  onBook: (title: string, price: number) => void
  currency: Currency
  onToast: (msg: string) => void
  onOpenStory: (story: any, index?: number) => void
}

function HomePackageCard({ trip, currency, navigate, onViewAll }: {
  trip: PackageItem
  currency: Currency
  navigate: HomePageProps['navigate']
  onViewAll: (title: string, photos: string[]) => void
}) {
  const photos = catalogPhotoUrls(trip.image, trip.gallery)
  const { amount, perUnit } = getPackageLowestPrice(trip)
  return (
    <article className="package-card">
      <div className="package-image">
        <CatalogPhotoCarousel
          card
          title={trip.title}
          cover={trip.image}
          gallery={trip.gallery}
          className="h-full"
          frameClassName="h-full"
          onViewAll={() => onViewAll(trip.title, photos)}
        />
        <span className="z-20 pointer-events-none">{trip.duration}</span>
      </div>
      <div className="package-body">
        <p>{trip.place}</p>
        <h3>{trip.title}</h3>
        <div className="package-meta">
          <span>{trip.theme}</span>
          {trip.reviewCount > 0 && trip.rating > 0 && <span>{trip.rating} ★ ({trip.reviewCount})</span>}
        </div>
        <div className="package-price">
          <span>From <strong>{formatPrice(amount, currency)}</strong> · {perUnit}</span>
          <button type="button" onClick={() => navigate(`package/${trip.id}`)} aria-label={`View ${trip.title}`}>
            <Icon name="arrow" size={18} />
          </button>
        </div>
      </div>
    </article>
  )
}

function ReelVideoCard({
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
  onOpen: (reel: InstagramReelItem, index: number) => void
}) {
  const [isCardMuted, setIsCardMuted] = useState(true)

  const toggleSound = () => {
    onActivate()
    setIsCardMuted((prev) => !prev)
  }

  return (
    <article
      data-social-reel-index={index}
      onMouseEnter={onActivate}
      onFocus={onActivate}
      className="social-card relative cursor-pointer group rounded-2xl overflow-hidden shadow-md hover:shadow-2xl transition-shadow duration-300 border border-white/10 select-none shrink-0"
    >
      <LazyReelVideo
        videoUrl={reel.videoUrl}
        posterUrl={reel.posterUrl}
        alt={`${reel.customerName} — ${reel.place}`}
        active={isActive}
        muted={isCardMuted}
        className="w-full h-full object-cover"
      />

      {/* Dark gradient overlay for readability */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/45 pointer-events-none" />

      {/* Top Bar on Card */}
      <div className="pointer-events-none absolute top-3 inset-x-3 flex items-center justify-between z-20">
        <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-amber-300 text-[10px] font-bold border border-white/15">
          <Icon name="instagram" size={11} className="text-[#ef4934]" />
          <span>{Number(reel.rating).toFixed(1)}</span>
          <span className="text-white/70">★ Review</span>
        </span>

        <button
          type="button"
          onClick={toggleSound}
          aria-label={isCardMuted ? 'Unmute preview' : 'Mute preview'}
          className="pointer-events-auto w-7 h-7 rounded-full bg-black/60 hover:bg-black/90 backdrop-blur-md text-white flex items-center justify-center transition-transform hover:scale-110 border border-white/20"
        >
          <Icon name={isCardMuted ? 'volumeX' : 'volume'} size={13} />
        </button>
      </div>

      {/* Center Play Button indicator on Hover */}
      <button type="button" aria-label={'Play ' + reel.title} onClick={() => onOpen(reel, index)}
        className="absolute inset-0 z-10 grid place-items-center focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white">
        <span className="grid size-12 place-items-center rounded-full bg-white/85 text-[#072f2b] shadow-xl group-hover:bg-white">
          <Icon name="play" size={17} className="translate-x-0.5 fill-[#072f2b]" />
        </span>
      </button>

      {/* Bottom Information */}
      <div className="pointer-events-none absolute bottom-3 inset-x-3 z-20 text-white space-y-1">
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-bold tracking-tight text-white line-clamp-1 drop-shadow-sm">
            {reel.customerName}
          </p>
          <span className="text-[9px] uppercase tracking-wider font-semibold text-amber-300/80 font-mono">
            {reel.duration}
          </span>
        </div>
        <p className="text-[10px] text-amber-200 line-clamp-1 font-medium">
          📍 {reel.place}
        </p>
        <p className="text-[10px] text-white/85 line-clamp-2 leading-tight italic">
          “{reel.reviewQuote}”
        </p>
        <div className="pt-1.5 flex items-center justify-between border-t border-white/15">
          <span className="text-[10px] font-semibold text-emerald-400 flex items-center gap-1">
            Guest review
          </span>
          <a
            href={reel.instagramUrl || 'https://www.instagram.com/crazytourstravels/'}
            target="_blank"
            rel="noopener noreferrer"
            className="pointer-events-auto text-[10px] text-[#ef4934] hover:text-white flex items-center gap-1 font-semibold"
            title="Open on Instagram"
          >
            <span>Instagram</span>
            <Icon name="arrow" size={10} className="-rotate-45" />
          </a>
        </div>
      </div>
    </article>
  )
}

interface DestinationCardTheme {
  capsuleImage?: string
  fontFamily: string
  titleClass: string
  textColor: string
  skyGradient?: string
  textShadow?: string
  variant: 'alpine' | 'valley' | 'heritage' | 'royal' | 'coastal'
}

const DESTINATION_THEMES_BY_SLUG: Record<string, DestinationCardTheme> = {
  manali: {
    capsuleImage: '/catalog-photos/High_quality/Manali/3.avif',
    fontFamily: "'Oswald', sans-serif",
    titleClass: 'text-[38px] font-bold uppercase tracking-[0.04em] leading-none',
    textColor: '#ffffff',
    skyGradient: 'linear-gradient(180deg, rgba(11, 29, 54, 0.86) 0%, rgba(11, 29, 54, 0.48) 28%, rgba(11, 29, 54, 0) 56%)',
    textShadow: '0 2px 10px rgba(5, 19, 36, 0.5)',
    variant: 'alpine',
  },
  kasol: {
    capsuleImage: '/catalog-photos/destinations/kasol-capsule.jpg',
    fontFamily: "'Oswald', sans-serif",
    titleClass: 'text-[36px] font-bold uppercase tracking-[0.04em] leading-none',
    textColor: '#ffffff',
    skyGradient: 'linear-gradient(180deg, rgba(12, 24, 34, 0.82) 0%, rgba(12, 24, 34, 0.42) 28%, rgba(12, 24, 34, 0) 54%)',
    textShadow: '0 2px 10px rgba(5, 19, 36, 0.48)',
    variant: 'alpine',
  },
  shimla: {
    capsuleImage: '/catalog-photos/destinations/shimla-capsule.jpg',
    fontFamily: "'Cinzel', serif",
    titleClass: 'text-[34px] font-bold tracking-[0.05em] leading-[1.04]',
    textColor: '#ffffff',
    skyGradient: 'linear-gradient(180deg, rgba(7, 47, 43, 0.86) 0%, rgba(7, 47, 43, 0.48) 28%, rgba(7, 47, 43, 0) 56%)',
    textShadow: '0 2px 10px rgba(5, 34, 30, 0.5)',
    variant: 'heritage',
  },
  kashmir: {
    capsuleImage: '/catalog-photos/dal-lake.jpg',
    fontFamily: "'Cinzel', serif",
    titleClass: 'text-[34px] font-bold uppercase tracking-[0.05em] leading-[1.04]',
    textColor: '#ffffff',
    skyGradient: 'linear-gradient(180deg, rgba(11, 37, 69, 0.86) 0%, rgba(11, 37, 69, 0.48) 28%, rgba(11, 37, 69, 0) 56%)',
    textShadow: '0 2px 10px rgba(7, 24, 48, 0.48)',
    variant: 'heritage',
  },
  kerala: {
    capsuleImage: '/catalog-photos/kerala-houseboat.jpg',
    fontFamily: "'Cinzel', serif",
    titleClass: 'text-[34px] font-bold uppercase tracking-[0.05em] leading-[1.04]',
    textColor: '#ffffff',
    skyGradient: 'linear-gradient(180deg, rgba(6, 56, 44, 0.86) 0%, rgba(6, 56, 44, 0.48) 28%, rgba(6, 56, 44, 0) 56%)',
    textShadow: '0 2px 10px rgba(4, 39, 31, 0.48)',
    variant: 'heritage',
  },
}

const FALLBACK_DESTINATION_THEMES: readonly DestinationCardTheme[] = [
  {
    fontFamily: "'Oswald', sans-serif",
    titleClass: 'text-[34px] font-bold uppercase tracking-[0.04em] leading-none',
    textColor: '#ffffff',
    skyGradient: 'linear-gradient(180deg, rgba(15, 23, 42, 0.86) 0%, rgba(15, 23, 42, 0.48) 28%, rgba(15, 23, 42, 0) 56%)',
    textShadow: '0 2px 10px rgba(7, 16, 32, 0.5)',
    variant: 'alpine',
  },
  {
    fontFamily: "'Oswald', sans-serif",
    titleClass: 'text-[34px] font-bold uppercase tracking-[0.04em] leading-none',
    textColor: '#ffffff',
    skyGradient: 'linear-gradient(180deg, rgba(17, 24, 39, 0.86) 0%, rgba(17, 24, 39, 0.48) 28%, rgba(17, 24, 39, 0) 56%)',
    textShadow: '0 2px 10px rgba(0, 0, 0, 0.5)',
    variant: 'alpine',
  },
  {
    fontFamily: "'Cinzel', serif",
    titleClass: 'text-[30px] font-bold tracking-[0.05em] leading-[1.06]',
    textColor: '#ffffff',
    skyGradient: 'linear-gradient(180deg, rgba(7, 47, 43, 0.86) 0%, rgba(7, 47, 43, 0.48) 28%, rgba(7, 47, 43, 0) 56%)',
    textShadow: '0 2px 10px rgba(5, 28, 25, 0.5)',
    variant: 'heritage',
  },
]

function DestinationWordmark({
  slug,
  label,
  theme,
}: {
  slug: string
  label: string
  theme: DestinationCardTheme
}) {
  const filterId = `wordmark-shadow-${slug.replace(/[^a-z0-9]/gi, '')}`
  const displayLabel = theme.variant === 'alpine' || theme.variant === 'heritage' ? label.toUpperCase() : label

  return (
    <div className="flex flex-col items-center justify-center select-none">
      <svg
        width="186"
        height="58"
        viewBox="0 0 200 62"
        className="w-full max-w-[186px] h-auto overflow-visible"
        role="img"
        aria-label={label}
      >
        {theme.textShadow && (
          <defs>
            <filter id={filterId} x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#051324" floodOpacity="0.45" />
            </filter>
          </defs>
        )}

        {/* Top subtle vector accent matching the destination's character */}
        {theme.variant === 'alpine' && (
          <path
            d="M74 11 L87 3 L96 9 L104 2 L114 9 L126 11"
            fill="none"
            stroke={theme.textColor}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.72"
          />
        )}
        {theme.variant === 'royal' && (
          <g opacity="0.82" fill={theme.textColor}>
            <circle cx="90" cy="8" r="1.6" />
            <polygon points="100,3 103.5,8 100,12 96.5,8" />
            <circle cx="110" cy="8" r="1.6" />
          </g>
        )}
        {theme.variant === 'heritage' && (
          <g opacity="0.72" stroke={theme.textColor} fill="none">
            <line x1="62" y1="8" x2="92" y2="8" strokeWidth="1.2" strokeLinecap="round" />
            <polygon points="100,4 104,8 100,12 96,8" fill={theme.textColor} stroke="none" />
            <line x1="108" y1="8" x2="138" y2="8" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        )}

        <text
          x="100"
          y={theme.variant === 'valley' || theme.variant === 'royal' ? '40' : '44'}
          textAnchor="middle"
          fill={theme.textColor}
          filter={theme.textShadow ? `url(#${filterId})` : undefined}
          style={{
            fontFamily: theme.fontFamily,
            fontSize:
              theme.variant === 'coastal'
                ? '40px'
                : theme.variant === 'alpine' || theme.variant === 'valley' || theme.variant === 'royal'
                  ? '36px'
                  : '30px',
            fontWeight: theme.variant === 'valley' || theme.variant === 'royal' ? 400 : 700,
            letterSpacing:
              theme.variant === 'alpine'
                ? '0.04em'
                : theme.variant === 'heritage'
                  ? '0.06em'
                  : '0.015em',
          }}
        >
          {displayLabel}
        </text>

        {/* Bottom subtle vector swash / rule */}
        {theme.variant === 'valley' && (
          <path
            d="M54 50 Q 82 56, 100 50 T 146 50"
            fill="none"
            stroke={theme.textColor}
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.82"
            filter={theme.textShadow ? `url(#${filterId})` : undefined}
          />
        )}
        {theme.variant === 'coastal' && (
          <path
            d="M62 52 Q 81 47, 100 52 T 138 52"
            fill="none"
            stroke={theme.textColor}
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.78"
            filter={theme.textShadow ? `url(#${filterId})` : undefined}
          />
        )}
        {(theme.variant === 'alpine' || theme.variant === 'royal') && (
          <line
            x1="68"
            y1="52"
            x2="132"
            y2="52"
            stroke={theme.textColor}
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.65"
          />
        )}
        {theme.variant === 'heritage' && (
          <line
            x1="72"
            y1="52"
            x2="128"
            y2="52"
            stroke={theme.textColor}
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.65"
          />
        )}
      </svg>
    </div>
  )
}

function getDestinationTheme(slug: string, index: number): DestinationCardTheme {
  const key = slug.toLowerCase().trim()
  return (
    DESTINATION_THEMES_BY_SLUG[key] ??
    FALLBACK_DESTINATION_THEMES[index % FALLBACK_DESTINATION_THEMES.length]
  )
}

function getPrimaryDestinationLabel(city: string): string {
  const cleaned = city.trim()
  const ampIndex = cleaned.indexOf('&')
  return ampIndex > 0 ? cleaned.slice(0, ampIndex).trim() : cleaned
}

export function HomePage({
  navigate,
  onSearch,
  onSearchVisibilityChange,
  onCustomize,
  saved,
  onToggleSave,
  onBook,
  currency,
  onToast,
  onOpenStory,
}: HomePageProps) {
  const store = useDynamicStore()
  const searchForm = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (!searchForm.current || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => onSearchVisibilityChange(entry.isIntersecting))
    observer.observe(searchForm.current)
    return () => observer.disconnect()
  }, [onSearchVisibilityChange])
  const sf = store.storefront || defaultStorefrontConfig
  const headers = sf.sectionHeaders || defaultStorefrontConfig.sectionHeaders
  const slides = store.heroSlides.length > 0 ? store.heroSlides : heroSlides
  const displayPackages = store.packagesLoaded || store.isLoading ? store.packages : allPackages
  const displayStays = store.stays
  const displayReviews = store.reviews

  const destinationPriorityRank = (slug: string): number => {
    const order = ['manali', 'kashmir', 'kerala', 'shimla', 'kasol', 'agra', 'delhi']
    const idx = order.indexOf(slug.toLowerCase().trim())
    return idx === -1 ? 99 : idx + 1
  }

  const trendingDestinations = Array.from(
    new Map(
      store.destinations
        .filter((destination) => destination.isTrending !== false)
        .sort((a, b) => {
          const orderDiff =
            (((a as any).displayOrder > 0 ? (a as any).displayOrder : destinationPriorityRank(a.slug)) -
              ((b as any).displayOrder > 0 ? (b as any).displayOrder : destinationPriorityRank(b.slug)))
          return orderDiff !== 0 ? orderDiff : destinationPriorityRank(a.slug) - destinationPriorityRank(b.slug)
        })
        .map((destination) => [destination.slug, destination])
    ).values()
  )

  const homeStays = displayStays
    .filter((stay) => stay.isHomeFeatured !== false)
    .sort((a, b) => (a.homeDisplayOrder || Infinity) - (b.homeDisplayOrder || Infinity))

  const special1 = sf.specials.find((s) => s.slotIndex === 1) || defaultStorefrontConfig.specials[0]
  const special2 = sf.specials.find((s) => s.slotIndex === 2) || defaultStorefrontConfig.specials[1]
  const special3 = sf.specials.find((s) => s.slotIndex === 3) || defaultStorefrontConfig.specials[2]
  const special4 = sf.specials.find((s) => s.slotIndex === 4) || defaultStorefrontConfig.specials[3]

  const boardFeature = sf.boardFeature || defaultStorefrontConfig.boardFeature!
  const legacyBoardImages = new Set([
    '/catalog-photos/wayfare-social-himachal.webp',
    '/catalog-photos/tsomgo-lake.jpg',
    '/Video/optimized/destination_himachal_poster.jpg',
  ])
  const primaryBoardImage =
    boardFeature.image && !legacyBoardImages.has(boardFeature.image)
      ? boardFeature.image
      : '/catalog-photos/High_quality/Manali/2.avif'
  const boardSlides = [
    {
      id: boardFeature.id || 'board-main',
      image: primaryBoardImage,
      partnerBadge: boardFeature.partnerBadge,
      headline: boardFeature.headline,
      description: boardFeature.description,
      actionLabel: boardFeature.actionLabel,
      actionRoute: boardFeature.actionRoute as RouteName,
    },
    {
      id: 'board-kashmir',
      image: '/catalog-photos/High_quality/kashmir/2.avif',
      partnerBadge: 'KASHMIR VALLEY COLLECTION',
      headline: 'Srinagar, Gulmarg & Pahalgam in winter bloom',
      description: 'Private Dal Lake shikara evenings, Gulmarg snow meadows, and heated boutique stays with local tour captains.',
      actionLabel: 'Explore Kashmir',
      actionRoute: 'destination/kashmir' as RouteName,
    },
    {
      id: 'board-kerala',
      image: '/catalog-photos/High_quality/Kerala/2.avif',
      partnerBadge: 'KERALA BACKWATERS & HILLS',
      headline: 'Munnar tea estates to Alleppey houseboats',
      description: 'Misty Western Ghats viewpoints, private luxury backwater cruises, and curated family & honeymoon routes.',
      actionLabel: 'Explore Kerala',
      actionRoute: 'destination/kerala' as RouteName,
    },
    {
      id: 'board-shimla',
      image: '/catalog-photos/High_quality/shimla/7.avif',
      partnerBadge: 'SHIMLA & KUFRI RIDGES',
      headline: 'Colonial pine ridges and Kufri snow slopes',
      description: 'Heritage Mall Road walks, scenic toy-train valleys, and cosy Himalayan stays across 4D/3N and 5D/4N routes.',
      actionLabel: 'Explore Shimla',
      actionRoute: 'destination/shimla' as RouteName,
    },
  ]
  const [boardSlideIndex, setBoardSlideIndex] = useState(0)
  const [isBoardPaused, setIsBoardPaused] = useState(false)
  const activeBoardSlide = boardSlides[boardSlideIndex % boardSlides.length]

  useEffect(() => {
    if (isBoardPaused || boardSlides.length < 2) return
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setTimeout(() => {
      setBoardSlideIndex((prev) => (prev + 1) % boardSlides.length)
    }, 2500)
    return () => window.clearTimeout(timer)
  }, [boardSlideIndex, isBoardPaused, boardSlides.length])

  const brandPillars = sf.brandPillars.length > 0 ? sf.brandPillars : defaultStorefrontConfig.brandPillars
  const stageImage = brandPillars[0]?.stageImage || 'https://images.unsplash.com/photo-1521336575822-6da63fb45455?auto=format&fit=crop&w=1500&q=85'
  const trustStats = sf.trustStats || defaultStorefrontConfig.trustStats!

  const displayReels = store.reels
  const recommendedPackages = displayPackages
    .filter((pkg) => pkg.featured)
    .sort((a, b) => (a.homeSpotlightOrder || Infinity) - (b.homeSpotlightOrder || Infinity) || comparePackagesByDuration(a, b))
    .slice(0, 3)
  const [isHeroMuted, setIsHeroMuted] = useState(true)
  const [galleryModal, setGalleryModal] = useState<{ title: string; photos: string[] } | null>(null)

  const openDestinationPackages = () => onCustomize()
  const openCustomizationGroup = (style: string) => {
    const groups: [RegExp, PackageCategory][] = [
      [/romantic|honeymoon|couple/i, 'Couple'],
      [/family/i, 'Family'],
      [/friend|bachelor/i, 'Bachelors'],
      [/adventure|trekking/i, 'Adventure'],
    ]
    onCustomize(groups.find(([pattern]) => pattern.test(style))?.[1])
  }

  const baseCustomizationCards: readonly CustomizationGroupCardData[] = [
    {
      id: 'romantic',
      badge: 'ROMANTIC ESCAPES',
      title: 'Romantic Escapes',
      subtitle: 'Handpicked destinations for two.',
      images: [
        '/catalog-photos/groups/couple.jpg',
        '/catalog-photos/groups/Couple_3.jpg',
        '/catalog-photos/groups/Couple_4.jpg',
        '/catalog-photos/groups/Couple_2.jpg',
      ],
      travelStyle: 'Romantic / Honeymoon',
      icon: (
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#e2553f] shrink-0" fill="currentColor" aria-hidden="true">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      ),
    },
    {
      id: 'family',
      badge: 'FAMILY HOLIDAYS',
      title: 'Family Holidays',
      subtitle: 'Comfort and memories for every age.',
      images: [
        '/catalog-photos/groups/Family_2.jpg',
        '/catalog-photos/groups/Family.jpg',
        '/catalog-photos/groups/Family_4.jpg',
      ],
      travelStyle: 'Family with Kids',
      icon: (
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#b85032] shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="3.5" />
          <path d="M22 21v-2a3.5 3.5 0 0 0-3-3.4" />
          <circle cx="17" cy="8.5" r="2.5" />
        </svg>
      ),
    },
    {
      id: 'bachelors',
      badge: "BACHELORS' TRIPS",
      title: 'Bachelors’ Trips',
      subtitle: 'Scenic escapes for friends.',
      images: [
        '/catalog-photos/groups/Friends_3.jpg',
        '/catalog-photos/groups/Frineds.jpg',
        '/catalog-photos/groups/Friends_4.jpg',
        '/catalog-photos/groups/frineds_2.jpg',
        '/catalog-photos/groups/Friends_5.jpg',
      ],
      travelStyle: 'Friends & Bachelors Group',
      icon: (
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#b85032] shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="3.5" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
    },
    {
      id: 'adventure',
      badge: 'ADVENTURE PICKS',
      title: 'Adventure Picks',
      subtitle: 'Thrilling destinations and high passes.',
      images: [
        '/catalog-photos/tsomgo-lake.jpg',
        '/Video/optimized/destination_ladakh_poster.jpg',
        '/Video/optimized/destination_adventure_poster.jpg',
        '/Video/optimized/destination_ladakh_pass_poster.jpg',
      ],
      travelStyle: 'Adventure & Mountain Trails',
      icon: (
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#b85032] shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
        </svg>
      ),
    },
  ]

  const customizationGroupCards: readonly CustomizationGroupCardData[] = baseCustomizationCards.map((base, idx) => {
    const slot = sf.specials.find((s) => s.slotIndex === idx + 1)
    if (!slot || slot.actionRoute.startsWith('destination/') || slot.actionRoute === 'road-trips' || slot.actionRoute === 'packages') {
      return base
    }
    const mergedImages =
      slot.gallery && slot.gallery.length > 0
        ? slot.gallery
        : slot.image && !base.images.includes(slot.image)
          ? [slot.image, ...base.images]
          : slot.image
            ? [slot.image, ...base.images.filter((img) => img !== slot.image)]
            : base.images
    return {
      ...base,
      badge: slot.badge || base.badge,
      title: slot.title || base.title,
      subtitle: slot.description || base.subtitle,
      travelStyle: slot.actionRoute || base.travelStyle,
      images: mergedImages,
    }
  })

  const [selectedHeroIndex, setHeroIndex] = useState(0)
  const heroIndex = selectedHeroIndex % slides.length
  const [openFaq, setOpenFaq] = useState(0)
  const [directoryTab, setDirectoryTab] = useState<keyof typeof directoryGroups>('North India')
  const [searchDestination, setSearchDestination] = useState('')
  const [searchDate, setSearchDate] = useState('')
  const [searchTravellers, setSearchTravellers] = useState('2')
  const [customTravellers, setCustomTravellers] = useState('8')
  const destinationTrack = useRef<HTMLDivElement>(null)
  const [destinationNavigation, setDestinationNavigation] = useState({ previous: false, next: false })
  const [isDestinationsVisible, setIsDestinationsVisible] = useState(false)
  const packagesTrackRef = useRef<HTMLDivElement>(null)
  const [isPackagesVisible, setIsPackagesVisible] = useState(false)
  const socialTrackRef = useRef<HTMLDivElement>(null)
  const [reelNavigation, setReelNavigation] = useState({ previous: false, next: false })
  const [isSocialVisible, setIsSocialVisible] = useState(false)
  const [activeSocialReelIndex, setActiveSocialReelIndex] = useState(0)

  useEffect(() => {
    const track = destinationTrack.current
    if (!track) return
    const update = () => {
      const previous = track.scrollLeft > 2
      const next = track.scrollLeft + track.clientWidth < track.scrollWidth - 2
      setDestinationNavigation((current) =>
        current.previous === previous && current.next === next ? current : { previous, next }
      )
    }
    const resizeObs = new ResizeObserver(update)
    resizeObs.observe(track)
    track.addEventListener('scroll', update, { passive: true })
    update()

    if (typeof IntersectionObserver === 'undefined') {
      return () => {
        resizeObs.disconnect()
        track.removeEventListener('scroll', update)
      }
    }
    const obs = new IntersectionObserver(
      (entries) => setIsDestinationsVisible(entries.some((e) => e.isIntersecting)),
      { threshold: 0.05 }
    )
    obs.observe(track)
    return () => {
      resizeObs.disconnect()
      track.removeEventListener('scroll', update)
      obs.disconnect()
    }
  }, [trendingDestinations.length])

  useEffect(() => {
    const track = packagesTrackRef.current
    if (!track || typeof IntersectionObserver === 'undefined') return
    const obs = new IntersectionObserver(
      (entries) => setIsPackagesVisible(entries.some((e) => e.isIntersecting)),
      { threshold: 0.05 }
    )
    obs.observe(track)
    return () => obs.disconnect()
  }, [])

  useAutoHorizontalScroll({
    trackRef: destinationTrack,
    enabled: isDestinationsVisible,
    itemCount: trendingDestinations.length,
    intervalMs: 2600,
  })

  useAutoHorizontalScroll({
    trackRef: packagesTrackRef,
    enabled: isPackagesVisible,
    itemCount: displayPackages.length,
    intervalMs: 3200,
  })

  useAutoHorizontalScroll({
    trackRef: socialTrackRef,
    enabled: isSocialVisible,
    itemCount: displayReels.length,
    intervalMs: 2800,
  })

  const scrollSocial = (direction: -1 | 1) => {
    const track = socialTrackRef.current
    const first = track?.children[0]
    const second = track?.children[1]
    if (!track || !first || !second) return
    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left
    track.scrollBy({
      left: direction * step,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }

  useEffect(() => {
    const track = socialTrackRef.current
    if (!track) return
    const update = () => {
      const previous = track.scrollLeft > 1
      const next = track.scrollLeft + track.clientWidth < track.scrollWidth - 1
      setReelNavigation((current) =>
        current.previous === previous && current.next === next ? current : { previous, next }
      )
    }
    const observer = new ResizeObserver(update)
    observer.observe(track)
    track.addEventListener('scroll', update, { passive: true })
    update()

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        setIsSocialVisible(entries.some((entry) => entry.isIntersecting))
      },
      { threshold: 0.01 }
    )
    visibilityObserver.observe(track)

    const itemObserver = new IntersectionObserver(
      (entries) => {
        let bestIdx = -1
        let bestRatio = 0.55
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= bestRatio) {
            const idx = Number((entry.target as HTMLElement).dataset.socialReelIndex)
            if (Number.isFinite(idx)) {
              bestRatio = entry.intersectionRatio
              bestIdx = idx
            }
          }
        }
        if (bestIdx >= 0) {
          setActiveSocialReelIndex(bestIdx)
        }
      },
      { root: track, threshold: [0.55, 0.75, 0.95] }
    )
    track.querySelectorAll<HTMLElement>('[data-social-reel-index]').forEach((el) => itemObserver.observe(el))

    return () => {
      observer.disconnect()
      visibilityObserver.disconnect()
      itemObserver.disconnect()
      track.removeEventListener('scroll', update)
    }
  }, [store.reels.length])

  useEffect(() => {
    if (slides.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const timer = window.setTimeout(() => {
      setHeroIndex((current) => (current + 1) % slides.length)
    }, 6500)
    return () => window.clearTimeout(timer)
  }, [heroIndex, slides.length])

  const moveHero = (direction: number) => {
    setHeroIndex((current) => (current + direction + slides.length) % slides.length)
  }

  const scrollDestinations = (direction: number) => {
    destinationTrack.current?.scrollBy({ left: direction * 520, behavior: 'smooth' })
  }

  const scrollPackages = (direction: number) => {
    const track = packagesTrackRef.current
    if (!track) return
    const step = Math.max(320, track.clientWidth * 0.72)
    track.scrollBy({ left: direction * step, behavior: 'smooth' })
  }

  const availableSearchDestinations = Array.from(
    new Map(
      [
        ...trendingDestinations.map((d) => getPrimaryDestinationLabel(d.city)),
        ...displayPackages.map((p) => p.place.trim()),
        'Manali',
        'Kashmir',
        'Kerala',
        'Shimla',
        'Kasol',
        'Agra',
        'Delhi',
      ]
        .map((name) => name.trim())
        .filter(Boolean)
        .map((name) => [name.toLowerCase(), name] as const),
    ).values(),
  )

  const handleSearch = (e: FormEvent) => {
    e.preventDefault()
    const rawCustom = Number.parseInt(customTravellers, 10)
    const clampedCustom = Number.isFinite(rawCustom) && rawCustom > 0 ? Math.min(99, rawCustom) : 2
    const parsedAdults =
      searchTravellers === 'custom'
        ? clampedCustom
        : searchTravellers === '12+'
          ? 13
          : Number.parseInt(searchTravellers, 10) || 2
    const guestsValue = searchTravellers === 'custom' ? String(parsedAdults) : searchTravellers
    onSearch({
      destination: searchDestination.trim(),
      departure: searchDate,
      adults: parsedAdults,
      children: 0,
      guests: guestsValue,
    })
  }

  return (
    <main>
      {/* Clean Scenic Hero Viewport & Brand Showcase (Inspired by Reference Mockup) */}
      <div className="shell-wide mb-8">
        <section className="hero-window-banner" aria-label="Crazy Tours Travels Showcase">
          {/* Ambient Video Background */}
          {(() => {
            const rawHeroVideo = headers.hero_video?.kicker
            const activeHeroVideo =
              rawHeroVideo && rawHeroVideo !== '/Video/optimized/destination_kedarnath.mp4'
                ? rawHeroVideo
                : heroVideoConfig.videoUrl
            const rawHeroPoster = headers.hero_video?.title
            const activeHeroPoster =
              rawHeroPoster && rawHeroPoster !== '/Video/optimized/destination_kedarnath_poster.jpg'
                ? rawHeroPoster
                : heroVideoConfig.posterUrl
            return (
              <DeferredHeroVideo
                key={activeHeroVideo}
                src={activeHeroVideo}
                poster={activeHeroPoster}
                muted={isHeroMuted}
                className="hero-video-bg"
              />
            )
          })()}
          <div className="hero-window-scrim" />
          <div className="hero-window-frame" />

          <div className="hero-window-content">
            {/* Top row: Sound toggle */}
            <div className="hero-top-row">
              <button
                type="button"
                onClick={() => setIsHeroMuted(!isHeroMuted)}
                className="hero-sound-toggle"
                aria-label={isHeroMuted ? 'Unmute ambient sound' : 'Mute sound'}
                title={isHeroMuted ? 'Unmute audio' : 'Mute audio'}
              >
                <Icon name={isHeroMuted ? 'volumeX' : 'volume'} size={18} />
              </button>
            </div>

            {/* Left Column: Brand badge + Pure English Brand Information */}
            <div className="hero-info-panel">
              <div className="hero-logo-mark inline-block">
                <CrazyToursLogo showWordmark={false} light={false} size={54} />
              </div>

              <h1 className="hero-title">
                {!headers.hero?.title || /^crazy\s+tours\s+travels?$/i.test(headers.hero.title.trim())
                  ? 'CRAZY TOURS TRAVELS'
                  : headers.hero.title}
              </h1>

              <p className="hero-subtitle">{headers.hero?.subtitle || heroVideoConfig.subtitle}</p>

              {/* 4 Feature Badges from official company bio */}
              <div className="hero-features-strip">
                <div className="hero-feature-item">
                  <Icon name="compass" size={16} className="hero-feature-icon" />
                  <span>Beyond Ordinary Trips | 5 Years Of Experience</span>
                </div>
                <div className="hero-feature-divider" />
                <div className="hero-feature-item">
                  <Icon name="shield" size={16} className="hero-feature-icon" />
                  <span>Registered By AP Govt With GST</span>
                </div>
                <div className="hero-feature-divider" />
                <div className="hero-feature-item">
                  <Icon name="heart" size={16} className="hero-feature-icon" />
                  <span>25k+ Happy Travellers</span>
                </div>
                <div className="hero-feature-divider" />
                <div className="hero-feature-item">
                  <Icon name="pin" size={16} className="hero-feature-icon" />
                  <span>Kashmir-Kerala-Ladakh-Spiti-Manali-Delhi</span>
                </div>
              </div>

              {/* Two CTA Buttons */}
              <div className="hero-actions-row">
                <button
                  type="button"
                  onClick={() => navigate('packages')}
                  className="hero-btn-explore"
                >
                  <span>Explore Holidays</span>
                  <Icon name="arrow" size={16} />
                </button>
                <button
                  type="button"
                  onClick={openDestinationPackages}
                  className="hero-btn-custom"
                >
                  <span>Customize Your Trip</span>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="4" y1="21" x2="4" y2="14"/>
                    <line x1="4" y1="10" x2="4" y2="3"/>
                    <line x1="12" y1="21" x2="12" y2="12"/>
                    <line x1="12" y1="8" x2="12" y2="3"/>
                    <line x1="20" y1="21" x2="20" y2="16"/>
                    <line x1="20" y1="12" x2="20" y2="3"/>
                    <line x1="1" y1="14" x2="7" y2="14"/>
                    <line x1="9" y1="8" x2="15" y2="8"/>
                    <line x1="17" y1="16" x2="23" y2="16"/>
                  </svg>
                </button>
              </div>
            </div>

            {/* Bottom Integrated Search Pill */}
            <form ref={searchForm} className="hero-bottom-search-bar" onSubmit={handleSearch}>
              <div className="hero-search-segment">
                <Icon name="pin" size={18} className="hero-search-icon" />
                <select
                  className="hero-search-select"
                  value={searchDestination}
                  onChange={(e) => setSearchDestination(e.target.value)}
                  aria-label="Where do you want to go?"
                >
                  <option value="">Where do you want to go?</option>
                  {availableSearchDestinations.map((destName) => (
                    <option key={destName} value={destName}>
                      {destName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="hero-search-divider" />

              <div className="hero-search-segment">
                <Icon name="calendar" size={18} className="hero-search-icon" />
                <input
                  type="date"
                  min={today()}
                  className="hero-search-input"
                  value={searchDate}
                  onChange={(e) => setSearchDate(e.target.value)}
                  aria-label="Preferred departure date"
                />
              </div>

              <div className="hero-search-divider" />

              <div className="hero-search-segment">
                <Icon name="user" size={18} className="hero-search-icon" />
                {searchTravellers === 'custom' ? (
                  <div className="flex items-center gap-1.5 w-full">
                    <input
                      type="number"
                      min={1}
                      max={99}
                      inputMode="numeric"
                      aria-label="Custom number of persons"
                      placeholder="Enter persons"
                      value={customTravellers}
                      onChange={(e) => setCustomTravellers(e.target.value)}
                      className="hero-search-input w-24 min-w-0 font-semibold"
                    />
                    <span className="text-xs font-medium text-slate-500 shrink-0">persons</span>
                    <button
                      type="button"
                      onClick={() => setSearchTravellers('2')}
                      aria-label="Back to preset group sizes"
                      title="Back to preset sizes"
                      className="ml-auto grid size-6 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-[#ef4934]"
                    >
                      <Icon name="x" size={13} />
                    </button>
                  </div>
                ) : (
                  <select
                    className="hero-search-select"
                    value={searchTravellers}
                    onChange={(e) => setSearchTravellers(e.target.value)}
                    aria-label="Number of persons"
                  >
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

              <button type="submit" className="hero-search-submit" aria-label="Search journeys">
                <Icon name="search" size={18} />
              </button>
            </form>
          </div>
        </section>
      </div>

      {/* Trust Strip */}
      <section className="trust-strip shell">
        <div>
          <Icon name="shield" size={24} />
          <span>
            <strong>Travel with confidence</strong> 24/7 dedicated concierge, all trip long
          </span>
        </div>
        <div>
          <Icon name="compass" size={24} />
          <span>
            <strong>Curated by real explorers</strong> Handpicked stays & verified routes
          </span>
        </div>
        <div>
          <Icon name="wallet" size={24} />
          <span>
            <strong>Clear, honest pricing</strong> No hidden fees or surprises at checkout
          </span>
        </div>
      </section>

      {/* Trending Destinations Carousel */}
      <section className="destination-section">
        <div className="section shell">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e9f3ef] border border-[#0b4941]/15 text-[#0b4941] text-xs font-bold tracking-wider uppercase mb-2.5">
                <Icon name="sparkle" size={12} className="text-[#0b4941]" />
                <span>{headers.trending?.kicker || 'India, beautifully explored'}</span>
              </div>
              <h2 className="font-serif text-3xl md:text-4xl lg:text-[44px] text-[#072f2b] tracking-tight font-normal">
                {headers.trending?.title || 'Trending destinations'}
              </h2>
              <p className="text-gray-500 text-sm mt-2 max-w-xl leading-relaxed">
                {headers.trending?.subtitle || 'Six remarkable places curated for immersive discovery. Each one designed as a deep journey, not a tourist checklist.'}
              </p>
            </div>
          </div>

          <div className="destination-carousel">
            <div className="destination-track-wrap">
              {destinationNavigation.previous && (
                <button
                  type="button"
                  onClick={() => scrollDestinations(-1)}
                  className="social-edge-arrow social-edge-arrow-left hidden sm:grid"
                  aria-label="Previous destinations"
                  aria-controls="trending-destination-track"
                >
                  <Icon name="chevron" size={20} className="rotate-180" />
                </button>
              )}
              <div id="trending-destination-track" className="destination-track" ref={destinationTrack}>
                {trendingDestinations.map((destination, index) => {
                  const theme = getDestinationTheme(destination.slug, index)
                  const primaryLabel = getPrimaryDestinationLabel(destination.city)
                  const cardImage = resolveDestinationCardImage(destination.slug, destination.image)
                  return (
                    <article className="destination-card group" key={destination.slug}>
                      <CatalogPhoto
                        src={cardImage}
                        alt={`${destination.city}, ${destination.country}`}
                        loading={index < 3 ? 'eager' : 'lazy'}
                        decoding="async"
                      />
                      {theme.skyGradient && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0"
                          style={{ background: theme.skyGradient }}
                        />
                      )}
                      <a
                        href={`#/destination/${destination.slug}`}
                        aria-label={`Explore ${destination.city}`}
                        className="absolute inset-0 z-10 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#0b4941]"
                        onClick={(event) => {
                          if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
                          event.preventDefault()
                          navigate(`destination/${destination.slug}`)
                        }}
                      />

                      {/* Top Sky Wordmark */}
                      <div className="destination-pill-label absolute top-9 inset-x-3 text-center">
                        <DestinationWordmark
                          slug={destination.slug}
                          label={primaryLabel}
                          theme={theme}
                        />
                      </div>
                    </article>
                  )
                })}
              </div>
              {destinationNavigation.next && (
                <button
                  type="button"
                  onClick={() => scrollDestinations(1)}
                  className="social-edge-arrow social-edge-arrow-right hidden sm:grid"
                  aria-label="Next destinations"
                  aria-controls="trending-destination-track"
                >
                  <Icon name="chevron" size={20} />
                </button>
              )}
            </div>
          </div>

          <div className="destination-cta">
            <button onClick={() => navigate('packages')}>
              Explore all destinations & packages <Icon name="arrow" size={17} />
            </button>
          </div>
        </div>
      </section>

      {/* Customization Showcase */}
      <section className="customization-showcase" aria-labelledby="home-customization-heading">
        <div className="customization-topo-bg" aria-hidden="true" />
        <div className="shell section">
          <div className="customization-header">
            <div>
              <div className="customization-kicker-row">
                <span>{headers.customization?.kicker || 'CURATED CUSTOMIZATION'}</span>
                <span className="customization-kicker-line" aria-hidden="true" />
              </div>
              <h2 id="home-customization-heading" className="customization-title">
                We offer{' '}
                <span className="customization-title-accent">customization</span>
              </h2>
              <p className="customization-subtitle">
                {headers.customization?.subtitle || 'Crazy Tours offers curated, tailor-made journeys for couples, families, friends, and adventure seekers.'}
              </p>
            </div>
            <button
              type="button"
              className="customization-cta-pill"
              onClick={openDestinationPackages}
            >
              <span>Customize Your Trip</span>
              <Icon name="arrow" size={16} />
            </button>
          </div>

          <div className="customization-bento">
            {customizationGroupCards.slice(0, 2).map((card, idx) => (
              <CustomizationGroupCard
                key={card.id}
                card={card}
                variant="tall"
                staggerOffsetMs={idx * 1100}
                onSelect={openCustomizationGroup}
              />
            ))}
            <div className="customization-stack">
              {customizationGroupCards.slice(2, 4).map((card, idx) => (
                <CustomizationGroupCard
                  key={card.id}
                  card={card}
                  variant="compact"
                  staggerOffsetMs={(idx + 2) * 1100}
                  onSelect={openCustomizationGroup}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Social Moments Stories & Instagram Reels Video Section */}
      {displayReels.length > 0 && (
        <section className="social-section" id="instagram-reels">
          <div className="shell social-layout">
            <div className="social-intro">
              <span className="kicker">Follow @crazytourstravels &amp; @crazy_traveller_11</span>
              <h2>Small moments.<br />Real customer stories.</h2>
              <p>
                Live notes and customer video reviews from travelers across Manali, Kasol, Shimla, and Himachal.
                Watch them run simultaneously or click any reel to experience full sound and reviews.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <a
                  href="https://www.instagram.com/crazytourstravels/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] text-white text-xs font-bold shadow-md hover:opacity-95 transition-all"
                >
                  <Icon name="instagram" size={15} />
                  <span>@crazytourstravels</span>
                </a>
                <a
                  href="https://www.instagram.com/crazy_traveller_11/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow @crazy_traveller_11 on Instagram"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#e2e8f0] bg-white text-[#173631] text-xs font-bold shadow-sm hover:bg-white hover:border-[#bc1888] transition-all"
                >
                  <Icon name="instagram" size={15} className="text-[#dc2743]" />
                  <span>@crazy_traveller_11</span>
                </a>
              </div>
            </div>

            <div className="social-track-wrap">
              {reelNavigation.previous && (
                <button
                  type="button"
                  onClick={() => scrollSocial(-1)}
                  className="social-edge-arrow social-edge-arrow-left"
                  aria-label="Previous reel"
                  aria-controls="instagram-reel-track"
                >
                  <Icon name="chevron" size={20} className="rotate-180" />
                </button>
              )}
              <div id="instagram-reel-track" className="social-track" ref={socialTrackRef}>
                {displayReels.map((reel: InstagramReelItem, index: number) => (
                  <ReelVideoCard
                    key={reel.id || index}
                    reel={reel}
                    index={index}
                    isActive={isSocialVisible && activeSocialReelIndex === index}
                    onActivate={() => setActiveSocialReelIndex(index)}
                    onOpen={(r, idx) => onOpenStory(r, idx)}
                  />
                ))}
              </div>
              {reelNavigation.next && (
                <button
                  type="button"
                  onClick={() => scrollSocial(1)}
                  className="social-edge-arrow social-edge-arrow-right"
                  aria-label="Next reel"
                  aria-controls="instagram-reel-track"
                >
                  <Icon name="chevron" size={20} />
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {displayPackages.length > 0 && (
        <>
          <section className="shell section" aria-labelledby="home-packages-heading">
            <div className="section-heading">
              <div>
                <span className="kicker">Curated itineraries</span>
                <h2 id="home-packages-heading">Holiday packages</h2>
              </div>
              <div className="flex items-center gap-4">
                <div className="hidden sm:flex items-center gap-2.5">
                  <button
                    type="button"
                    className="destination-arrow previous"
                    onClick={() => scrollPackages(-1)}
                    aria-label="Previous holiday packages"
                  >
                    <Icon name="chevron" size={18} />
                  </button>
                  <button
                    type="button"
                    className="destination-arrow next"
                    onClick={() => scrollPackages(1)}
                    aria-label="Next holiday packages"
                  >
                    <Icon name="chevron" size={18} />
                  </button>
                </div>
                <button type="button" onClick={() => navigate('packages')} className="section-link">
                  View all packages <Icon name="arrow" size={17} />
                </button>
              </div>
            </div>
            <div ref={packagesTrackRef} className="package-grid package-browse" tabIndex={0} role="group" aria-label="Browse holiday package cards">
              {displayPackages.map((trip) => (
                <HomePackageCard
                  key={trip.id}
                  trip={trip}
                  currency={currency}
                  navigate={navigate}
                  onViewAll={(title, photos) => setGalleryModal({ title, photos })}
                />
              ))}
            </div>
          </section>

          {recommendedPackages.length > 0 && <section className="journeys" aria-labelledby="home-recommended-heading">
            <div className="shell section">
              <div className="section-heading light">
                <div>
                  <span className="kicker">Curated spotlight</span>
                  <h2 id="home-recommended-heading">Recommended packages</h2>
                  <p className="mt-2 max-w-xl text-sm text-[#c4d7d2] leading-relaxed">
                    Our most requested itineraries with private cabs, handpicked stays, and dedicated Telugu tour captains.
                  </p>
                </div>
                <button type="button" onClick={() => navigate('packages')} className="text-link">
                  View all packages <Icon name="arrow" size={17} />
                </button>
              </div>
              <div className="package-grid">
                {recommendedPackages.map((trip) => (
                  <HomePackageCard
                    key={trip.id}
                    trip={trip}
                    currency={currency}
                    navigate={navigate}
                    onViewAll={(title, photos) => setGalleryModal({ title, photos })}
                  />
                ))}
              </div>
            </div>
          </section>}
        </>
      )}

      <section className="board-section">
        <div className="shell section">
          <div className="section-heading">
            <div>
              <span className="kicker">{headers.board?.kicker || boardFeature.kicker}</span>
              <h2>{headers.board?.title || boardFeature.sectionTitle}</h2>
            </div>
            <button onClick={() => navigate('stories')} className="section-link">
              View all stories <Icon name="arrow" size={17} />
            </button>
          </div>
          <div
            className="board-feature"
            onMouseEnter={() => setIsBoardPaused(true)}
            onMouseLeave={() => setIsBoardPaused(false)}
          >
            <img
              key={activeBoardSlide.id}
              src={activeBoardSlide.image}
              alt={activeBoardSlide.headline}
              className="board-slide-img"
            />
            <div className="board-overlay" key={`overlay-${activeBoardSlide.id}`}>
              <span>{activeBoardSlide.partnerBadge}</span>
              <h3>{activeBoardSlide.headline}</h3>
              <p>{activeBoardSlide.description}</p>
              <button type="button" onClick={() => navigate(activeBoardSlide.actionRoute)}>
                {activeBoardSlide.actionLabel} <Icon name="arrow" size={17} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setBoardSlideIndex((prev) => (prev - 1 + boardSlides.length) % boardSlides.length)}
              className="board-nav board-nav-prev"
              aria-label="Previous recommendation"
            >
              <Icon name="chevron" size={18} className="rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => setBoardSlideIndex((prev) => (prev + 1) % boardSlides.length)}
              className="board-nav board-nav-next"
              aria-label="Next recommendation"
            >
              <Icon name="chevron" size={18} />
            </button>
            <div className="board-progress" role="tablist" aria-label="Travel board recommendations">
              {boardSlides.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === boardSlideIndex}
                  aria-label={`Show ${slide.headline}`}
                  className={idx === boardSlideIndex ? 'active' : ''}
                  onClick={() => setBoardSlideIndex(idx)}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Hotel Stays Showcase — Coming Soon */}
      <section className="stays-section">
        <div className="shell section">
          <div className="section-heading">
            <div>
              <span className="kicker">{headers.stays?.kicker || 'Stays & Resorts · Coming Soon'}</span>
              <h2>{headers.stays?.title || 'Stays & Hotels Coming Soon'}</h2>
            </div>
            <button onClick={() => navigate('stays')} className="section-link">
              Stays coming soon <Icon name="arrow" size={17} />
            </button>
          </div>
          <HotelComingSoonShowcase
            onBrowsePackages={() => navigate('packages')}
          />
        </div>
      </section>

      {/* Why Travel With Us */}
      <section className="why-section shell section">
        <div className="section-heading">
          <div>
            <span className="kicker">{headers.pillars?.kicker || 'Why travel with Crazy Tours Travel'}</span>
            <h2>{headers.pillars?.title || 'Expertly planned. Genuinely personal.'}</h2>
          </div>
        </div>
        <div className="why-stage">
          <img
            src={stageImage}
            alt="Travellers beginning a new journey"
          />
          {brandPillars.slice(0, 4).map((pillar, idx) => {
            const classNames = ['why-one', 'why-two', 'why-three', 'why-four']
            return (
              <article className={`why-card ${classNames[idx] || 'why-one'}`} key={pillar.id || pillar.stepNumber || idx}>
                <span>{pillar.stepNumber}</span>
                <h3>{pillar.title}</h3>
                <p>{pillar.description}</p>
              </article>
            )
          })}
        </div>
      </section>

      {/* Testimonials & Stats */}
      <section className="love-section">
        <div className="shell section">
          <div className="love-heading">
            <span className="kicker">{headers.stats?.kicker || 'The Crazy Tours Travel difference'}</span>
            <h2>{headers.stats?.title || 'Why travellers return to us'}</h2>
          </div>
          <div className="stats-row">
            <div>
              <strong>{trustStats.stat1Value}</strong>
              <span>{trustStats.stat1Label}</span>
            </div>
            <div>
              <strong>{trustStats.stat2Value}</strong>
              <span>{trustStats.stat2Label}</span>
            </div>
            <div>
              <strong>{trustStats.stat3Value}</strong>
              <span>{trustStats.stat3Label}</span>
            </div>
            <div>
              <strong>{trustStats.stat4Value}</strong>
              <span>{trustStats.stat4Label}</span>
            </div>
          </div>
          <div className="review-track">
            {displayReviews.map((review) => (
              <article className="review-card" key={review.id}>
                <span className="quote-mark">“</span>
                <p>{review.quote}</p>
                <div>
                  <span>{review.name.slice(0, 1)}</span>
                  <p>
                    <strong>{review.name}</strong>
                    <small>{review.trip}</small>
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Custom Trip Planner CTA */}
      <section className="planner shell">
        <div className="planner-art">
          <span className="orbit orbit-one" />
          <span className="orbit orbit-two" />
          <Icon name="compass" size={62} />
        </div>
        <div className="planner-copy">
          <span className="kicker">Your trip, your rhythm</span>
          <h2>Can’t find the journey in your head?</h2>
          <p>
            Tell our travel designers what moves you. We’ll shape a one-of-a-kind itinerary around your pace,
            tastes and budget with private chauffeured cars and certified boutique stays.
          </p>
          <button onClick={openDestinationPackages}>
            Plan &amp; customize a trip <Icon name="arrow" size={18} />
          </button>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="faq-section">
        <div className="shell section">
          <div className="faq-heading">
            <span className="kicker">Before you set off</span>
            <h2>Frequently asked questions</h2>
            <p>Clear answers to the things travellers ask us most.</p>
          </div>
          <div className="faq-list">
            {faqs.map((faq, index) => (
              <article
                className={`faq-item ${openFaq === index ? 'open' : ''}`}
                key={faq.question}
              >
                <button
                  onClick={() => setOpenFaq(openFaq === index ? -1 : index)}
                  aria-expanded={openFaq === index}
                >
                  <span>{faq.question}</span>
                  <Icon name="chevron" size={19} />
                </button>
                <div>
                  <p>{faq.answer}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Directory Browser */}
      <section className="directory-section">
        <div className="shell section">
          <div className="directory-copy">
            <span className="kicker">Find your way</span>
            <h2>A world of journeys</h2>
            <p>
              Browse our most-loved destinations and travel styles. Every link is a starting point for
              something more personal.
            </p>
          </div>
          <div className="directory-browser">
            <div className="directory-tabs">
              {(Object.keys(directoryGroups) as Array<keyof typeof directoryGroups>).map((group) => (
                <button
                  className={directoryTab === group ? 'active' : ''}
                  onClick={() => setDirectoryTab(group)}
                  key={group}
                >
                  {group}
                  <Icon name="chevron" size={15} />
                </button>
              ))}
            </div>
            <div className="directory-links">
              {directoryGroups[directoryTab].map((item) => (
                <button
                  key={item}
                  onClick={() => navigate('packages')}
                  className="text-left hover:text-[#ef4934] transition-colors"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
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
