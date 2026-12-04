import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Currency, InstagramReelItem, PackageCategory, RouteName, TravelSearch } from './types/travel'
import { allPackages, heroSlides, nationalDestinations } from './data/travelData'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { Icon } from './components/Icon'
import { shouldPlaySignatureIntro, SignatureLogoIntro } from './components/SignatureLogo'

// Modals & Drawers
import { SavedTripsDrawer } from './components/Modals/SavedTripsDrawer'
import { CurrencyModal } from './components/Modals/CurrencyModal'
import { StoryViewerModal } from './components/Modals/StoryViewerModal'
import { DestinationCallbackModal } from './components/Modals/DestinationCallbackModal'
import { TripInquiry, type InquiryContext } from './components/TripInquiry'

// Pages
import { HomePage } from './pages/HomePage'
import type { TripRequestIntent } from './pages/TripRequestPage'
import { useDynamicStore } from './services/dataStore'
import { doesPackageMatchDestination, getPackageCategory, getPackageLowestPrice } from './components/PackageCategoryCards'

function readSavedTrips(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem('crazy-tours-saved') ?? '[]')
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

const CHUNK_RELOAD_KEY = 'ct-chunk-reload'

const lazyPage = <T extends React.ComponentType<any>>(
  loader: () => Promise<Record<string, T>>,
  exportName: string
) =>
  React.lazy(() =>
    loader()
      .then((module) => {
        try {
          sessionStorage.removeItem(CHUNK_RELOAD_KEY)
        } catch {
          /* Ignore storage errors. */
        }
        return { default: module[exportName] }
      })
      .catch((error) => {
        try {
          const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0')
          const now = Date.now()
          if (!Number.isFinite(lastReload) || now - lastReload > 10_000) {
            sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now))
            window.location.reload()
            return new Promise<never>(() => {})
          }
        } catch {
          /* Ignore storage errors. */
        }
        throw error
      })
  )

class RouteErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="shell py-16 text-center space-y-4">
          <p className="text-base font-semibold text-[#173631]">
            A newer version of this page is available.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 rounded-full bg-[#0b4941] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#072f2b]"
          >
            Reload page
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

const AdminPage = lazyPage(() => import('./pages/AdminPage'), 'AdminPage')
const PackageDetailPage = lazyPage(() => import('./pages/PackageDetailPage'), 'PackageDetailPage')
const DestinationPage = lazyPage(() => import('./pages/DestinationPage'), 'DestinationPage')
const PackagesPage = lazyPage(() => import('./pages/PackagesPage'), 'PackagesPage')
const StaysPage = lazyPage(() => import('./pages/StaysPage'), 'StaysPage')
const RoadTripsPage = lazyPage(() => import('./pages/RoadTripsPage'), 'RoadTripsPage')
const StoriesPage = lazyPage(() => import('./pages/StoriesPage'), 'StoriesPage')
const OffersPage = lazyPage(() => import('./pages/OffersPage'), 'OffersPage')
const AboutPage = lazyPage(() => import('./pages/AboutPage'), 'AboutPage')
const ContactPage = lazyPage(() => import('./pages/ContactPage'), 'ContactPage')
const HelpPage = lazyPage(() => import('./pages/HelpPage'), 'HelpPage')
const ManageBookingPage = lazyPage(() => import('./pages/ManageBookingPage'), 'ManageBookingPage')
const TripRequestPage = lazyPage(() => import('./pages/TripRequestPage'), 'TripRequestPage')
const LegalPage = lazyPage(() => import('./pages/LegalPage'), 'LegalPage')

function normalizeRoute(raw: string): RouteName {
  const cleaned = raw.replace(/^#\/?/, '').trim()
  if (!cleaned) return 'home'
  if (cleaned === 'custom-trip' || cleaned.startsWith('custom-trip/')) {
    const rawSlug = cleaned.slice('custom-trip/'.length).split('?')[0].toLowerCase().trim()
    const targetSlug = !rawSlug || rawSlug === 'himachal' ? 'manali' : rawSlug
    return `destination/${targetSlug}`
  }
  if (cleaned === 'destination/himachal') {
    return 'destination/manali'
  }
  return cleaned as RouteName
}

export default function App() {
  const store = useDynamicStore()

  const getInitialRoute = (): RouteName => normalizeRoute(window.location.hash)

  const [route, setRoute] = useState<RouteName>(getInitialRoute)
  const [introStage, setIntroStage] = useState<'pending' | 'revealing' | 'done'>(
    () => shouldPlaySignatureIntro() ? 'pending' : 'done',
  )
  const revealHomepage = useCallback(() => setIntroStage('revealing'), [])
  const finishIntro = useCallback(() => setIntroStage('done'), [])
  const showIntro = route === 'home' && introStage !== 'done'
  const introPlaying = showIntro && introStage === 'pending'
  const [saved, setSaved] = useState(readSavedTrips)
  const [currency, setCurrency] = useState<Currency>('INR')
  const [toastMessage, setToastMessage] = useState<string>('')
  const toastTimer = useRef<number | undefined>(undefined)

  // Modals state
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false)
  const [currencyModalOpen, setCurrencyModalOpen] = useState(false)
  const [storyViewerOpen, setStoryViewerOpen] = useState(false)
  const [callbackPopupOpen, setCallbackPopupOpen] = useState(false)
  const [activeStory, setActiveStory] = useState<any>(null)
  const [activeReelIndex, setActiveReelIndex] = useState(0)
  const [activeStoryReels, setActiveStoryReels] = useState<InstagramReelItem[] | null>(null)
  const [homeSearchVisible, setHomeSearchVisible] = useState(true)
  const catalogPackages = store.packagesLoaded || store.isLoading ? store.packages : allPackages
  const catalogDestinations = store.destinationsLoaded || store.isLoading ? store.destinations : nationalDestinations
  const catalogReels = store.reels
  const travelSearch = window.history.state?.travelSearch as TravelSearch | undefined
  const packageCategory = (window.history.state?.packageCategory as 'All' | PackageCategory | undefined) ?? 'All'
  const packageId = route.startsWith('package/') ? route.slice(8) : undefined
  const rawDestinationId = route.startsWith('destination/') ? route.slice(12) : undefined
  const destinationId = rawDestinationId === 'himachal' ? 'manali' : rawDestinationId
  const routePackage = catalogPackages.find((pkg) => pkg?.id === packageId)
  const routeDestination = catalogDestinations.find((dest) => dest?.slug === destinationId)
  const activeDetailKey = routePackage
    ? `package:${routePackage.id}`
    : routeDestination
      ? `destination:${routeDestination.slug}`
      : ''
  const tripRequest: TripRequestIntent | undefined = route === 'trip-request' ? window.history.state?.tripRequest : undefined
  const inquiryContext: InquiryContext = routeDestination
    ? { page: route, title: routeDestination.city, destination: routeDestination.city, heading: `Plan a trip to ${routeDestination.city}`, description: `Tell us when you’d like to visit and we’ll help plan your ${routeDestination.city} itinerary.` }
    : routePackage
      ? {
          page: route,
          title: routePackage.title,
          destination: routePackage.place,
          heading: `Enquire about ${routePackage.title}`,
          description: 'Share your travel timing and group size for a quote on this package.',
          contactName: routePackage.contactName,
          contactPhone: routePackage.contactPhone,
        }
      : { page: route, title: route === 'packages' ? 'Holidays & Packages' : undefined, heading: route === 'packages' ? 'Find your holiday package' : 'Where would you like to travel?', description: route === 'packages' ? 'Share your destination and travel dates so we can suggest matching packages.' : 'Tell us where and when you’d like to travel for a tailored itinerary.' }
  const otherPanelOpen = savedDrawerOpen || currencyModalOpen || storyViewerOpen || callbackPopupOpen

  useEffect(() => {
    try { localStorage.setItem('crazy-tours-saved', JSON.stringify(saved)) } catch { /* Storage can be disabled. */ }
  }, [saved])

  useEffect(() => {
    if (!activeDetailKey) {
      setCallbackPopupOpen(false)
      return
    }
    setCallbackPopupOpen(false)
    const timer = window.setTimeout(() => {
      setCallbackPopupOpen(true)
    }, 3000)
    return () => window.clearTimeout(timer)
  }, [activeDetailKey])

  // Sync hash changes
  useEffect(() => {
    const sync = () => {
      setRoute(normalizeRoute(window.location.hash))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  const navigate = (next: RouteName) => {
    const hash = next === 'home' ? '#/' : `#/${next}`
    if (travelSearch && (next.startsWith('package/') || (route === 'trip-request' && next === tripRequest?.returnTo))) {
      window.history.pushState({ travelSearch }, '', hash)
    } else {
      window.location.hash = hash
    }
    setRoute(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const showToast = (msg: string) => {
    window.clearTimeout(toastTimer.current)
    setToastMessage(msg)
    toastTimer.current = window.setTimeout(() => setToastMessage(''), 4500)
  }

  const toggleSaved = (id: string) => {
    setSaved((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const openRequestRoute = (next: 'trip-request' | 'manage-booking', state: object) => {
    window.history.pushState({ ...state, travelSearch }, '', `#/${next}`)
    setRoute(next)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const searchTrips = (criteria: TravelSearch) => {
    window.history.pushState({ travelSearch: criteria }, '', '#/packages')
    setRoute('packages')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const customizeTrip = (category?: PackageCategory) => {
    window.history.pushState({ packageCategory: category ?? 'All' }, '', '#/packages')
    setRoute('packages')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const handleOpenBooking = (
    title: string,
    price: number,
    selectedPackageId?: string,
    customAdults?: number,
    meta?: { tierName?: string; seasonLabel?: string; daysCount?: number },
  ) => {
    const pkg = selectedPackageId
      ? catalogPackages.find((item) => item.id === selectedPackageId)
      : undefined
    const effectiveSearch: TravelSearch | undefined =
      typeof customAdults === 'number' && customAdults > 0
        ? {
            destination: travelSearch?.destination ?? '',
            departure: travelSearch?.departure ?? '',
            adults: Math.min(99, customAdults),
            children: travelSearch?.children ?? 0,
            guests: String(Math.min(99, customAdults)),
          }
        : travelSearch
    const tierSuffix = meta?.tierName
      ? ` · ${meta.tierName}${meta.seasonLabel ? ` (${meta.seasonLabel})` : ''}`
      : ''
    const initialHotelType =
      meta?.tierName && /premium|luxury/i.test(meta.tierName)
        ? 'Luxury 5-Star'
        : meta?.tierName && /plus|deluxe/i.test(meta.tierName)
          ? 'Deluxe'
          : meta?.tierName && /standard/i.test(meta.tierName)
            ? 'Standard'
            : undefined
    const offerCodeMatch = /^Offer:.*\(([A-Z0-9_-]{3,24})\)$/i.exec(title.trim())
    const request: TripRequestIntent = {
      entryId: crypto.randomUUID(),
      packageId: pkg?.id ?? selectedPackageId,
      title,
      price,
      returnTo: route,
      priceUnit: pkg ? getPackageLowestPrice(pkg).perUnit : undefined,
      initialHotelType,
      initialTierName: meta?.tierName,
      initialSeason: meta?.seasonLabel === 'Peak Season' ? 'season' : 'offSeason',
      daysCount: meta?.daysCount ?? pkg?.daysCount,
      initialOfferCode: offerCodeMatch?.[1]?.toUpperCase(),
      image: pkg?.image ?? routeDestination?.image,
      detail: `${pkg?.duration ?? routeDestination?.city ?? ''}${tierSuffix}`.trim(),
      travelSearch: effectiveSearch,
    }
    setSavedDrawerOpen(false)
    openRequestRoute('trip-request', { tripRequest: request })
  }

  const handleOpenStory = (
    story: any,
    index?: number,
    customReels?: InstagramReelItem[],
  ) => {
    setActiveStory(story)
    setActiveStoryReels(customReels ?? null)
    if (typeof index === 'number') {
      setActiveReelIndex(index)
    } else {
      setActiveReelIndex(0)
    }
    setStoryViewerOpen(true)
  }

  // Render current page based on route
  const renderCurrentPage = () => {
    if (route === 'trip-request') {
      return (
        <TripRequestPage
          key={tripRequest?.entryId}
          request={tripRequest}
          packages={catalogPackages}
          offers={store.offers}
          currency={currency}
          navigate={navigate}
          onTrack={(reference) => openRequestRoute('manage-booking', { bookingLookupReference: reference })}
        />
      )
    }

    if ((packageId !== undefined && !routePackage) || (destinationId !== undefined && !routeDestination)) {
      const loading = store.isLoading && (packageId !== undefined ? !store.packagesLoaded : !store.destinationsLoaded)
      return (
        <main className="shell space-y-4 py-16">
          <h1 className="text-4xl">{loading ? 'Loading journey' : 'Journey unavailable'}</h1>
          {!loading && <button type="button" onClick={() => navigate('packages')} className="quote-primary">Browse holiday packages</button>}
        </main>
      )
    }

    if (route === 'packages') {
      return (
        <PackagesPage
          packages={catalogPackages}
          search={travelSearch}
          initialCategory={packageCategory}
          navigate={navigate}
          onBook={handleOpenBooking}
          saved={saved}
          onToggleSave={toggleSaved}
          currency={currency}
        />
      )
    }

    if (routePackage) {
      const pkg = routePackage
      return (
        <PackageDetailPage
          packageItem={pkg}
          allPackages={catalogPackages}
          destinations={catalogDestinations}
          reels={catalogReels}
          navigate={navigate}
          onBook={(title, price, meta) => handleOpenBooking(title, price, pkg.id, undefined, meta)}
          onOpenStory={handleOpenStory}
          saved={saved.includes(pkg.id)}
          onToggleSave={() => toggleSaved(pkg.id)}
          currency={currency}
          onToast={showToast}
        />
      )
    }

    if (routeDestination) {
      const dest = routeDestination
      return (
        <DestinationPage
          key={route}
          destination={dest}
          initialCategory={window.history.state?.packageCategory}
          focusPackages={window.history.state?.focusPackages}
          packages={catalogPackages}
          reels={catalogReels}
          navigate={navigate}
          onBook={handleOpenBooking}
          onOpenStory={handleOpenStory}
          saved={saved.includes(dest.city)}
          onToggleSave={() => toggleSaved(dest.city)}
          currency={currency}
        />
      )
    }

    if (route === 'stays') {
      return <StaysPage navigate={navigate} onBook={handleOpenBooking} currency={currency} />
    }

    if (route === 'road-trips') {
      return <RoadTripsPage navigate={navigate} onBook={handleOpenBooking} />
    }

    if (route === 'stories') {
      return <StoriesPage navigate={navigate} />
    }

    if (route === 'offers') {
      return (
        <OffersPage
          navigate={navigate}
          onToast={showToast}
          onBook={handleOpenBooking}
        />
      )
    }

    if (route === 'about') {
      return <AboutPage navigate={navigate} />
    }

    if (route === 'contact') {
      return <ContactPage />
    }

    if (route === 'help') {
      return <HelpPage />
    }

    if (route === 'manage-booking') {
      return <ManageBookingPage navigate={navigate} initialReference={window.history.state?.bookingLookupReference} />
    }

    if (route === 'terms') {
      return <LegalPage initialTab="terms" navigate={navigate} />
    }

    if (route === 'privacy') {
      return <LegalPage initialTab="privacy" navigate={navigate} />
    }

    // Default fallback to home
    return (
      <HomePage
        onSearch={searchTrips}
        onSearchVisibilityChange={setHomeSearchVisible}
        onCustomize={customizeTrip}
        navigate={navigate}
        saved={saved}
        onToggleSave={toggleSaved}
        onBook={handleOpenBooking}
        currency={currency}
        onToast={showToast}
        onOpenStory={handleOpenStory}
      />
    )
  }

  // Full-screen dedicated Operations Admin Layout
  if (route === 'admin' || route.startsWith('admin/')) {
    return (
      <div className="admin-shell min-h-screen bg-slate-50 text-slate-900 font-sans">
        <React.Suspense
          fallback={
            <div className="flex h-screen w-screen items-center justify-center bg-slate-50">
              <div className="flex flex-col items-center gap-3 text-slate-500">
                <div className="size-8 animate-spin rounded-full border-2 border-slate-300 border-t-slate-800" />
                <span className="text-xs font-semibold uppercase tracking-wider">Loading Operations Console…</span>
              </div>
            </div>
          }
        >
          <AdminPage route={route} navigate={navigate} onToast={showToast} />
        </React.Suspense>
        {toastMessage && (
          <div className="global-toast animate-bounce-in flex items-center gap-3">
            <span>{toastMessage}</span>
            <button
              onClick={() => setToastMessage('')}
              className="p-1 rounded-full hover:bg-white/20"
              aria-label="Dismiss message"
            >
              <Icon name="x" size={14} />
            </button>
          </div>
        )}
      </div>
    )
  }

  const site = introPlaying ? null : (
    <div
      className="travel-site min-h-screen bg-white text-[#173631] font-sans flex flex-col justify-between selection:bg-[#ef4934] selection:text-white"
      inert={showIntro}
    >
      {/* Global Navigation Header */}
      <Header
        currentRoute={route}
        navigate={navigate}
        savedCount={saved.length}
        onOpenSaved={() => setSavedDrawerOpen(true)}
        onOpenCurrency={() => setCurrencyModalOpen(true)}
        currentCurrency={currency}
      />

      {/* Main Routed Page Content */}
      <div className="flex-1">
        <RouteErrorBoundary>
          <React.Suspense fallback={<p role="status" className="shell py-16">Loading journey…</p>}>
            {renderCurrentPage()}
          </React.Suspense>
        </RouteErrorBoundary>
      </div>

      {/* Global Branded Footer */}
      <Footer navigate={navigate} />

      {/* High-Quality WhatsApp Live Concierge Button */}

      {/* Global Toast Alert */}
      {toastMessage && (
        <div className="global-toast animate-bounce-in flex items-center gap-3">
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage('')}
            className="p-1 rounded-full hover:bg-white/20"
            aria-label="Dismiss message"
          >
            <Icon name="x" size={14} />
          </button>
        </div>
      )}

      {/* Saved Trips Drawer */}
      <SavedTripsDrawer
        isOpen={savedDrawerOpen}
        onClose={() => setSavedDrawerOpen(false)}
        savedIds={saved}
        onRemove={toggleSaved}
        onClear={() => {
          setSaved([])
          showToast('Wishlist cleared.')
        }}
        destinations={catalogDestinations}
        packages={catalogPackages}
        navigate={navigate}
        currency={currency}
        onBook={handleOpenBooking}
      />

      {/* Currency & Language Modal */}
      <CurrencyModal
        isOpen={currencyModalOpen}
        onClose={() => setCurrencyModalOpen(false)}
        currentCurrency={currency}
        onSelectCurrency={setCurrency}
        onToast={showToast}
      />

      {/* Social Story Player Modal */}
      <StoryViewerModal
        isOpen={storyViewerOpen}
        onClose={() => {
          setStoryViewerOpen(false)
          setActiveStoryReels(null)
        }}
        story={activeStory}
        reels={activeStoryReels ?? catalogReels}
        currentIndex={activeReelIndex}
        onChangeIndex={setActiveReelIndex}
      />

      {/* Destination / Package Entry Callback Popup */}
      <DestinationCallbackModal
        isOpen={callbackPopupOpen && Boolean(routeDestination || routePackage)}
        onClose={() => setCallbackPopupOpen(false)}
        destination={routeDestination}
        packageItem={routePackage}
        destinations={catalogDestinations}
        currency={currency}
        navigate={navigate}
        onToast={showToast}
      />

      {route !== 'trip-request' && route !== 'manage-booking' && (
        <TripInquiry key={route} context={inquiryContext} paused={otherPanelOpen}
          hideMobileLauncher={route === 'home' && homeSearchVisible}
          destinations={catalogDestinations}
          packages={catalogPackages} />
      )}
    </div>
  )

  return (
    <>
      {site}
      {introPlaying && (
        <link rel="preload" as="image" href={(store.heroSlides[0] ?? heroSlides[0]).image} />
      )}
      {showIntro && <SignatureLogoIntro onReveal={revealHomepage} onFinish={finishIntro} />}
    </>
  )
}
