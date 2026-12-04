import { useState, useEffect } from 'react'
import {
  DestinationCustomizationStop,
  DestinationItem,
  PackageCategory,
  PackageItem,
  StayItem,
  RoadTripItem,
  StoryItem,
  OfferItem,
  InstagramReelItem,
  ReviewItem,
  BookingSubmission,
  InquirySubmission,
} from '../types/travel'
import {
  nationalDestinations,
  allPackages,
  hotelStays,
  roadTrips,
  stories as defaultStories,
  offers as defaultOffers,
  heroSlides as defaultHeroSlides,
  instagramReels as defaultReels,
  reviews as defaultReviews,
} from '../data/travelData'

const EVENT_NAME = 'crazy_tours_store_updated'
const ADMIN_TOKEN_KEY = 'crazy_tours_admin_token'

export interface HeroSlideItem {
  image: string
  eyebrow: string
  title: string
  copy: string
  location: string
  actionRoute: string
}

export interface SpecialItem {
  id: string
  slotIndex: number
  badge: string
  title: string
  description: string
  priceNum?: number
  image: string
  gallery?: string[]
  actionRoute: string
  actionLabel: string
}

export interface BoardFeatureItem {
  id: string
  kicker: string
  sectionTitle: string
  partnerBadge: string
  headline: string
  description: string
  image: string
  actionRoute: string
  actionLabel: string
}

export interface BrandPillarItem {
  id: string
  stepNumber: string
  title: string
  description: string
  displayOrder: number
  stageImage?: string
}

export interface TrustStatsItem {
  id: string
  stat1Value: string
  stat1Label: string
  stat2Value: string
  stat2Label: string
  stat3Value: string
  stat3Label: string
  stat4Value: string
  stat4Label: string
}

export interface SectionHeaderItem {
  kicker?: string
  title: string
  subtitle?: string
}

export interface StorefrontConfig {
  specials: SpecialItem[]
  boardFeature: BoardFeatureItem | null
  brandPillars: BrandPillarItem[]
  trustStats: TrustStatsItem | null
  sectionHeaders: Record<string, SectionHeaderItem>
}

export const defaultStorefrontConfig: StorefrontConfig = {
  specials: [
    {
      id: 'special-1',
      slotIndex: 1,
      badge: 'ROMANTIC ESCAPES',
      title: 'Romantic Escapes',
      description: 'Handpicked destinations for two.',
      priceNum: 12999,
      image: '/catalog-photos/groups/couple.jpg',
      actionRoute: 'Romantic / Honeymoon',
      actionLabel: 'Customize Romantic Trip',
    },
    {
      id: 'special-2',
      slotIndex: 2,
      badge: 'FAMILY HOLIDAYS',
      title: 'Family Holidays',
      description: 'Comfort and memories for every age.',
      priceNum: 11999,
      image: '/catalog-photos/groups/Family_2.jpg',
      actionRoute: 'Family with Kids',
      actionLabel: 'Customize Family Trip',
    },
    {
      id: 'special-3',
      slotIndex: 3,
      badge: "BACHELORS' TRIPS",
      title: 'Bachelors’ Trips',
      description: 'Scenic escapes for friends.',
      priceNum: 6999,
      image: '/catalog-photos/groups/Friends_3.jpg',
      actionRoute: 'Friends & Bachelors Group',
      actionLabel: 'Customize Group Trip',
    },
    {
      id: 'special-4',
      slotIndex: 4,
      badge: 'ADVENTURE PICKS',
      title: 'Adventure Picks',
      description: 'Thrilling destinations and high passes.',
      priceNum: 9999,
      image: '/catalog-photos/tsomgo-lake.jpg',
      actionRoute: 'Adventure & Trekking',
      actionLabel: 'Customize Adventure Trip',
    },
  ],
  boardFeature: {
    id: 'main-board-feature',
    kicker: 'Selected with local experts',
    sectionTitle: 'Travel boards recommend',
    partnerBadge: 'Himachal Signature Circuit',
    headline: 'Manali, Kasol & Shimla — built around your pace',
    description: 'Start from any verified 3D/2N, 4D/3N, or 5D/4N route and add stops like Dharamshala, Dalhousie, Tosh, or Amritsar right on your itinerary.',
    image: '/catalog-photos/High_quality/Manali/2.avif',
    actionRoute: 'destination/manali',
    actionLabel: 'Explore Manali',
  },
  brandPillars: [
    {
      id: 'pillar-1',
      stepNumber: '01',
      title: 'Human expertise',
      description: 'Real travel designers who listen before they plan. No auto-generated templates.',
      displayOrder: 1,
      stageImage: '/Video/optimized/destination_himachal_poster.jpg',
    },
    {
      id: 'pillar-2',
      stepNumber: '02',
      title: 'Built around you',
      description: 'Your pace, preferences and non-negotiables come first.',
      displayOrder: 2,
      stageImage: '/catalog-photos/High_quality/Manali/9.avif',
    },
    {
      id: 'pillar-3',
      stepNumber: '03',
      title: 'Here when needed',
      description: 'Reliable 24/7 on-trip Telugu concierge support from first departure to your return home.',
      displayOrder: 3,
      stageImage: '/Video/optimized/destination_adventure_poster.jpg',
    },
    {
      id: 'pillar-4',
      stepNumber: '04',
      title: 'Clear and considered',
      description: 'Verified mountain properties and transparent tiered pricing with zero hidden fees.',
      displayOrder: 4,
      stageImage: '/Video/optimized/destination_kedarnath_poster.jpg',
    },
  ],
  trustStats: {
    id: 'main-trust-stats',
    stat1Value: '18',
    stat1Label: 'curated PDF packages',
    stat2Value: '3',
    stat2Label: 'Himachal hubs',
    stat3Value: '24k',
    stat3Label: 'journeys planned',
    stat4Value: '4.9',
    stat4Label: 'average traveller rating',
  },
  sectionHeaders: {
    hero: {
      kicker: 'Travel with a local touch',
      title: 'Crazy Tours Travel',
      subtitle: 'Handcrafted journeys across India and beyond',
    },
    hero_video: {
      kicker: '/Video/optimized/destination_himachal.mp4',
      title: '/Video/optimized/destination_himachal_poster.jpg',
      subtitle: 'Manali & Himalayan Valleys (1080p HD)',
    },
    trending: {
      kicker: 'Himachal, thoughtfully planned',
      title: 'Trending destinations',
      subtitle: 'Explore Manali, Kasol, and Shimla—each backed by verified Couple, Family, and Bachelors itineraries.',
    },
    customization: {
      kicker: 'CURATED CUSTOMIZATION',
      title: 'We offer customization',
      subtitle: 'Crazy Tours offers curated, tailor-made journeys for couples, families, friends, and adventure seekers.',
    },
    packages: {
      kicker: 'Handcrafted itineraries',
      title: 'Holiday packages',
      subtitle: '',
    },
    recommended: {
      kicker: 'Top picks',
      title: 'Recommended packages',
      subtitle: '',
    },
    soul: {
      kicker: 'Made to linger',
      title: 'Journeys with a little more soul',
      subtitle: 'Signature Himachal departures celebrating scenic valleys, mountain stays, and local hospitality.',
    },
    board: {
      kicker: 'Selected with local experts',
      title: 'Travel boards recommend',
      subtitle: 'Curated Himachal circuits and customizable valley stops handpicked by our specialists.',
    },
    stays: {
      kicker: 'Stay somewhere memorable',
      title: 'Explore boutique hotel stays',
      subtitle: 'Cedar mountain resorts, Parvati riverside camps, and hillside retreats.',
    },
    pillars: {
      kicker: 'Why travel with Crazy Tours Travel',
      title: 'Expertly planned. Genuinely personal.',
      subtitle: 'The craft behind each journey.',
    },
    stats: {
      kicker: 'The Crazy Tours Travel difference',
      title: 'Why travellers return to us',
      subtitle: 'Trusted mountain travel design with 24/7 Telugu concierge care.',
    },
  },
}

export interface DynamicStoreStats {
  totalRevenueINR: number
  totalBookings: number
  confirmedBookings: number
  totalInquiries: number
  newInquiries: number
  activeDestinations: number
}

export interface DynamicStoreState {
  destinations: DestinationItem[]
  packages: PackageItem[]
  destinationsLoaded: boolean
  packagesLoaded: boolean
  stays: StayItem[]
  roadTrips: RoadTripItem[]
  stories: StoryItem[]
  offers: OfferItem[]
  adminOffers: OfferItem[]
  heroSlides: HeroSlideItem[]
  reels: InstagramReelItem[]
  reviews: ReviewItem[]
  storefront: StorefrontConfig
  addons: DestinationCustomizationStop[]
  bookings: BookingSubmission[]
  inquiries: InquirySubmission[]
  stats: DynamicStoreStats
  isLoading: boolean
  isDatabaseConnected: boolean
  lastSyncedAt: string | null
}

const VALID_REEL_CATEGORIES = new Set<PackageCategory>(['Couple', 'Family', 'Bachelors', 'Adventure'])

function normalizeCustomizationStop(stop: DestinationCustomizationStop): DestinationCustomizationStop {
  return {
    id: String(stop.id || '').trim() || `stop-${Math.random().toString(36).slice(2, 8)}`,
    name: String(stop.name || '').trim(),
    subtitle: stop.subtitle ? String(stop.subtitle) : undefined,
    extraDays: Number(stop.extraDays) || 0,
    extraNights: Number(stop.extraNights) || 0,
    priceDelta: stop.priceDelta !== undefined && stop.priceDelta !== null ? Number(stop.priceDelta) : undefined,
    highlights: Array.isArray(stop.highlights) ? stop.highlights.map(String).filter(Boolean) : [],
    allowedDurations: Array.isArray(stop.allowedDurations) ? stop.allowedDurations.map(String).filter(Boolean) : undefined,
    image: stop.image ? String(stop.image) : undefined,
    gallery: Array.isArray(stop.gallery) ? stop.gallery.map(String).filter(Boolean) : undefined,
    googleMapsUrl: typeof stop.googleMapsUrl === 'string' && stop.googleMapsUrl.trim() ? stop.googleMapsUrl.trim() : undefined,
    destinationSlug: typeof stop.destinationSlug === 'string' && stop.destinationSlug.trim() ? stop.destinationSlug.trim() : undefined,
  }
}

function normalizeDestination(d: DestinationItem): DestinationItem {
  return {
    ...d,
    adventureEnabled: Boolean(d.adventureEnabled),
    highlights: Array.isArray(d.highlights) ? d.highlights : [],
    gallery: Array.isArray(d.gallery) ? d.gallery : [],
    mustTryFood: Array.isArray(d.mustTryFood) ? d.mustTryFood : [],
    keyAttractions: Array.isArray(d.keyAttractions) ? d.keyAttractions : [],
    customizationOptions: Array.isArray(d.customizationOptions)
      ? d.customizationOptions.map(normalizeCustomizationStop).filter((stop) => Boolean(stop.name))
      : [],
  }
}

function normalizeReel(r: InstagramReelItem): InstagramReelItem {
  const category = r.category && VALID_REEL_CATEGORIES.has(r.category) ? r.category : undefined
  return {
    ...r,
    category,
    rating: Number(r.rating) || 5,
    displayOrder: Number(r.displayOrder) || 0,
  }
}

function normalizePackage(p: PackageItem): PackageItem {
  const daysCount = Number(p.daysCount) || 1
  return {
    ...p,
    daysCount,
    nightsCount: p.nightsCount ?? Math.max(0, daysCount - 1),
    gallery: Array.isArray(p.gallery) ? p.gallery : [],
    highlights: Array.isArray(p.highlights) ? p.highlights : [],
    inclusions: Array.isArray(p.inclusions) ? p.inclusions : [],
    exclusions: Array.isArray(p.exclusions) ? p.exclusions : [],
    thingsToCarry: Array.isArray(p.thingsToCarry) ? p.thingsToCarry : [],
    cancellationPolicy: Array.isArray(p.cancellationPolicy) ? p.cancellationPolicy : [],
    itinerary: Array.isArray(p.itinerary) ? p.itinerary : [],
    customizationOptions: Array.isArray(p.customizationOptions)
      ? p.customizationOptions.map(normalizeCustomizationStop).filter((stop) => Boolean(stop.name))
      : undefined,
  }
}

const emptyInitialState: DynamicStoreState = {
  destinations: nationalDestinations.map(normalizeDestination),
  packages: allPackages.map(normalizePackage),
  destinationsLoaded: true,
  packagesLoaded: true,
  stays: hotelStays,
  roadTrips: roadTrips,
  stories: defaultStories,
  offers: defaultOffers,
  adminOffers: [],
  heroSlides: defaultHeroSlides,
  reels: defaultReels.map(normalizeReel),
  reviews: defaultReviews,
  storefront: defaultStorefrontConfig,
  addons: [],
  bookings: [],
  inquiries: [],
  stats: {
    totalRevenueINR: 0,
    totalBookings: 0,
    confirmedBookings: 0,
    totalInquiries: 0,
    newInquiries: 0,
    activeDestinations: nationalDestinations.length,
  },
  isLoading: false,
  isDatabaseConnected: false,
  lastSyncedAt: null,
}

let currentStore: DynamicStoreState = { ...emptyInitialState }
let catalogRequest = 0
let adminRequest = 0

function notifyListeners() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: currentStore }))
  }
}

// Helper: Secure Admin Headers
export function getAdminAuthHeaders(): Record<string, string> {
  const token = typeof window !== 'undefined' ? sessionStorage.getItem(ADMIN_TOKEN_KEY) : null
  return token ? { Authorization: `Bearer ${token}` } : {}
}

function getAdminHeaders(): HeadersInit {
  return { 'Content-Type': 'application/json', ...getAdminAuthHeaders() }
}

async function fetchCatalogCollection<T>(path: string): Promise<T[] | null> {
  try {
    const response = await fetch(path)
    const data = response.ok ? await response.json() : null
    return Array.isArray(data) ? data : null
  } catch {
    return null
  }
}

// ========================================================
// CORE API CLIENT - PRIVACY-FIRST ZERO-TRUST ARCHITECTURE
// ========================================================

async function submitAdminAuth(path: string, body: Record<string, string>) {
  const response = await fetch('/api/admin/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok || !data.success) {
    throw new Error(data.message || data.error || 'The request failed. Please try again.')
  }
  return data
}

export const dataStore = {
  getState: (): DynamicStoreState => currentStore,

  searchPackages: async (filters: {
    destination?: string
    guests?: string
    category?: string
    duration?: string
  }): Promise<PackageItem[]> => {
    const params = new URLSearchParams()
    if (filters.destination?.trim()) params.set('destination', filters.destination.trim())
    if (filters.guests?.trim()) params.set('guests', filters.guests.trim())
    if (filters.category?.trim() && filters.category !== 'All') params.set('category', filters.category.trim())
    if (filters.duration?.trim() && filters.duration !== 'All') params.set('duration', filters.duration.trim())
    const qs = params.toString()
    const res = await fetch(`/api/packages${qs ? `?${qs}` : ''}`, { cache: 'no-store' })
    if (!res.ok) throw new Error(`Search failed (${res.status})`)
    const data = await res.json()
    return Array.isArray(data) ? data.map(normalizePackage) : []
  },

  // ------------------------------------------------------
  // 1. PUBLIC CATALOG FETCH (Strictly Zero PII)
  // ------------------------------------------------------
  fetchInitialData: async () => {
    const request = ++catalogRequest
    try {
      currentStore = { ...currentStore, isLoading: true }
      notifyListeners()

      // Fetch only public catalog data. Never fetch bookings or customer inquiries here.
      // Prefer the consolidated /api/bootstrap endpoint (1 round-trip), falling back to individual endpoints if unavailable.
      let destinationsRes: DestinationItem[] | null = null
      let packagesRes: PackageItem[] | null = null
      let staysRes: StayItem[] | null = null
      let roadTripsRes: RoadTripItem[] | null = null
      let storiesRes: StoryItem[] | null = null
      let offersRes: OfferItem[] | null = null
      let heroSlidesRes: HeroSlideItem[] | null = null
      let reelsRes: InstagramReelItem[] | null = null
      let reviewsRes: ReviewItem[] | null = null
      let storefrontRes: StorefrontConfig | null = null
      let addonsRes: DestinationCustomizationStop[] | null = null
      let healthy = false

      const bootstrapRes = await fetch('/api/bootstrap', { cache: 'no-store' }).catch(() => null)
      if (bootstrapRes?.ok) {
        const payload = await bootstrapRes.json().catch(() => null)
        if (payload && typeof payload === 'object') {
          destinationsRes = Array.isArray(payload.destinations) ? payload.destinations : null
          packagesRes = Array.isArray(payload.packages) ? payload.packages : null
          staysRes = Array.isArray(payload.stays) ? payload.stays : null
          roadTripsRes = Array.isArray(payload.roadTrips) ? payload.roadTrips : null
          storiesRes = Array.isArray(payload.stories) ? payload.stories : null
          offersRes = Array.isArray(payload.offers) ? payload.offers : null
          heroSlidesRes = Array.isArray(payload.heroSlides) ? payload.heroSlides : null
          reelsRes = Array.isArray(payload.reels) ? payload.reels : null
          reviewsRes = Array.isArray(payload.reviews) ? payload.reviews : null
          storefrontRes = payload.storefront ?? null
          addonsRes = Array.isArray(payload.addons) ? payload.addons : null
          healthy = Boolean(payload.healthy)
        }
      } else {
        ;[
          destinationsRes,
          packagesRes,
          staysRes,
          roadTripsRes,
          storiesRes,
          offersRes,
          heroSlidesRes,
          reelsRes,
          reviewsRes,
          storefrontRes,
          addonsRes,
          healthy,
        ] = await Promise.all([
          fetchCatalogCollection<DestinationItem>('/api/destinations'),
          fetchCatalogCollection<PackageItem>('/api/packages'),
          fetchCatalogCollection<StayItem>('/api/stays'),
          fetchCatalogCollection<RoadTripItem>('/api/road-trips'),
          fetchCatalogCollection<StoryItem>('/api/stories'),
          fetchCatalogCollection<OfferItem>('/api/offers'),
          fetchCatalogCollection<HeroSlideItem>('/api/hero-slides'),
          fetchCatalogCollection<InstagramReelItem>('/api/reels'),
          fetchCatalogCollection<ReviewItem>('/api/reviews'),
          fetch('/api/storefront-config').then((r) => (r.ok ? r.json() : null)).catch(() => null),
          fetchCatalogCollection<DestinationCustomizationStop>('/api/addons'),
          fetch('/api/health', { cache: 'no-store' }).then((r) => r.ok).catch(() => false),
        ])
      }

      if (request !== catalogRequest) return currentStore
      const nextDestinations = destinationsRes ? destinationsRes.map(normalizeDestination) : currentStore.destinations
      const nextPackages = packagesRes ? packagesRes.map(normalizePackage) : currentStore.packages
      currentStore = {
        ...currentStore,
        destinations: nextDestinations,
        packages: nextPackages,
        destinationsLoaded: currentStore.destinationsLoaded || destinationsRes !== null,
        packagesLoaded: currentStore.packagesLoaded || packagesRes !== null,
        stays: staysRes ?? currentStore.stays,
        roadTrips: roadTripsRes ?? currentStore.roadTrips,
        stories: storiesRes ?? currentStore.stories,
        offers: offersRes ?? currentStore.offers,
        heroSlides: heroSlidesRes ?? currentStore.heroSlides,
        reels: reelsRes ? reelsRes.map(normalizeReel) : currentStore.reels,
        reviews: reviewsRes ?? currentStore.reviews,
        storefront: storefrontRes?.specials ? storefrontRes : currentStore.storefront,
        addons: addonsRes ? addonsRes.map(normalizeCustomizationStop).filter((s) => Boolean(s.name)) : currentStore.addons,
        stats: {
          ...currentStore.stats,
          activeDestinations: nextDestinations.length,
        },
        isLoading: false,
        isDatabaseConnected: healthy,
        lastSyncedAt: new Date().toISOString(),
      }
      notifyListeners()

      // If already logged in as Admin, also hydrate admin customer records
      if (dataStore.isAdminAuthenticated()) {
        dataStore.fetchAdminData().catch((err) => {
          console.warn('Admin background data sync waiting for session refresh:', err)
        })
      }

      return currentStore
    } catch (err) {
      if (request !== catalogRequest) return currentStore
      console.error('Failed fetching catalog from API:', err)
      currentStore = {
        ...currentStore,
        isLoading: false,
        isDatabaseConnected: false,
      }
      notifyListeners()
      throw err
    }
  },

  // ------------------------------------------------------
  // 2. ADMIN AUTHENTICATION & RESTRICTED PII ACCESS
  // ------------------------------------------------------
  isAdminAuthenticated: (): boolean => {
    if (typeof window === 'undefined') return false
    const token = sessionStorage.getItem(ADMIN_TOKEN_KEY)
    if (!token) return false
    try {
      const parts = token.split('.')
      if (parts.length !== 3) return false
      const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))
      return payload.role === 'admin' && payload.exp * 1000 > Date.now()
    } catch {
      return false
    }
  },

  adminLogin: async (email: string, password: string): Promise<void> => {
    const data = await submitAdminAuth('login', { email, password })
    if (typeof data.token !== 'string') throw new Error('Admin sign-in failed.')
    sessionStorage.setItem(ADMIN_TOKEN_KEY, data.token)
  },

  requestAdminPasswordReset: async (email: string): Promise<string> => {
    const data = await submitAdminAuth('forgot-password', { email })
    return data.message
  },

  resetAdminPassword: async (token: string, password: string): Promise<void> => {
    await submitAdminAuth('reset-password', { token, password })
  },

  adminLogout: () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY)
    }
    // Wipe all sensitive customer records from browser memory immediately
    currentStore = {
      ...currentStore,
      bookings: [],
      inquiries: [],
      adminOffers: [],
      stats: emptyInitialState.stats,
    }
    notifyListeners()
  },

  fetchAdminData: async () => {
    if (!dataStore.isAdminAuthenticated()) return currentStore
    const request = ++adminRequest
    try {
      const headers = getAdminAuthHeaders()
      const responses = await Promise.all([
        fetch('/api/bookings', { headers, cache: 'no-store' }),
        fetch('/api/inquiries', { headers, cache: 'no-store' }),
        fetch('/api/stats', { headers, cache: 'no-store' }),
        fetch('/api/admin/offers', { headers, cache: 'no-store' }),
      ])
      if (request !== adminRequest || headers.Authorization !== getAdminAuthHeaders().Authorization) return currentStore
      if (responses.some((response) => response.status === 401)) {
        dataStore.adminLogout()
        throw new Error('Your admin session has expired. Please sign in again.')
      }
      if (responses.some((response) => !response.ok)) throw new Error('Admin records could not be loaded.')
      const [bookingsRes, inquiriesRes, statsRes, offersRes] = await Promise.all(responses.map((response) => response.json()))
      if (request !== adminRequest || headers.Authorization !== getAdminAuthHeaders().Authorization) return currentStore

      currentStore = {
        ...currentStore,
        bookings: Array.isArray(bookingsRes) ? bookingsRes : [],
        inquiries: Array.isArray(inquiriesRes) ? inquiriesRes : [],
        adminOffers: Array.isArray(offersRes) ? offersRes : [],
        stats: statsRes?.totalRevenueINR !== undefined ? statsRes : currentStore.stats,
        lastSyncedAt: new Date().toISOString(),
      }
      notifyListeners()
      return currentStore
    } catch (err) {
      console.error('Failed fetching admin customer data:', err)
      throw err
    }
  },

  // ------------------------------------------------------
  // 3. TRAVELER SELF-SERVICE PRIVACY-SAFE LOOKUP
  // ------------------------------------------------------
  lookupBooking: async (bookingId: string, phone: string) => {
    try {
      const res = await fetch('/api/bookings/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId, phone }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.message || 'No reservation matching these credentials was found.')
      }
      return data.booking
    } catch (err) {
      console.error('Booking lookup error:', err)
      throw err
    }
  },

  // ------------------------------------------------------
  // 4. PUBLIC SUBMISSIONS (Write-Only by Customers)
  // ------------------------------------------------------
  addBooking: async (booking: BookingSubmission) => {
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(booking),
      })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.error || errData.message || 'We could not send your request. Please try again.')
      }
      const data = await res.json()
      if (typeof data?.bookingId !== 'string' || !data.bookingId)
        throw new Error('We could not verify that your request was received. Please try again.')
      if (dataStore.isAdminAuthenticated()) {
        void dataStore.fetchAdminData().catch(console.error)
      }
      return data.bookingId as string
    } catch (err) {
      console.error('Error submitting booking:', err)
      throw err
    }
  },

  addInquiry: async (inquiry: Omit<InquirySubmission, 'id' | 'status' | 'createdAt'> & Partial<Pick<InquirySubmission, 'id' | 'status' | 'createdAt'>>) => {
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inquiry),
      })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.error || errData.message || 'Failed to record inquiry')
      }
      const result = await res.json()
      if (typeof result.id !== 'string' || !result.id) throw new Error('Your inquiry could not be verified. Please try again.')
      if (dataStore.isAdminAuthenticated()) void dataStore.fetchAdminData().catch(console.error)
      return result.id as string
    } catch (err) {
      console.error('Error submitting inquiry:', err)
      throw err
    }
  },

  // ------------------------------------------------------
  // 5. RESTRICTED ADMIN MUTATIONS
  // ------------------------------------------------------
  updateBookingStatus: async (
    bookingId: string,
    status: BookingSubmission['status'],
    paymentStatusOrUpdates?:
      | BookingSubmission['paymentStatus']
      | {
          paymentStatus?: BookingSubmission['paymentStatus']
          callStatus?: BookingSubmission['callStatus']
          adminNotes?: string
          totalPrice?: number
        }
  ) => {
    try {
      const extra =
        typeof paymentStatusOrUpdates === 'string'
          ? { paymentStatus: paymentStatusOrUpdates }
          : (paymentStatusOrUpdates ?? {})
      const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}/status`, {
        method: 'PATCH',
        headers: getAdminHeaders(),
        body: JSON.stringify({ status, ...extra }),
      })
      if (!res.ok) throw new Error('Failed to update booking status')
      await dataStore.fetchAdminData()
    } catch (err) {
      console.error('Error in updateBookingStatus:', err)
      throw err
    }
  },

  deleteBooking: async (bookingId: string) => {
    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
        method: 'DELETE',
        headers: getAdminHeaders(),
      })
      if (!res.ok) throw new Error('Failed to delete booking')
      await dataStore.fetchAdminData()
    } catch (err) {
      console.error('Error in deleteBooking:', err)
      throw err
    }
  },

  updateInquiryStatus: async (
    id: string,
    status: InquirySubmission['status'],
    agentOrUpdates?:
      | string
      | {
          assignedAgent?: string
          callStatus?: InquirySubmission['callStatus']
          adminNotes?: string
          quotedPrice?: number
        }
  ) => {
    try {
      const extra =
        typeof agentOrUpdates === 'string'
          ? { assignedAgent: agentOrUpdates }
          : (agentOrUpdates ?? {})
      const res = await fetch(`/api/inquiries/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        headers: getAdminHeaders(),
        body: JSON.stringify({ status, ...extra }),
      })
      if (!res.ok) throw new Error('Failed to update inquiry status')
      await dataStore.fetchAdminData()
    } catch (err) {
      console.error('Error in updateInquiryStatus:', err)
      throw err
    }
  },

  deleteInquiry: async (id: string) => {
    try {
      const res = await fetch(`/api/inquiries/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAdminHeaders(),
      })
      if (!res.ok) throw new Error('Failed to delete inquiry')
      await dataStore.fetchAdminData()
    } catch (err) {
      console.error('Error in deleteInquiry:', err)
      throw err
    }
  },

  saveDestination: async (destination: DestinationItem) => {
    try {
      const payload = normalizeDestination(destination)
      const res = await fetch('/api/destinations', {
        method: 'POST',
        headers: getAdminHeaders(),
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.error || errData.message || 'Failed to save destination')
      }
      await dataStore.fetchInitialData()
    } catch (err) {
      console.error('Error in saveDestination:', err)
      throw err
    }
  },

  deleteDestination: async (slug: string) => {
    try {
      const res = await fetch(`/api/destinations/${encodeURIComponent(slug)}`, {
        method: 'DELETE',
        headers: getAdminHeaders(),
      })
      if (!res.ok) throw new Error('Failed to delete destination')
      await dataStore.fetchInitialData()
    } catch (err) {
      console.error('Error in deleteDestination:', err)
      throw err
    }
  },

  saveAddon: async (addon: DestinationCustomizationStop) => {
    const res = await fetch('/api/addons', {
      method: 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify(normalizeCustomizationStop(addon)),
    })
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}))
      throw new Error(errData.error || errData.message || 'Failed to save add-on location')
    }
    await dataStore.fetchInitialData()
  },

  deleteAddon: async (id: string) => {
    const res = await fetch(`/api/addons/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAdminHeaders(),
    })
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}))
      throw new Error(errData.error || errData.message || 'Failed to delete add-on location')
    }
    await dataStore.fetchInitialData()
  },

  savePackage: async (pkg: PackageItem) => {
    try {
      const payload = normalizePackage(pkg)
      const res = await fetch('/api/packages', {
        method: 'POST',
        headers: getAdminHeaders(),
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.error || errData.message || 'Failed to save package')
      }
      await dataStore.fetchInitialData()
    } catch (err) {
      console.error('Error in savePackage:', err)
      throw err
    }
  },

  deletePackage: async (id: string) => {
    try {
      const res = await fetch(`/api/packages/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAdminHeaders(),
      })
      if (!res.ok) throw new Error('Failed to delete package')
      await dataStore.fetchInitialData()
    } catch (err) {
      console.error('Error in deletePackage:', err)
      throw err
    }
  },

  saveStay: async (stay: StayItem) => {
    try {
      const res = await fetch('/api/stays', {
        method: 'POST',
        headers: getAdminHeaders(),
        body: JSON.stringify(stay),
      })
      if (!res.ok) throw new Error('Failed to save stay')
      await dataStore.fetchInitialData()
    } catch (err) {
      console.error('Error in saveStay:', err)
      throw err
    }
  },

  deleteStay: async (id: string) => {
    try {
      const res = await fetch(`/api/stays/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAdminHeaders(),
      })
      if (!res.ok) throw new Error('Failed to delete stay')
      await dataStore.fetchInitialData()
    } catch (err) {
      console.error('Error in deleteStay:', err)
      throw err
    }
  },

  saveOffer: async (offer: OfferItem) => {
    try {
      const res = await fetch('/api/offers', {
        method: 'POST',
        headers: getAdminHeaders(),
        body: JSON.stringify(offer),
      })
      if (!res.ok) throw new Error('Failed to save offer')
      await dataStore.fetchInitialData()
    } catch (err) {
      console.error('Error in saveOffer:', err)
      throw err
    }
  },

  deleteOffer: async (id: string) => {
    try {
      const res = await fetch(`/api/offers/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAdminHeaders(),
      })
      if (!res.ok) throw new Error('Failed to delete offer')
      await dataStore.fetchInitialData()
    } catch (err) {
      console.error('Error in deleteOffer:', err)
      throw err
    }
  },

  updateReel: async (id: string, updates: Partial<InstagramReelItem>) => {
    try {
      const res = await fetch(`/api/reels/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: getAdminHeaders(),
        body: JSON.stringify(updates),
      })
      if (!res.ok) throw new Error('Failed to update Instagram reel')
      const data = await res.json()
      if (data.reel) {
        const normalizedReel = normalizeReel(data.reel)
        currentStore = {
          ...currentStore,
          reels: currentStore.reels.map((r) => (r.id === id ? normalizedReel : r)),
        }
        notifyListeners()
      }
      return data.reel ? normalizeReel(data.reel) : data.reel
    } catch (err) {
      console.error('Error in updateReel:', err)
      throw err
    }
  },

  saveReel: async (reel: InstagramReelItem) => {
    try {
      const payload = normalizeReel(reel)
      const res = await fetch('/api/reels', {
        method: 'POST',
        headers: getAdminHeaders(),
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const failure = await res.json().catch(() => ({}))
        throw new Error(failure.error || 'Could not save the reel.')
      }
      await dataStore.fetchInitialData()
    } catch (err) {
      console.error('Error in saveReel:', err)
      throw err
    }
  },

  deleteReel: async (id: string) => {
    const res = await fetch(`/api/reels/${encodeURIComponent(id)}`, { method: 'DELETE', headers: getAdminHeaders() })
    if (!res.ok) throw new Error('Could not delete the reel.')
    currentStore = { ...currentStore, reels: currentStore.reels.filter((reel) => reel.id !== id) }
    notifyListeners()
  },

  saveSpecial: async (slotIndex: number, updates: Partial<SpecialItem>) => {
    const res = await fetch(`/api/storefront/specials/${slotIndex}`, {
      method: 'PUT',
      headers: getAdminHeaders(),
      body: JSON.stringify(updates),
    })
    if (!res.ok) throw new Error('Failed to update special offer')
    await dataStore.fetchInitialData()
  },

  saveBoardFeature: async (updates: Partial<BoardFeatureItem>) => {
    const res = await fetch('/api/storefront/board-feature', {
      method: 'PUT',
      headers: getAdminHeaders(),
      body: JSON.stringify(updates),
    })
    if (!res.ok) throw new Error('Failed to update board feature')
    await dataStore.fetchInitialData()
  },

  saveBrandPillars: async (stageImage: string, pillars: BrandPillarItem[]) => {
    const res = await fetch('/api/storefront/brand-pillars', {
      method: 'PUT',
      headers: getAdminHeaders(),
      body: JSON.stringify({ stageImage, pillars }),
    })
    if (!res.ok) throw new Error('Failed to update brand pillars')
    await dataStore.fetchInitialData()
  },

  saveTrustStats: async (updates: Partial<TrustStatsItem>) => {
    const res = await fetch('/api/storefront/trust-stats', {
      method: 'PUT',
      headers: getAdminHeaders(),
      body: JSON.stringify(updates),
    })
    if (!res.ok) throw new Error('Failed to update trust statistics')
    await dataStore.fetchInitialData()
  },

  saveSectionHeader: async (sectionKey: string, header: SectionHeaderItem) => {
    const res = await fetch(`/api/storefront/section-headers/${encodeURIComponent(sectionKey)}`, {
      method: 'PUT',
      headers: getAdminHeaders(),
      body: JSON.stringify(header),
    })
    if (!res.ok) throw new Error('Failed to update section header')
    await dataStore.fetchInitialData()
  },

  saveCuratedSelection: async (curations: {
    trendingDestinations?: Array<{ slug: string; isTrending: boolean; displayOrder: number }>
    soulfulPackages?: Array<{ id: string; featured: boolean; homeSpotlightOrder: number }>
    featuredStays?: Array<{ id: string; isHomeFeatured: boolean; homeDisplayOrder: number }>
  }) => {
    const res = await fetch('/api/storefront/curated-selection', {
      method: 'PUT',
      headers: getAdminHeaders(),
      body: JSON.stringify(curations),
    })
    if (!res.ok) throw new Error('Failed to update curated selection')
    await dataStore.fetchInitialData()
  },

  refresh: async () => {
    await dataStore.fetchInitialData()
    if (dataStore.isAdminAuthenticated()) {
      await dataStore.fetchAdminData()
    }
    return currentStore
  },
}

// Initial public catalog load on script evaluation
if (typeof window !== 'undefined') {
  dataStore.fetchInitialData().catch((err) => {
    console.warn('Initial catalog fetch waiting for network or server boot:', err)
  })
}

// React Hook for live reactivity
export function useDynamicStore() {
  const [state, setState] = useState<DynamicStoreState>(currentStore)

  useEffect(() => {
    const listener = (e: Event) => {
      const customEvent = e as CustomEvent<DynamicStoreState>
      setState(customEvent.detail)
    }
    window.addEventListener(EVENT_NAME, listener)

    if (currentStore.destinations.length === 0 && !currentStore.isDatabaseConnected) {
      dataStore.fetchInitialData().catch(console.error)
    }

    return () => window.removeEventListener(EVENT_NAME, listener)
  }, [])

  return {
    ...state,
    ...dataStore,
  }
}
