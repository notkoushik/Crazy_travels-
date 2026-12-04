import React from 'react'
import { RouteName } from '../types/travel'
import { Icon } from './Icon'
import { CrazyToursLogo } from './CrazyToursLogo'
import { buildMailtoUrl, buildTelUrl, PRIMARY_CONTACT_EMAIL, SUPPORTED_WHATSAPP_NUMBERS } from '../utils/contactPhone'

interface FooterProps {
  navigate: (route: RouteName) => void
}

export function Footer({ navigate }: FooterProps) {
  return (
    <footer className="site-footer bg-[#07274d] text-[#dbe8f7] pt-16 pb-12 border-t border-[#0e4d92]">
      <div className="shell">
        <div className="bg-[#0e4d92]/45 rounded-3xl p-8 mb-16 border border-white/10 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="max-w-xl text-center lg:text-left">
            <h3 className="footer-newsletter-title text-white mb-2">
              Plan your trip with a travel specialist
            </h3>
            <p className="text-sm leading-relaxed text-[#c9dcf2]">
              Request a callback for help choosing an itinerary, stay, or departure date.
            </p>
          </div>
          <button type="button" onClick={() => navigate('contact')}
            className="px-6 py-3 rounded-xl bg-[#c83c2c] hover:bg-[#ae3224] text-white font-semibold text-sm flex items-center gap-2">
            Request a callback <Icon name="arrow" size={16} />
          </button>
        </div>

        {/* 5-Column Navigation Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-white/10">
          {/* Col 1: Brand Info & Accreditation */}
          <div className="lg:col-span-2 space-y-4 pr-4">
            <button onClick={() => navigate('home')} aria-label="Crazy Tours Travels home" className="flex items-center text-left group">
              <CrazyToursLogo size={42} showWordmark={true} light={true} />
            </button>
            <p className="text-sm text-[#dce9e6]/75 leading-relaxed">
              Travel made genuinely human. Curated departures, verified heritage properties, private chauffeur
              transfers, and 24/7 dedicated local concierge support across India and beyond.
            </p>
            <div className="pt-2 text-xs text-[#dce9e6]/90 space-y-1.5">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <Icon name="phone" size={14} className="text-[#ef4934] shrink-0" />
                <span>24/7 Concierge:</span>
                {SUPPORTED_WHATSAPP_NUMBERS.map((num, idx) => (
                  <React.Fragment key={num.digits}>
                    {idx > 0 && <span className="text-white/40">|</span>}
                    <a href={buildTelUrl(num.digits)} className="font-bold hover:underline whitespace-nowrap">
                      {num.display}
                    </a>
                  </React.Fragment>
                ))}
              </p>
              <p className="flex items-center gap-2">
                <Icon name="mail" size={13} className="text-[#ef4934]" />
                <a href={buildMailtoUrl('Inquiry - Crazy Tours Travels')} className="hover:underline">{PRIMARY_CONTACT_EMAIL}</a>
              </p>
              <p className="flex items-center gap-2">
                <Icon name="pin" size={14} className="text-[#ef4934]" />
                <span>Kerala, Himachal &amp; Kashmir Travel Desks</span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-3">
              {/* Official IATA Accredited Vector Seal */}
              <div className="inline-flex items-center gap-3 rounded-xl bg-white px-3.5 py-2 shadow-md">
                <svg viewBox="0 0 64 64" className="size-10 shrink-0" role="img" aria-label="IATA Accredited Seal">
                  <circle cx="32" cy="32" r="30" fill="#003f7d" />
                  <circle cx="32" cy="32" r="27" fill="none" stroke="#ffffff" strokeWidth="1.2" opacity="0.85" />
                  <ellipse cx="32" cy="32" rx="11" ry="21" fill="none" stroke="#60a5fa" strokeWidth="1.4" />
                  <path d="M12 24h40M11 32h42M12 40h40" stroke="#60a5fa" strokeWidth="1.2" opacity="0.85" />
                  <rect x="13" y="25" width="38" height="14" rx="3" fill="#ffffff" />
                  <text
                    x="32"
                    y="36"
                    textAnchor="middle"
                    fill="#003f7d"
                    fontFamily="Arial, Helvetica, sans-serif"
                    fontWeight="900"
                    fontSize="11.5"
                    letterSpacing="1.2"
                  >
                    IATA
                  </text>
                </svg>
                <div className="leading-tight text-[#07274d]">
                  <strong className="block text-[11px] font-extrabold uppercase tracking-wider">IATA Accredited</strong>
                  <span className="block text-[9px] font-semibold uppercase tracking-wider text-[#475569]">Accredited Travel Agent</span>
                </div>
              </div>

              {/* Official AP Govt & GST Registered Vector Seal */}
              <div className="inline-flex items-center gap-3 rounded-xl bg-white px-3.5 py-2 shadow-md">
                <svg viewBox="0 0 64 64" className="size-10 shrink-0" role="img" aria-label="AP Govt & GST Registered Seal">
                  <circle cx="32" cy="32" r="30" fill="#064e3b" />
                  <circle cx="32" cy="32" r="27" fill="none" stroke="#fcd34d" strokeWidth="1.3" />
                  <path
                    d="M32 11 49 17.5v13c0 10.6-7 18.8-17 22.5-10-3.7-17-11.9-17-22.5v-13L32 11Z"
                    fill="#ffffff"
                  />
                  <path
                    d="M32 14.5 45.5 19.6v10.6c0 8.5-5.6 15.1-13.5 18.2-7.9-3.1-13.5-9.7-13.5-18.2V19.6L32 14.5Z"
                    fill="#065f46"
                  />
                  <path
                    d="M25.5 29.5h13M27 33h10M32 20.5l2.2 4.5h4.8l-3.8 3 1.4 4.7-4.6-2.8-4.6 2.8 1.4-4.7-3.8-3h4.8l2.2-4.5Z"
                    fill="#fcd34d"
                  />
                  <rect x="17" y="36.5" width="30" height="9" rx="2" fill="#022c22" />
                  <text
                    x="32"
                    y="43"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontFamily="Arial, Helvetica, sans-serif"
                    fontWeight="800"
                    fontSize="6.5"
                    letterSpacing="0.8"
                  >
                    AP GOVT
                  </text>
                </svg>
                <div className="leading-tight text-[#07274d]">
                  <strong className="block text-[11px] font-extrabold uppercase tracking-wider">AP Govt &amp; GST</strong>
                  <span className="block text-[9px] font-semibold uppercase tracking-wider text-[#065f46]">Registered With GST</span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href="https://www.instagram.com/crazytourstravels/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow @crazytourstravels on Instagram"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:border-[#ef4934] transition-colors"
              >
                <Icon name="instagram" size={14} className="text-[#ef4934]" />
                <span>@crazytourstravels</span>
              </a>
              <a
                href="https://www.instagram.com/crazy_traveller_11/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow @crazy_traveller_11 on Instagram"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:border-[#ef4934] transition-colors"
              >
                <Icon name="instagram" size={14} className="text-[#ef4934]" />
                <span>@crazy_traveller_11</span>
              </a>
            </div>
          </div>

          {/* Col 2: Discover */}
          <div className="space-y-3">
            <h4 className="footer-nav-heading text-white">Discover</h4>
            <ul className="footer-nav-links space-y-2">
              <li>
                <button onClick={() => navigate('packages')} className="hover:text-white transition-colors">
                  All Holiday Packages
                </button>
              </li>
              <li>
                <button onClick={() => navigate('stays')} className="hover:text-white transition-colors">
                  Stays &amp; Resorts (Coming Soon)
                </button>
              </li>
              <li>
                <button onClick={() => navigate('road-trips')} className="hover:text-white transition-colors">
                  Scenic Road Expeditions
                </button>
              </li>
              <li>
                <button onClick={() => navigate('destination/manali')} className="hover:text-white transition-colors">
                  Manali &amp; Kullu Valley
                </button>
              </li>
              <li>
                <button onClick={() => navigate('destination/kasol')} className="hover:text-white transition-colors">
                  Kasol &amp; Parvati Valley
                </button>
              </li>
              <li>
                <button onClick={() => navigate('destination/shimla')} className="hover:text-white transition-colors">
                  Shimla &amp; Kufri Escapes
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Plan & Customize */}
          <div className="space-y-3">
            <h4 className="footer-nav-heading text-white">Plan &amp; design</h4>
            <ul className="footer-nav-links space-y-2">
              <li>
                <button onClick={() => navigate('destination/manali')} className="text-[#ef4934] font-semibold hover:text-white transition-colors">
                  ✦ Customize Manali &amp; Himachal
                </button>
              </li>
              <li>
                <button onClick={() => navigate('offers')} className="text-[#ef4934] font-semibold hover:underline">
                  Crazy Deals & Vouchers
                </button>
              </li>
              <li>
                <button onClick={() => navigate('stories')} className="hover:text-white transition-colors">
                  The Travel Journal
                </button>
              </li>
              <li>
                <button onClick={() => navigate('manage-booking')} className="hover:text-white transition-colors">
                  Manage My Booking
                </button>
              </li>
              <li>
                <button onClick={() => navigate('contact')} className="hover:text-white transition-colors">
                  Find Nearest Branch
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: Support & Legal */}
          <div className="space-y-3">
            <h4 className="footer-nav-heading text-white">Company &amp; trust</h4>
            <ul className="footer-nav-links space-y-2">
              <li>
                <button onClick={() => navigate('about')} className="hover:text-white transition-colors">
                  About Crazy Tours Travels
                </button>
              </li>
              <li>
                <button onClick={() => navigate('help')} className="hover:text-white transition-colors">
                  Help Centre & FAQs
                </button>
              </li>
              <li>
                <button onClick={() => navigate('contact')} className="hover:text-white transition-colors">
                  Contact Us
                </button>
              </li>
              <li>
                <button onClick={() => navigate('terms')} className="hover:text-white transition-colors">
                  Booking Terms & Conditions
                </button>
              </li>
              <li>
                <button onClick={() => navigate('privacy')} className="hover:text-white transition-colors">
                  Privacy Policy & Data Security
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Disclaimer */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[#afc7c1] gap-4">
          <p>© 2026 Crazy Tours Travels All rights reserved. GST & Ministry of Tourism registered.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <button onClick={() => navigate('terms')} className="hover:underline">
              Terms & Conditions
            </button>
            <button onClick={() => navigate('privacy')} className="hover:underline">
              Privacy Policy
            </button>
            <button onClick={() => navigate('help')} className="hover:underline">
              Refund Policies
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
