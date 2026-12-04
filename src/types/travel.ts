import React from 'react'

export type IconName =
  | 'arrow'
  | 'bed'
  | 'meals'
  | 'calendar'
  | 'car'
  | 'chevron'
  | 'compass'
  | 'flight'
  | 'globe'
  | 'heart'
  | 'help'
  | 'hotel'
  | 'menu'
  | 'pin'
  | 'search'
  | 'shield'
  | 'sparkle'
  | 'user'
  | 'wallet'
  | 'x'
  | 'phone'
  | 'mail'
  | 'check'
  | 'clock'
  | 'share'
  | 'filter'
  | 'star'
  | 'tag'
  | 'download'
  | 'messageSquare'
  | 'camera'
  | 'play'
  | 'plus'
  | 'minus'
  | 'whatsapp'
  | 'instagram'
  | 'volume'
  | 'volumeX'
  | 'video'
  | 'award'
  | 'map'
  | 'barChart'
  | 'edit'
  | 'trash'
  | 'eye'
  | 'settings'
  | 'refresh'
  | 'copy'
  | 'grid'
  | 'list'
  | 'layers'
  | 'trendingUp'

export interface ItineraryDay {
  day: number
  title: string
  description: string
  meals?: string
  hotel?: string
  activities?: string[]
  startLocation?: string
  endLocation?: string
  transfer?: string
  hotelRating?: number
  hotelLocation?: string
  seasonalNote?: string
}

export type PackageCategory = 'Couple' | 'Family' | 'Bachelors' | 'Adventure'

export interface PackagePricingTier {
  name: 'Standard' | 'Standard Plus' | 'Premium' | string
  offSeasonPrice: number
  seasonPrice: number
  tagline?: string
  stayCategory?: string
  highlights?: string[]
}

export interface PackagePricingTiers {
  perUnit: 'Per Couple' | 'Per Person' | string
  minPax?: number
  offSeasonDates?: string
  seasonDates?: string
  tiers: PackagePricingTier[]
}

export const travellerGroups = ['Couples', 'Families', 'Friends & bachelors'] as const
export type TravellerGroup = (typeof travellerGroups)[number]

export interface PackageItem {
  id: string
  slug?: string
  travellerGroup?: TravellerGroup
  title: string
  place: string
  state: string
  duration: string
  daysCount: number
  nightsCount?: number
  category?: PackageCategory
  destinationSlug?: string
  routeSummary?: string
  summary?: string
  brochurePdfUrl?: string
  pricingTiers?: PackagePricingTiers
  thingsToCarry?: string[]
  cancellationPolicy?: string[]
  price: string
  priceNum: number
  originalPrice: string
  discount: string
  rating: number
  reviewCount: number
  image: string
  gallery?: string[]
  overview: string
  highlights: string[]
  inclusions: string[]
  exclusions: string[]
  itinerary: ItineraryDay[]
  theme: 'Honeymoon' | 'Family' | 'Adventure' | 'Heritage' | 'Scenic' | 'Wildlife'
  featured?: boolean
  googleRating?: number
  googleReviewsCount?: number
  googleMapsUrl?: string
  contactName?: string
  contactPhone?: string
  homeSpotlightOrder?: number
  customizationOptions?: DestinationCustomizationStop[]
}

export interface DestinationCustomizationStop {
  id: string
  name: string
  subtitle?: string
  extraDays: number
  extraNights: number
  priceDelta?: number
  highlights: string[]
  allowedDurations?: string[]
  image?: string
  gallery?: string[]
  googleMapsUrl?: string
  destinationSlug?: string
}

export interface KeyAttraction {
  name: string
  type: string
}

export interface DestinationItem {
  slug: string
  city: string
  country: string
  state: string
  region?: string
  price: string
  priceNum: number
  image: string
  season: string
  duration: string
  tagline: string
  videoUrl?: string
  posterUrl?: string
  description: string
  highlights: string[]
  gallery: string[]
  bestTimeToVisit: string
  idealFor: string
  isTrending?: boolean
  adventureEnabled?: boolean
  displayOrder?: number
  customizationOptions?: DestinationCustomizationStop[]
  // Google Ratings & Verified Social Proof (100% Free)
  googleRating?: number
  googleReviewsCount?: number
  googleMapsUrl?: string
  // Tourism Dimensions & Logistics
  nearestAirport?: string
  nearestRailway?: string
  recommendedStayDays?: string
  peakSeason?: string
  avgTemp?: string
  permitRequired?: boolean
  permitDetails?: string
  clothingAdvice?: string
  culturalNotes?: string
  mustTryFood?: string[]
  keyAttractions?: KeyAttraction[]
  networkCoverage?: string
}

export interface StayItem {
  id: string
  city: string
  state: string
  type: string
  name: string
  price: string
  priceNum: number
  rating: number
  image: string
  amenities: string[]
  description: string
  googleRating?: number
  googleReviewsCount?: number
  googleMapsUrl?: string
  contactName?: string
  contactPhone?: string
  isHomeFeatured?: boolean
  homeDisplayOrder?: number
}

export interface RoadTripItem {
  id: string
  name: string
  route: string
  days: string
  distance: string
  difficulty: 'Easy' | 'Moderate' | 'Challenging'
  image: string
  highlights: string[]
  description: string
  stops: string[]
}

export interface StoryItem {
  id: string
  title: string
  category: string
  author: string
  date: string
  readTime: string
  image: string
  snippet: string
  content: string[]
}

export type OfferDiscountType = 'percentage' | 'flat' | 'free_child'

export interface OfferItem {
  id: string
  code: string
  title: string
  discountText: string
  discountType?: OfferDiscountType
  discountValue?: number
  tag: string
  validTill: string
  expiresOn?: string | null
  description: string
  minBooking: string
  image: string
}

export interface InstagramReelItem {
  id: string
  title: string
  place: string
  customerName: string
  rating: number
  reviewQuote: string
  videoUrl: string
  posterUrl: string
  instagramUrl?: string
  duration: string
  displayOrder: number
  category?: PackageCategory
}

export interface ReviewItem {
  id: string
  quote: string
  name: string
  trip: string
  rating: number
  avatar?: string
}

export interface FAQItem {
  question: string
  answer: string
  category?: string
}

export interface OfficeLocation {
  city: string
  address: string
  phone: string
  email: string
  hours: string
}

export type Currency = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED'

export interface CurrencyConfig {
  code: Currency
  symbol: string
  rate: number // Rate relative to INR
}

export interface TravelSearch {
  destination: string
  departure: string
  adults: number
  children: number
  guests?: string
}

export type RouteName =
  | 'home'
  | 'packages'
  | 'stays'
  | 'road-trips'
  | 'stories'
  | 'offers'
  | 'about'
  | 'contact'
  | 'help'
  | 'manage-booking'
  | 'trip-request'
  | 'terms'
  | 'privacy'
  | 'admin'
  | `admin/${string}`
  | `package/${string}`
  | `destination/${string}`

export type BookingStatus =
  | 'Pending'
  | 'Acknowledged'
  | 'Will Contact Soon'
  | 'Contacted'
  | 'Need Confirmation'
  | 'Confirmed'
  | 'Voucher Issued'
  | 'Completed'
  | 'Cancelled'

export type PaymentStatus =
  | 'Unpaid'
  | 'Deposit Paid'
  | 'Fully Paid'
  | 'Refunded'

export type CallStatus =
  | 'Not Called'
  | 'Call Attempted'
  | 'Spoke — Need Confirmation'
  | 'Call Done — Confirmed'
  | 'WhatsApp Only'

export interface BookingSubmission {
  bookingId: string
  packageId?: string
  packageName: string
  travelDate: string
  adults: number
  children: number
  hotelType: 'Standard' | 'Deluxe' | 'Luxury 5-Star' | 'Flexible'
  customerName: string
  customerEmail: string
  customerPhone: string
  specialRequests?: string
  totalPrice: number
  submittedAt: string
  status?: BookingStatus
  paymentStatus?: PaymentStatus
  callStatus?: CallStatus
  adminNotes?: string
  statusUpdatedAt?: string
}

export type InquiryStatus =
  | 'New'
  | 'Acknowledged'
  | 'Will Contact Soon'
  | 'Contacted'
  | 'Need Confirmation'
  | 'Quoted'
  | 'Converted'
  | 'Closed'

export interface InquirySubmission {
  id: string
  fullName: string
  email: string
  phone: string
  preferredDestination: string
  travelMonth: string
  travelStart?: string
  travelEnd?: string
  travelSeason?: string
  sourcePage?: string
  sourceTitle?: string
  travelersCount: string
  budgetPerPerson: string
  tripType: string
  notes?: string
  status: InquiryStatus
  assignedAgent?: string
  callStatus?: CallStatus
  adminNotes?: string
  quotedPrice?: number
  statusUpdatedAt?: string
  createdAt: string
}
