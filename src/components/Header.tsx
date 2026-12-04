import { useState } from 'react'
import type { Currency, RouteName } from '../types/travel'
import { Icon } from './Icon'
import { buildWhatsAppUrl } from '../utils/contactPhone'
import { CrazyToursLogo } from './CrazyToursLogo'

const navigation = [
  { route: 'home', label: 'Home' },
  { route: 'packages', label: 'Holidays & Packages' },
  { route: 'stays', label: 'Stays & Resorts' },
  { route: 'road-trips', label: 'Road Trips' },
  { route: 'stories', label: 'Travel Stories' },
] as const

interface HeaderProps {
  currentRoute: RouteName
  navigate: (route: RouteName) => void
  savedCount: number
  onOpenSaved: () => void
  onOpenCurrency: () => void
  currentCurrency: Currency
}

export function Header({
  currentRoute,
  navigate,
  savedCount,
  onOpenSaved,
  onOpenCurrency,
  currentCurrency,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleNav = (route: RouteName) => {
    navigate(route)
    setMobileMenuOpen(false)
  }

  const isCurrent = (route: RouteName) =>
    currentRoute === route || (route === 'packages' && currentRoute.startsWith('package/'))

  return (
    <header className="site-header">
      <div className="site-nav-row">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="site-brand"
          aria-label="Crazy Tours Travel home"
        >
          <CrazyToursLogo />
        </button>

        <nav className="site-nav-links" aria-label="Main navigation">
          {navigation.map(({ route, label }) => (
            <button
              key={route}
              type="button"
              onClick={() => handleNav(route)}
              aria-current={isCurrent(route) ? 'page' : undefined}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="site-nav-actions">
          <button
            type="button"
            onClick={onOpenSaved}
            className="site-nav-action site-saved-button"
            aria-label={`${savedCount} saved trips`}
          >
            <Icon name="heart" size={19} />
            {savedCount > 0 && <span className="site-saved-count">{savedCount}</span>}
          </button>
          <button
            type="button"
            onClick={onOpenCurrency}
            className="site-nav-action site-currency-button"
            aria-label={`Display currency (${currentCurrency})`}
            title={`Display currency (${currentCurrency})`}
          >
            <Icon name="globe" size={17} />
          </button>
          <button
            type="button"
            onClick={() => handleNav('manage-booking')}
            className="site-nav-action site-account-button"
            aria-label="Track trip"
          >
            <Icon name="calendar" size={17} />
            <span>Track trip</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="site-nav-action site-menu-toggle"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
          >
            <Icon name={mobileMenuOpen ? 'x' : 'menu'} size={20} />
          </button>
        </div>
      </div>

      <nav id="mobile-navigation" className="site-mobile-menu" hidden={!mobileMenuOpen} aria-label="Mobile navigation">
        <div className="site-mobile-links">
          {navigation.map(({ route, label }) => (
            <button
              key={route}
              type="button"
              onClick={() => handleNav(route)}
              aria-current={isCurrent(route) ? 'page' : undefined}
            >
              {label}
              <Icon name="chevron" size={16} />
            </button>
          ))}
        </div>
        <div className="site-mobile-tools">
          <button type="button" onClick={() => handleNav('manage-booking')}>Manage My Booking</button>
          <button type="button" onClick={() => handleNav('contact')}>Contact Us</button>
          <button type="button" onClick={() => handleNav('help')}>Help Centre</button>
          <a
            href={buildWhatsAppUrl(undefined, 'Hi Crazy Tours Travels, I would like to plan a trip')}
            target="_blank"
            rel="noreferrer"
          >
            <Icon name="whatsapp" size={17} /> WhatsApp
          </a>
          <button type="button" onClick={onOpenCurrency} aria-label={`Display currency (${currentCurrency})`}>
            <Icon name="globe" size={16} /> {currentCurrency}
          </button>
        </div>
      </nav>
    </header>
  )
}
