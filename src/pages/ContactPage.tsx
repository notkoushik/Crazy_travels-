import React, { useState } from 'react'
import { Icon } from '../components/Icon'
import { buildMailtoUrl, buildTelUrl, buildWhatsAppUrl, PRIMARY_CONTACT_EMAIL } from '../utils/contactPhone'
import { officeLocations } from '../data/travelData'
import { dataStore } from '../services/dataStore'

export function ContactPage() {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('South India & Kerala Desk')
  const [message, setMessage] = useState('')
  const [reference, setReference] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const id = await dataStore.addInquiry({
        fullName: name, phone, email: '', preferredDestination: '', travelMonth: '',
        travelersCount: '', budgetPerPerson: '', tripType: 'Callback',
        sourcePage: 'contact', sourceTitle: city, notes: message,
      })
      setReference(id)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'We could not save your message. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="bg-white pb-24 pt-6">
      {/* Banner */}
      <section className="shell-wide mb-12">
        <div className="bg-[#072f2b] rounded-3xl p-8 sm:p-14 text-white relative overflow-hidden shadow-xl">
          <div className="max-w-2xl relative z-10">
            <span className="text-[#ffd0c7] font-bold text-xs uppercase tracking-widest flex items-center gap-2 mb-3">
              <Icon name="pin" size={16} /> Stores & Worldwide Support
            </span>
            <h1 className="text-3xl sm:text-5xl font-serif text-white font-normal mb-4">
              We’re here, wherever your journey leads.
            </h1>
            <p className="text-[#dce9e6] text-sm sm:text-base leading-relaxed">
              Connect with our dedicated Kerala, Himachal, and Kashmir travel desks on WhatsApp for instant itineraries, or reach us by email anytime.
            </p>
          </div>
        </div>
      </section>

      {/* Offices & Form Grid */}
      <section className="shell">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Left 2 Cols: 3 Regional Travel Desks */}
          <div className="lg:col-span-2 space-y-6">
            <div className="section-heading">
              <div>
                <span className="kicker">Dedicated trip desks</span>
                <h2>Our Regional Travel Desks</h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {officeLocations.map((loc) => (
                <div
                  key={loc.city}
                  className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <span className="w-8 h-8 rounded-lg bg-[#ef4934]/10 text-[#ef4934] flex items-center justify-center font-bold">
                      <Icon name="pin" size={18} />
                    </span>
                    <h3 className="font-bold text-base text-gray-900">{loc.city}</h3>
                    <p className="text-xs text-gray-600 leading-relaxed">{loc.address}</p>
                  </div>
                  <div className="pt-3 border-t border-gray-100 space-y-2 text-xs text-gray-700">
                    <a href={buildTelUrl(loc.phone)} className="block font-bold text-[#0b4941] hover:underline">
                      📞 {loc.phone}
                    </a>
                    <a href={buildMailtoUrl(`Inquiry - ${loc.city}`)} className="block text-gray-500 text-[11px] hover:text-[#0b4941] truncate">
                      ✉️ {loc.email}
                    </a>
                    <p className="text-gray-600 text-[10px]">⏰ {loc.hours}</p>
                    <div className="pt-1 flex items-center gap-2">
                      <a
                        href={buildWhatsAppUrl(loc.phone, `Hello Crazy Tours Travels (${loc.city}), I would like to plan a trip.`)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1c8a53] hover:bg-[#157042] px-3 py-2 text-[11px] font-bold text-white transition-colors"
                      >
                        <Icon name="whatsapp" size={14} />
                        <span>WhatsApp</span>
                      </a>
                      <a
                        href={buildMailtoUrl(`Trip Inquiry - ${loc.city}`)}
                        aria-label={`Send email to ${PRIMARY_CONTACT_EMAIL}`}
                        title={`Send email to ${PRIMARY_CONTACT_EMAIL}`}
                        className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 p-2 text-[#0b4941] transition-colors"
                      >
                        <Icon name="mail" size={13} />
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* WhatsApp & Email Concierge Banner */}
            <div className="bg-[#0b4941] p-8 rounded-3xl text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-md">
              <div className="space-y-1 text-center sm:text-left">
                <span className="text-[10px] uppercase font-bold text-[#ffd0c7] tracking-widest block">
                  Instant Concierge Support
                </span>
                <h4 className="text-xl font-bold font-serif">WhatsApp &amp; Call: +91 86889 15489 · +91 79895 15104</h4>
                <p className="text-xs text-[#dce9e6]">Email: {PRIMARY_CONTACT_EMAIL} · Available 24/7 for travelers</p>
              </div>
              <div className="flex items-center gap-2.5 flex-none">
                <a
                  href={buildWhatsAppUrl(undefined, 'Hello Crazy Tours Travels')}
                  target="_blank"
                  rel="noreferrer"
                  className="px-6 py-3 rounded-full bg-green-700 hover:bg-green-800 text-white font-bold text-xs flex items-center gap-2 shadow-lg"
                >
                  <Icon name="whatsapp" size={16} />
                  <span>Chat on WhatsApp</span>
                </a>
                <a
                  href={buildMailtoUrl('Trip Inquiry - Crazy Tours Travels')}
                  aria-label={`Send email to ${PRIMARY_CONTACT_EMAIL}`}
                  title={`Send email to ${PRIMARY_CONTACT_EMAIL}`}
                  className="p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 flex items-center justify-center transition-colors"
                >
                  <Icon name="mail" size={14} />
                </a>
              </div>
            </div>
          </div>

          {/* Right Form: Inquire / Send Message */}
          <div>
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-xl space-y-5 sticky top-[calc(var(--site-nav-height)+1.5rem)]">
              {reference ? (
                <div role="status" className="text-center py-8 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-green-100 text-green-700 flex items-center justify-center mx-auto">
                    <Icon name="check" size={24} />
                  </div>
                  <h4 className="font-bold text-lg text-gray-900">Message Received!</h4>
                  <p className="text-xs text-gray-600">
                    Reference {reference}. The {city} team will review your callback request.
                  </p>
                  <button
                    onClick={() => { setReference(''); setMessage('') }}
                    className="mt-4 px-5 py-2 rounded-xl bg-[#0b4941] text-white text-xs font-bold"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <span className="text-[10px] uppercase font-bold text-[#b33326] tracking-widest block">
                    Fast Callback Service
                  </span>
                  <h3 className="font-serif font-bold text-xl text-gray-900">Send Us a Message</h3>

                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-bold uppercase text-gray-500 mb-1">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      id="contact-name"
                      autoComplete="name"
                      maxLength={120}
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Ananya Roy"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#ef4934]"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-phone" className="block text-xs font-bold uppercase text-gray-500 mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      id="contact-phone"
                      autoComplete="tel"
                      maxLength={45}
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#ef4934]"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-branch" className="block text-xs font-bold uppercase text-gray-500 mb-1">
                      Nearest Branch
                    </label>
                    <select
                      id="contact-branch"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none"
                    >
                      <option>South India &amp; Kerala Desk</option>
                      <option>Himachal &amp; Manali Desk</option>
                      <option>Kashmir &amp; North India Desk</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="block text-xs font-bold uppercase text-gray-500 mb-1">
                      What can we help you with?
                    </label>
                    <textarea
                      id="contact-message"
                      rows={3}
                      maxLength={1200}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell us about your upcoming trip dates, destinations, or questions..."
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#ef4934]"
                    />
                  </div>

                  {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-3 rounded-xl bg-[#bf392a] hover:bg-[#a82e22] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-[#ef4934]/30 transition-all"
                  >
                    <span>{busy ? 'Saving request…' : 'Request Callback'}</span>
                    <Icon name="arrow" size={15} />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
