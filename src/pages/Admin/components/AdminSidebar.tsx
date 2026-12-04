import React from 'react'
import { AdminTab } from '../types'
import { Icon } from '../../../components/Icon'
import type { IconName } from '../../../types/travel'

interface AdminSidebarProps {
  activeTab: AdminTab
  setActiveTab: (tab: AdminTab) => void
  destinationsCount: number
  addonsCount: number
  packagesCount: number
  staysCount: number
  bookingsCount: number
  newInquiriesCount: number
  offersCount: number
}

interface SidebarItem {
  id: AdminTab
  label: string
  icon: IconName
  badge?: string | number
  badgeTone?: 'amber' | 'blue' | 'neutral'
}

export function AdminSidebar({
  activeTab,
  setActiveTab,
  destinationsCount,
  addonsCount,
  packagesCount,
  staysCount,
  bookingsCount,
  newInquiriesCount,
  offersCount,
}: AdminSidebarProps) {
  const groups: Array<{ title: string; items: SidebarItem[] }> = [
    {
      title: 'Overview',
      items: [{ id: 'dashboard', label: 'Dashboard', icon: 'barChart' }],
    },
    {
      title: 'Website',
      items: [
        {
          id: 'storefront',
          label: 'Homepage Editor',
          icon: 'sparkle',
          badge: '7 Sections',
          badgeTone: 'amber',
        },
      ],
    },
    {
      title: 'Catalog',
      items: [
        { id: 'destinations', label: 'Destinations', icon: 'map', badge: destinationsCount },
        { id: 'addons', label: 'Add-on Stops', icon: 'plus', badge: addonsCount },
        { id: 'packages', label: 'Tour Packages', icon: 'compass', badge: packagesCount },
        { id: 'stays', label: 'Stays & Hotels', icon: 'hotel', badge: staysCount },
        { id: 'reels', label: 'Video Reels', icon: 'instagram', badge: 10 },
      ],
    },
    {
      title: 'Customers',
      items: [
        {
          id: 'bookings',
          label: 'Bookings',
          icon: 'calendar',
          badge: bookingsCount > 0 ? bookingsCount : undefined,
        },
        {
          id: 'inquiries',
          label: 'Trip Inquiries',
          icon: 'messageSquare',
          badge: newInquiriesCount > 0 ? `${newInquiriesCount} new` : undefined,
          badgeTone: 'blue',
        },
        { id: 'offers', label: 'Offers', icon: 'tag', badge: offersCount },
      ],
    },
  ]

  const renderBadge = (item: SidebarItem, isActive: boolean) => {
    if (item.badge === undefined) return null
    if (item.badgeTone === 'amber') {
      return (
        <span
          className={`shrink-0 whitespace-nowrap px-2 py-0.5 rounded-md text-[10px] font-semibold ${
            isActive
              ? 'bg-amber-500/20 text-amber-200'
              : 'bg-amber-50 text-amber-700 border border-amber-200/70'
          }`}
        >
          {item.badge}
        </span>
      )
    }
    if (item.badgeTone === 'blue') {
      return (
        <span className="shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-semibold">
          {item.badge}
        </span>
      )
    }
    return (
      <span
        className={`shrink-0 whitespace-nowrap px-2 py-0.5 rounded-md text-[11px] font-semibold tabular-nums ${
          isActive ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-600'
        }`}
      >
        {item.badge}
      </span>
    )
  }

  return (
    <aside className="hidden w-64 shrink-0 flex-col justify-between gap-4 overflow-y-auto border-r border-slate-200/80 bg-white px-3.5 py-5 md:flex">
      <div className="space-y-5">
        {groups.map((group) => (
          <div key={group.title}>
            <div className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {group.title}
            </div>
            <nav className="space-y-1">
              {group.items.map((item) => {
                const isActive = activeTab === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        name={item.icon}
                        size={16}
                        className={`shrink-0 ${
                          isActive
                            ? item.badgeTone === 'amber'
                              ? 'text-amber-400'
                              : 'text-white'
                            : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate whitespace-nowrap">{item.label}</span>
                    </span>
                    {renderBadge(item, isActive)}
                  </button>
                )
              })}
            </nav>
          </div>
        ))}
      </div>

      <div className="pt-3 border-t border-slate-100">
        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors ${
            activeTab === 'settings'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Icon name="settings" size={16} className={activeTab === 'settings' ? 'text-white' : 'text-slate-400'} />
          <span className="whitespace-nowrap">System &amp; Sync</span>
        </button>
      </div>
    </aside>
  )
}
