import React from 'react'
import { Currency, RouteName } from '../types/travel'
import { Icon } from '../components/Icon'
import { HotelComingSoonShowcase } from '../components/HotelComingSoonShowcase'

interface StaysPageProps {
  navigate: (route: RouteName) => void
  onBook: (title: string, price: number) => void
  currency: Currency
}

export function StaysPage({ navigate }: StaysPageProps) {
  return (
    <main className="bg-white pb-24 pt-6">
      {/* Hero Banner */}
      <section className="shell-wide mb-12">
        <div
          className="rounded-3xl p-8 sm:p-14 text-white relative overflow-hidden shadow-xl bg-cover bg-center"
          style={{
            backgroundImage: `linear-gradient(90deg, rgba(7,47,43,.92), rgba(7,47,43,.6)), url(https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1900&q=88)`,
          }}
        >
          <div className="max-w-2xl relative z-10">
            <span className="text-[#ef4934] font-bold text-xs uppercase tracking-widest flex items-center gap-2 mb-3">
              <Icon name="bed" size={16} /> Stays &amp; Resorts · Coming Soon
            </span>
            <h1 className="text-3xl sm:text-5xl font-serif text-white font-normal mb-4">
              Stays &amp; hotel listings are coming soon.
            </h1>
            <p className="text-[#dce9e6] text-sm sm:text-base leading-relaxed">
              We do not have standalone hotel details or direct stay requests open yet. Our stays directory is arriving soon—meanwhile, you can explore our complete holiday packages with hotel accommodation included.
            </p>
          </div>
        </div>
      </section>

      {/* Stays Coming Soon Showcase */}
      <section className="shell">
        <HotelComingSoonShowcase
          onBrowsePackages={() => navigate('packages')}
        />
      </section>
    </main>
  )
}
