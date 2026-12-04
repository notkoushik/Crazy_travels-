import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  BookingSubmission,
  DestinationItem,
  InquirySubmission,
  OfferItem,
  PackageItem,
  StayItem,
} from '../../types/travel'
import { useDynamicStore } from '../../services/dataStore'
import { AdminPageProps, AdminTab } from './types'

// Components
import { AdminHeader } from './components/AdminHeader'
import { AdminSidebar } from './components/AdminSidebar'
import { AdminLoginScreen } from './components/AdminLoginScreen'

// Tabs
import { DashboardTab } from './tabs/DashboardTab'
import { DestinationsTab } from './tabs/DestinationsTab'
import { AddonsTab } from './tabs/AddonsTab'
import { PackagesTab } from './tabs/PackagesTab'
import { StaysTab } from './tabs/StaysTab'
import { BookingsTab } from './tabs/BookingsTab'
import { InquiriesTab } from './tabs/InquiriesTab'
import { OffersTab } from './tabs/OffersTab'
import { ReelsTab } from './tabs/ReelsTab'
import { SettingsTab } from './tabs/SettingsTab'
import { StorefrontStudioPage } from './tabs/StorefrontStudioPage'

import { DestinationEditor } from './components/DestinationEditor'
import { PackageEditor } from './components/PackageEditor'
import { StayEditor } from './components/StayEditor'
import { OfferModal } from './modals/OfferModal'
import { AdminConfirmDialog } from './components/AdminConfirmDialog'
import { AdminLoadingOverlay } from './components/AdminLoadingOverlay'

// Audit Views
import { BookingAuditView } from './components/BookingAuditView'
import { InquiryAuditView } from './components/InquiryAuditView'

const adminTabs = {
  dashboard: 'Dashboard',
  destinations: 'Destinations',
  addons: 'Add-on Locations',
  packages: 'Tour packages',
  stays: 'Stays & hotels',
  bookings: 'Bookings',
  inquiries: 'Inquiries',
  offers: 'Offers',
  reels: 'Instagram Reels',
  storefront: 'Storefront Studio',
  settings: 'Database sync',
} satisfies Record<AdminTab, string>

function AdminDashboardContent({
  route,
  navigate,
  onToast,
  onLogout,
}: {
  route: AdminPageProps['route']
  navigate: AdminPageProps['navigate']
  onToast: AdminPageProps['onToast']
  onLogout: () => void
}) {
  const store = useDynamicStore()
  const [, tab, mode, recordId] = route.split('/')
  const activeTab = (Object.keys(adminTabs) as AdminTab[]).find((item) => item === tab) ?? 'dashboard'
  const editorOpen = (mode === 'new' || mode === 'edit') && ['packages', 'stays', 'destinations'].includes(activeTab)
  const auditBookingId = activeTab === 'bookings' && mode === 'view' && recordId ? decodeURIComponent(recordId) : null
  const auditInquiryId = activeTab === 'inquiries' && mode === 'view' && recordId ? decodeURIComponent(recordId) : null
  const auditOpen = Boolean(auditBookingId || auditInquiryId)
  const setActiveTab = (next: AdminTab) => navigate(next === 'dashboard' ? 'admin' : `admin/${next}`)
  const closeEditor = () => setActiveTab(activeTab)
  const openBookingAudit = (booking: BookingSubmission) =>
    navigate(`admin/bookings/view/${encodeURIComponent(booking.bookingId)}`)
  const openInquiryAudit = (inquiry: InquirySubmission) =>
    navigate(`admin/inquiries/view/${encodeURIComponent(inquiry.id)}`)
  const workArea = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    workArea.current?.scrollTo({ top: 0, behavior: 'instant' })
  }, [route])

  const [stayFilter, setStayFilter] = useState('All')

  const [editingOffer, setEditingOffer] = useState<OfferItem | null>(null)
  const [isNewOffer, setIsNewOffer] = useState(false)
  const [loadingAction, setLoadingAction] = useState<string | null>(null)
  const [deleteDialog, setDeleteDialog] = useState<{
    entityType: string
    itemName: string
    detail?: string
    onConfirm: () => Promise<void>
  } | null>(null)

  const runWithLoading = async <T,>(label: string, fn: () => Promise<T>): Promise<T> => {
    setLoadingAction(label)
    try {
      return await fn()
    } finally {
      setLoadingAction(null)
    }
  }

  const auditBooking = auditBookingId ? store.bookings.find((b) => b.bookingId === auditBookingId) ?? null : null
  const auditInquiry = auditInquiryId ? store.inquiries.find((i) => i.id === auditInquiryId) ?? null : null

  // Booking status filter
  const [bookingFilter, setBookingFilter] = useState<string>('ALL')

  // Computed statistics
  const totalRevenue = store.stats.totalRevenueINR
  const confirmedBookingsCount = store.bookings.filter(
    (b) => b.status === 'Confirmed' || b.status === 'Voucher Issued'
  ).length
  const newInquiriesCount = store.inquiries.filter((inq) => inq.status === 'New').length

  // Handlers - Destinations
  const handleSaveDestination = async (dest: DestinationItem) => {
    await runWithLoading(`Saving destination “${dest.city}”…`, async () => {
      await store.saveDestination(dest)
      onToast(`Destination “${dest.city}” saved.`)
      if (window.location.hash.replace(/^#\/?/, '') === route) closeEditor()
    })
  }

  const handleDeleteDestination = (dest: DestinationItem) => {
    setDeleteDialog({
      entityType: 'Destination',
      itemName: dest.city,
      detail: dest.slug,
      onConfirm: async () => {
        await runWithLoading(`Deleting destination “${dest.city}”…`, async () => {
          try {
            await store.deleteDestination(dest.slug)
            onToast(`Deleted destination "${dest.city}"`)
          } catch (err: any) {
            onToast(`Failed to delete: ${err.message}`)
          }
        })
      },
    })
  }

  // Handlers - Packages
  const handleSavePackage = async (pkg: PackageItem) => {
    await runWithLoading(`Saving package “${pkg.title}”…`, async () => {
      await store.savePackage(pkg)
      onToast(`Package “${pkg.title}” saved.`)
      if (window.location.hash.replace(/^#\/?/, '') === route) closeEditor()
    })
  }

  const handleDeletePackage = (pkg: PackageItem) => {
    setDeleteDialog({
      entityType: 'Package',
      itemName: pkg.title,
      detail: pkg.id,
      onConfirm: async () => {
        await runWithLoading(`Deleting package “${pkg.title}”…`, async () => {
          try {
            await store.deletePackage(pkg.id)
            onToast(`Deleted package "${pkg.title}"`)
          } catch (err: any) {
            onToast(`Failed to delete package: ${err.message}`)
          }
        })
      },
    })
  }

  // Handlers - Stays
  const handleSaveStay = async (stay: StayItem) => {
    await runWithLoading(`Saving hotel stay “${stay.name}”…`, async () => {
      await store.saveStay(stay)
      onToast(`Property “${stay.name}” saved.`)
      if (window.location.hash.replace(/^#\/?/, '') === route) closeEditor()
    })
  }

  const handleDeleteStay = (stay: StayItem) => {
    setDeleteDialog({
      entityType: 'Hotel Stay',
      itemName: stay.name,
      detail: stay.city,
      onConfirm: async () => {
        await runWithLoading(`Deleting hotel stay “${stay.name}”…`, async () => {
          try {
            await store.deleteStay(stay.id)
            onToast(`Deleted stay "${stay.name}"`)
          } catch (err: any) {
            onToast(`Failed to delete stay: ${err.message}`)
          }
        })
      },
    })
  }

  // Handlers - Offers
  const handleSaveOffer = async (offer: OfferItem) => {
    await runWithLoading(`Saving promo offer “${offer.code}”…`, async () => {
      try {
        await store.saveOffer(offer)
        onToast(`Promotion "${offer.code}" saved to database!`)
        setEditingOffer(null)
      } catch (err: any) {
        onToast(`Failed to save offer: ${err.message}`)
      }
    })
  }

  const handleDeleteOffer = (offer: OfferItem) => {
    setDeleteDialog({
      entityType: 'Promo Offer',
      itemName: `${offer.title} (${offer.code})`,
      detail: offer.discountText,
      onConfirm: async () => {
        await runWithLoading(`Deleting promo offer “${offer.code}”…`, async () => {
          try {
            await store.deleteOffer(offer.id)
            onToast(`Deleted offer "${offer.code}"`)
          } catch (err: any) {
            onToast(`Failed to delete offer: ${err.message}`)
          }
        })
      },
    })
  }

  const handleOpenNewOffer = () => {
    setEditingOffer({
      id: `offer-${Date.now()}`,
      code: 'ROYAL15',
      title: 'Summer Palace Retreat',
      discountText: 'Flat 15% Off',
      discountType: 'percentage',
      discountValue: 15,
      tag: 'Limited Time',
      validTill: '',
      description: 'Exclusive seasonal concession for couples and family departures.',
      minBooking: 'Min. Booking ₹25,000',
      image:
        'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1200&q=88',
    })
    setIsNewOffer(true)
  }

  // Handlers - Bookings & Inquiries Status & Dedicated Audit
  const handleUpdateBookingStatus = async (
    bookingId: string,
    status: BookingSubmission['status']
  ) => {
    await runWithLoading(`Updating booking ${bookingId}…`, async () => {
      try {
        await store.updateBookingStatus(bookingId, status)
        onToast(`Booking ${bookingId} updated to "${status}"`)
      } catch (err: any) {
        onToast(`Failed to update booking: ${err.message}`)
      }
    })
  }

  const handleSaveBookingAudit = async (
    bookingId: string,
    status: BookingSubmission['status'],
    updates: Parameters<typeof store.updateBookingStatus>[2]
  ) => {
    await runWithLoading(`Saving booking audit ${bookingId}…`, async () => {
      try {
        await store.updateBookingStatus(bookingId, status, updates)
        onToast(`Booking ${bookingId} audit saved (${status})`)
      } catch (err: any) {
        onToast(`Failed to save booking audit: ${err.message}`)
        throw err
      }
    })
  }

  const handleUpdateInquiryStatus = async (id: string, status: InquirySubmission['status']) => {
    await runWithLoading(`Updating inquiry ${id}…`, async () => {
      try {
        await store.updateInquiryStatus(id, status)
        onToast(`Inquiry ${id} updated in PostgreSQL as ${status}!`)
      } catch (err: any) {
        onToast(`Failed to update inquiry: ${err.message}`)
      }
    })
  }

  const handleSaveInquiryAudit = async (
    id: string,
    status: InquirySubmission['status'],
    updates: Parameters<typeof store.updateInquiryStatus>[2]
  ) => {
    await runWithLoading(`Saving lead audit ${id}…`, async () => {
      try {
        await store.updateInquiryStatus(id, status, updates)
        onToast(`Lead ${id} audit saved (${status})`)
      } catch (err: any) {
        onToast(`Failed to save lead audit: ${err.message}`)
        throw err
      }
    })
  }

  const handleResetData = async () => {
    await runWithLoading('Syncing database catalog…', async () => {
      const updated = await store.refresh()
      if (!updated.isDatabaseConnected) throw new Error('The database is unavailable.')
    })
  }

  const renderInventoryEditor = () => {
    const isNew = mode === 'new'
    const matchesId = (id: string) => encodeURIComponent(id) === recordId

    if (activeTab === 'destinations') {
      const destination = store.destinations.find(({ slug }) => matchesId(slug))
      if (isNew || destination) return <DestinationEditor key={route} destination={destination} onBack={closeEditor} onSave={handleSaveDestination} />
    }
    if (activeTab === 'packages') {
      const pkg = store.packages.find(({ id }) => matchesId(id))
      if (isNew || pkg) return <PackageEditor key={route} pkg={pkg} destinations={store.destinations} onBack={closeEditor} onSave={handleSavePackage} />
    }
    if (activeTab === 'stays') {
      const stay = store.stays.find(({ id }) => matchesId(id))
      if (isNew || stay) return <StayEditor key={route} stay={stay} onBack={closeEditor} onSave={handleSaveStay} />
    }

    return (
      <div className="mx-auto max-w-5xl rounded-xl border border-slate-200 bg-white p-6">
        <h1 className="text-lg font-semibold">{store.isLoading ? 'Loading listing…' : 'Listing unavailable'}</h1>
        <button type="button" onClick={closeEditor} className="mt-3 text-sm font-semibold text-emerald-900 hover:underline">Back to list</button>
      </div>
    )
  }

  return (
    <div className="admin-panel-root flex h-dvh flex-col overflow-hidden bg-slate-50 text-slate-900 font-inter antialiased selection:bg-slate-900 selection:text-white">
      {/* Top Admin Header */}
      <AdminHeader
        navigate={navigate}
        isDatabaseConnected={store.isDatabaseConnected}
        onLogout={onLogout}
      />

      <div className="shrink-0 border-b border-slate-200 bg-white px-4 py-2 md:hidden">
        <select aria-label="Admin section" value={activeTab} onChange={(event) => setActiveTab(event.target.value as AdminTab)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800">
          {Object.entries(adminTabs).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </div>

      {/* Main Admin Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Modular Sidebar */}
        <AdminSidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          destinationsCount={store.destinations.length}
          addonsCount={store.addons.length}
          packagesCount={store.packages.length}
          staysCount={store.stays.length}
          bookingsCount={store.bookings.length}
          newInquiriesCount={newInquiriesCount}
          offersCount={store.offers.length}
        />

        {/* Dynamic Center Work Area */}
        <main ref={workArea} className="min-w-0 flex-1 overflow-y-auto scroll-pb-24 p-4 sm:p-6 lg:p-8">
          {editorOpen && renderInventoryEditor()}

          {activeTab === 'dashboard' && (
            <DashboardTab
              totalRevenue={totalRevenue}
              confirmedBookingsCount={confirmedBookingsCount}
              newInquiriesCount={newInquiriesCount}
              destinationsCount={store.destinations.length}
              bookings={store.bookings}
              inquiries={store.inquiries}
              setActiveTab={setActiveTab}
              setSelectedBooking={openBookingAudit}
              setSelectedInquiry={openInquiryAudit}
              onAddNewDestination={() => navigate('admin/destinations/new')}
              onAddNewPackage={() => navigate('admin/packages/new')}
            />
          )}

          {activeTab === 'destinations' && !editorOpen && (
            <DestinationsTab
              destinations={store.destinations}
              onAddNewDestination={() => navigate('admin/destinations/new')}
              onEditDestination={(dest) => navigate(`admin/destinations/edit/${encodeURIComponent(dest.slug)}`)}
              onDeleteDestination={handleDeleteDestination}
            />
          )}

          {activeTab === 'addons' && (
            <AddonsTab
              addons={store.addons}
              destinations={store.destinations}
              packages={store.packages}
              onSaveAddon={store.saveAddon}
              onDeleteAddon={store.deleteAddon}
              onToast={onToast}
            />
          )}

          {activeTab === 'packages' && !editorOpen && (
            <PackagesTab
              packages={store.packages}
              destinations={store.destinations}
              onAddNewPackage={() => navigate('admin/packages/new')}
              onEditPackage={(pkg) => navigate(`admin/packages/edit/${encodeURIComponent(pkg.id)}`)}
              onDeletePackage={handleDeletePackage}
            />
          )}

          {activeTab === 'stays' && !editorOpen && (
            <StaysTab
              stays={store.stays}
              stayFilter={stayFilter}
              setStayFilter={setStayFilter}
              onAddNewStay={() => navigate('admin/stays/new')}
              onEditStay={(stay) => navigate(`admin/stays/edit/${encodeURIComponent(stay.id)}`)}
              onDeleteStay={handleDeleteStay}
            />
          )}

          {activeTab === 'bookings' && (
            auditBooking ? (
              <BookingAuditView
                booking={auditBooking}
                packages={store.packages}
                onBack={() => setActiveTab('bookings')}
                onNavigateDashboard={() => setActiveTab('dashboard')}
                onNavigate={navigate}
                onSaveAudit={handleSaveBookingAudit}
                onToast={onToast}
              />
            ) : auditBookingId ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
                <p className="text-base font-bold text-slate-900">Booking {auditBookingId} not found</p>
                <p className="mt-1 text-sm text-slate-500">It may have been removed or is still loading.</p>
                <button
                  type="button"
                  onClick={() => setActiveTab('bookings')}
                  className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  Back to Bookings
                </button>
              </div>
            ) : (
              <BookingsTab
                bookings={store.bookings}
                bookingFilter={bookingFilter}
                setBookingFilter={setBookingFilter}
                onSelectBooking={openBookingAudit}
                onUpdateBookingStatus={handleUpdateBookingStatus}
              />
            )
          )}

          {activeTab === 'inquiries' && (
            auditInquiry ? (
              <InquiryAuditView
                inquiry={auditInquiry}
                packages={store.packages}
                onBack={() => setActiveTab('inquiries')}
                onNavigateDashboard={() => setActiveTab('dashboard')}
                onNavigate={navigate}
                onSaveAudit={handleSaveInquiryAudit}
                onToast={onToast}
              />
            ) : auditInquiryId ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
                <p className="text-base font-bold text-slate-900">Lead {auditInquiryId} not found</p>
                <p className="mt-1 text-sm text-slate-500">It may have been removed or is still loading.</p>
                <button
                  type="button"
                  onClick={() => setActiveTab('inquiries')}
                  className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  Back to Custom Leads
                </button>
              </div>
            ) : (
              <InquiriesTab
                inquiries={store.inquiries}
                onUpdateInquiryStatus={handleUpdateInquiryStatus}
                onSelectInquiry={openInquiryAudit}
              />
            )
          )}

          {activeTab === 'offers' && (
            <OffersTab
              offers={store.adminOffers}
              onAddNewOffer={handleOpenNewOffer}
              onEditOffer={(offer) => {
                setEditingOffer(offer)
                setIsNewOffer(false)
              }}
              onDeleteOffer={handleDeleteOffer}
            />
          )}

          {activeTab === 'reels' && (
            <ReelsTab
              reels={store.reels}
              onSaveReel={store.saveReel}
              onDeleteReel={store.deleteReel}
              onToast={onToast}
            />
          )}

          {activeTab === 'storefront' && (
            <StorefrontStudioPage
              storefront={store.storefront}
              destinations={store.destinations}
              packages={store.packages}
              stays={store.stays}
              reviews={store.reviews}
              onSaveSpecial={store.saveSpecial}
              onSaveBoardFeature={store.saveBoardFeature}
              onSaveBrandPillars={store.saveBrandPillars}
              onSaveTrustStats={store.saveTrustStats}
              onSaveSectionHeader={store.saveSectionHeader}
              onSaveCuratedSelection={store.saveCuratedSelection}
              onSaveDestination={handleSaveDestination}
              onToast={onToast}
              navigate={navigate}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              isDatabaseConnected={store.isDatabaseConnected}
              destinationsCount={store.destinations.length}
              packagesCount={store.packages.length}
              staysCount={store.stays.length}
              bookingsCount={store.bookings.length}
              inquiriesCount={store.inquiries.length}
              offersCount={store.adminOffers.length}
              onRefresh={handleResetData}
              lastSyncedAt={store.lastSyncedAt}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      {editingOffer && (
        <OfferModal
          offer={editingOffer}
          isNew={isNewOffer}
          onClose={() => setEditingOffer(null)}
          onSave={handleSaveOffer}
          onChange={setEditingOffer}
        />
      )}

      <AdminConfirmDialog
        open={Boolean(deleteDialog)}
        entityType={deleteDialog?.entityType || 'Item'}
        itemName={deleteDialog?.itemName || ''}
        detail={deleteDialog?.detail}
        onCancel={() => setDeleteDialog(null)}
        onConfirm={async () => {
          const target = deleteDialog
          setDeleteDialog(null)
          if (target) await target.onConfirm()
        }}
      />

      <AdminLoadingOverlay
        open={Boolean(loadingAction)}
        title={loadingAction || 'Working…'}
      />

    </div>
  )
}

export function AdminPage({ route, navigate, onToast }: AdminPageProps) {
  const store = useDynamicStore()
  const [authenticated, setIsAuthenticated] = useState<boolean>(() => store.isAdminAuthenticated())
  const [path, params] = route.split('?', 2)
  const resetToken = path === 'admin/reset-password'
    ? new URLSearchParams(params).get('token') || ''
    : undefined
  const isAuthenticated = resetToken === undefined && authenticated && store.isAdminAuthenticated()

  useEffect(() => {
    if (!isAuthenticated) return
    const sync = () => {
      store.fetchAdminData().catch((err) => console.warn('Admin data sync:', err.message))
    }
    sync()
    window.addEventListener('focus', sync)
    const refresh = window.setInterval(sync, 30_000)
    return () => {
      window.removeEventListener('focus', sync)
      window.clearInterval(refresh)
    }
  }, [isAuthenticated, route])

  // If not authenticated, render secure Authorization Gate
  if (!isAuthenticated) {
    return (
      <AdminLoginScreen
        key={resetToken === undefined ? 'sign-in' : 'reset-password'}
        resetToken={resetToken}
        onLoginSuccess={() => {
          setIsAuthenticated(true)
          store.fetchAdminData().catch(console.error)
        }}
        navigate={navigate}
        onToast={onToast}
      />
    )
  }

  return (
    <AdminDashboardContent
      route={route}
      navigate={navigate}
      onToast={onToast}
      onLogout={() => {
        store.adminLogout()
        setIsAuthenticated(false)
        onToast('Operations Console locked. Customer records cleared from memory.')
      }}
    />
  )
}
