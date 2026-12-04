import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Icon } from '../../../components/Icon'
import { ImageDropzone } from '../../../components/ImageDropzone'
import { isGoogleMapsLink } from '../../../components/GoogleVerifiedBadge'
import { GalleryEditor } from '../components/GalleryEditor'
import { AdminConfirmDialog } from '../components/AdminConfirmDialog'
import { AdminLoadingOverlay } from '../components/AdminLoadingOverlay'
import type { DestinationCustomizationStop, DestinationItem, PackageItem } from '../../../types/travel'

const DURATION_OPTIONS = ['3D / 2N', '4D / 3N', '5D / 4N', '6D / 5N', '7D / 6N'] as const

interface AddonsTabProps {
  addons: DestinationCustomizationStop[]
  destinations: DestinationItem[]
  packages: PackageItem[]
  onSaveAddon: (addon: DestinationCustomizationStop) => Promise<void>
  onDeleteAddon: (id: string) => Promise<void>
  onToast: (msg: string) => void
}

export function AddonsTab({
  addons,
  destinations,
  packages,
  onSaveAddon,
  onDeleteAddon,
  onToast,
}: AddonsTabProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [destinationSlug, setDestinationSlug] = useState('')
  const [subtitle, setSubtitle] = useState('')
  const [extraDays, setExtraDays] = useState('1')
  const [extraNights, setExtraNights] = useState('1')
  const [priceDelta, setPriceDelta] = useState('0')
  const [image, setImage] = useState('')
  const [gallery, setGallery] = useState<string[]>([])
  const [googleMapsUrl, setGoogleMapsUrl] = useState('')
  const [highlightsText, setHighlightsText] = useState('')
  const [allowedDurations, setAllowedDurations] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [galleryBusy, setGalleryBusy] = useState(false)
  const [search, setSearch] = useState('')
  const [selectedDestFilter, setSelectedDestFilter] = useState('ALL')
  const [saving, setSaving] = useState(false)
  const [loadingMessage, setLoadingMessage] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<DestinationCustomizationStop | null>(null)

  useEffect(() => {
    if (!modalOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) setModalOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [modalOpen, saving])

  // Merge DB addon_locations with any add-ons defined directly inside Destinations or Packages
  const mergedAddons = useMemo(() => {
    const map = new Map<string, DestinationCustomizationStop>()
    const upsert = (stop: DestinationCustomizationStop, fallbackDestSlug?: string) => {
      const key = stop.name.trim().toLowerCase()
      if (!key) return
      const existing = map.get(key)
      map.set(key, {
        ...existing,
        ...stop,
        destinationSlug: stop.destinationSlug || existing?.destinationSlug || fallbackDestSlug,
        image: stop.image || existing?.image,
        gallery: stop.gallery?.length ? stop.gallery : existing?.gallery,
        googleMapsUrl: stop.googleMapsUrl || existing?.googleMapsUrl,
      })
    }
    destinations.forEach((d) => d.customizationOptions?.forEach((stop) => upsert(stop, d.slug)))
    packages.forEach((p) => p.customizationOptions?.forEach((stop) => upsert(stop, p.destinationSlug)))
    addons.forEach((stop) => upsert(stop))
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
  }, [addons, destinations, packages])

  const packagesByAddon = useMemo(() => {
    const result = new Map<string, string[]>()
    for (const pkg of packages) {
      for (const stop of pkg.customizationOptions ?? []) {
        const key = stop.name.trim().toLowerCase()
        if (!key) continue
        const list = result.get(key) ?? []
        list.push(pkg.title)
        result.set(key, list)
      }
    }
    return result
  }, [packages])

  const openCreateModal = () => {
    setEditingId(null)
    setName('')
    setDestinationSlug(selectedDestFilter !== 'ALL' && selectedDestFilter !== 'UNASSIGNED' ? selectedDestFilter : '')
    setSubtitle('')
    setExtraDays('1')
    setExtraNights('1')
    setPriceDelta('0')
    setImage('')
    setGallery([])
    setGoogleMapsUrl('')
    setHighlightsText('')
    setAllowedDurations([])
    setModalOpen(true)
  }

  const openEditModal = (addon: DestinationCustomizationStop) => {
    setEditingId(addon.id)
    setName(addon.name)
    setDestinationSlug(addon.destinationSlug ?? '')
    setSubtitle(addon.subtitle ?? '')
    setExtraDays(String(addon.extraDays ?? 1))
    setExtraNights(String(addon.extraNights ?? 1))
    setPriceDelta(String(addon.priceDelta ?? 0))
    setImage(addon.image ?? '')
    setGallery(addon.gallery ?? [])
    setGoogleMapsUrl(addon.googleMapsUrl ?? '')
    setHighlightsText((addon.highlights ?? []).join('\n'))
    setAllowedDurations(addon.allowedDurations ?? [])
    setModalOpen(true)
  }

  const toggleDuration = (label: string) => {
    setAllowedDurations((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    )
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const cleanName = name.trim()
    if (!cleanName) {
      onToast('Add-on location name is required.')
      return
    }
    const trimmedMap = googleMapsUrl.trim()
    if (trimmedMap && !isGoogleMapsLink(trimmedMap)) {
      onToast('Enter a valid https:// Google Maps share link or leave it blank.')
      return
    }
    setSaving(true)
    try {
      const slug =
        cleanName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || `addon-${Date.now()}`
      await onSaveAddon({
        id: editingId ?? slug,
        name: cleanName,
        destinationSlug: destinationSlug || undefined,
        subtitle: subtitle.trim() || undefined,
        extraDays: Math.max(0, Number.parseInt(extraDays, 10) || 0),
        extraNights: Math.max(0, Number.parseInt(extraNights, 10) || 0),
        priceDelta: Math.max(0, Math.round(Number(priceDelta) || 0)),
        image: image.trim() || undefined,
        gallery: gallery.length > 0 ? gallery : undefined,
        googleMapsUrl: trimmedMap || undefined,
        highlights: highlightsText
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean),
        allowedDurations: allowedDurations.length > 0 ? allowedDurations : undefined,
      })
      onToast(editingId ? `Updated add-on “${cleanName}”.` : `Saved add-on “${cleanName}” to library.`)
      setModalOpen(false)
    } catch (err: any) {
      onToast(err?.message || 'Could not save add-on location.')
    } finally {
      setSaving(false)
    }
  }

  const filtered = mergedAddons.filter((addon) => {
    const matchesDest =
      selectedDestFilter === 'ALL'
        ? true
        : selectedDestFilter === 'UNASSIGNED'
          ? !addon.destinationSlug
          : addon.destinationSlug === selectedDestFilter
    if (!matchesDest) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      addon.name.toLowerCase().includes(q) ||
      (addon.subtitle ?? '').toLowerCase().includes(q)
    )
  })

  const groupedByDestination = useMemo(() => {
    const groups = new Map<string, { label: string; items: DestinationCustomizationStop[] }>()
    for (const dest of destinations) {
      groups.set(dest.slug, { label: `${dest.city} (${dest.state})`, items: [] })
    }
    groups.set('UNASSIGNED', { label: 'General / Multi-Destination', items: [] })

    for (const addon of filtered) {
      const key = addon.destinationSlug && groups.has(addon.destinationSlug) ? addon.destinationSlug : 'UNASSIGNED'
      groups.get(key)!.items.push(addon)
    }
    return Array.from(groups.entries()).filter(([, group]) => group.items.length > 0)
  }, [filtered, destinations])

  const validMapLink = googleMapsUrl.trim() ? isGoogleMapsLink(googleMapsUrl.trim()) : false
  const linkedCount = mergedAddons.filter((a) => (packagesByAddon.get(a.name.trim().toLowerCase())?.length ?? 0) > 0).length

  return (
    <div className="space-y-6">
      {/* Header + Primary CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl text-[#072f2b]">Add-on Locations Library</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Organised by destination. Upload photos, attach Google Maps links, and pick them from the dropdown inside any Destination or Tour Package.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0b4941] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#072f2b] transition-colors"
        >
          <Icon name="plus" size={15} />
          <span>New Add-on Location</span>
        </button>
      </div>

      {/* Quick Overview Metrics */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">Total Add-ons</span>
          <span className="mt-0.5 block text-xl font-bold text-[#072f2b]">{mergedAddons.length}</span>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">Destinations</span>
          <span className="mt-0.5 block text-xl font-bold text-blue-700">{groupedByDestination.length}</span>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">Linked to Packages</span>
          <span className="mt-0.5 block text-xl font-bold text-emerald-700">{linkedCount}</span>
        </div>
      </div>

      {/* Destination Filter Pills + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedDestFilter('ALL')}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
              selectedDestFilter === 'ALL'
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            All ({mergedAddons.length})
          </button>
          {destinations.map((dest) => {
            const count = mergedAddons.filter((a) => a.destinationSlug === dest.slug).length
            if (count === 0) return null
            return (
              <button
                key={dest.slug}
                type="button"
                onClick={() => setSelectedDestFilter(dest.slug)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  selectedDestFilter === dest.slug
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {dest.city} ({count})
              </button>
            )
          })}
          {mergedAddons.some((a) => !a.destinationSlug) && (
            <button
              type="button"
              onClick={() => setSelectedDestFilter('UNASSIGNED')}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                selectedDestFilter === 'UNASSIGNED'
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              General ({mergedAddons.filter((a) => !a.destinationSlug).length})
            </button>
          )}
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search add-on locations…"
          className="w-full sm:w-64 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0b4941]"
        />
      </div>

      {/* Categorized Add-ons Grid */}
      {groupedByDestination.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-700">No add-on locations found.</p>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b4941] px-4 py-2 text-xs font-semibold text-white hover:bg-[#072f2b]"
          >
            <Icon name="plus" size={14} /> Create your first add-on
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByDestination.map(([groupKey, group]) => (
            <section key={groupKey} className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h3 className="text-sm font-bold text-[#072f2b] flex items-center gap-2">
                  <Icon name="map" size={15} className="text-blue-600" />
                  <span>{group.label}</span>
                </h3>
                <span className="text-xs font-semibold text-slate-500">
                  {group.items.length} add-on{group.items.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((addon) => {
                  const linkedPackages = packagesByAddon.get(addon.name.trim().toLowerCase()) ?? []
                  return (
                    <article
                      key={addon.id + addon.name}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs hover:border-slate-300 transition-all"
                    >
                      {addon.image ? (
                        <img
                          src={addon.image}
                          alt={addon.name}
                          className="h-32 w-full object-cover border-b border-slate-100"
                        />
                      ) : (
                        <div className="h-20 w-full bg-gradient-to-r from-slate-50 to-blue-50/60 border-b border-slate-100 px-4 flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                            <Icon name="map" size={14} className="text-blue-500" />
                            No cover photo yet
                          </span>
                          <button
                            type="button"
                            onClick={() => openEditModal(addon)}
                            className="text-[11px] font-semibold text-blue-700 hover:underline"
                          >
                            + Add photo
                          </button>
                        </div>
                      )}

                      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-semibold text-sm text-slate-950">{addon.name}</h4>
                            <span className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                              +{addon.extraDays}D / +{addon.extraNights}N
                            </span>
                          </div>
                          {addon.subtitle && <p className="text-xs text-slate-600 line-clamp-2">{addon.subtitle}</p>}
                          <div className="flex flex-wrap items-center gap-1.5">
                            {(addon.priceDelta ?? 0) > 0 && (
                              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                +₹{(addon.priceDelta ?? 0).toLocaleString('en-IN')}
                              </span>
                            )}
                            {addon.googleMapsUrl && (
                              <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                                Maps Link ✓
                              </span>
                            )}
                            {(addon.gallery?.length ?? 0) > 0 && (
                              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                                +{addon.gallery!.length} photos
                              </span>
                            )}
                          </div>
                          {linkedPackages.length > 0 && (
                            <p className="text-[11px] text-slate-500">
                              Used in: <span className="font-medium text-slate-700">{linkedPackages.join(', ')}</span>
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => openEditModal(addon)}
                            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(addon)}
                            className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Focused Create / Edit Add-on Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="addon-modal-heading"
          onClick={(event) => {
            if (event.target === event.currentTarget && !saving) setModalOpen(false)
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
              <div>
                <h3 id="addon-modal-heading" className="font-serif text-xl text-[#072f2b]">
                  {editingId ? `Edit Add-on: ${name}` : 'New Add-on Location'}
                </h3>
                <p className="text-xs text-slate-500">
                  Changes sync across the Add-ons Library and dropdown pickers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                aria-label="Close add-on editor"
                className="grid size-8 place-items-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100"
              >
                <Icon name="x" size={16} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className="grid gap-1 text-xs sm:col-span-2">
                  <span className="font-semibold text-slate-700">Location name *</span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Dharamshala & McLeodganj"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="grid gap-1 text-xs sm:col-span-2">
                  <span className="font-semibold text-slate-700">Destination category</span>
                  <select
                    value={destinationSlug}
                    onChange={(e) => setDestinationSlug(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    <option value="">General / All Destinations</option>
                    {destinations.map((dest) => (
                      <option key={dest.slug} value={dest.slug}>
                        {dest.city} ({dest.state})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1 text-xs">
                  <span className="font-semibold text-slate-700">Extra days</span>
                  <input
                    type="number"
                    min={0}
                    value={extraDays}
                    onChange={(e) => setExtraDays(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="grid gap-1 text-xs">
                  <span className="font-semibold text-slate-700">Extra nights</span>
                  <input
                    type="number"
                    min={0}
                    value={extraNights}
                    onChange={(e) => setExtraNights(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="grid gap-1 text-xs sm:col-span-2">
                  <span className="font-semibold text-slate-700">Price delta (₹ INR)</span>
                  <input
                    type="number"
                    min={0}
                    value={priceDelta}
                    onChange={(e) => setPriceDelta(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1 text-xs">
                  <span className="font-semibold text-slate-700">Subtitle / Route note</span>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="e.g. Dalai Lama Temple, Bhagsunag & Naddi"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <div className="space-y-1">
                  <label className="grid gap-1 text-xs">
                    <span className="font-semibold text-slate-700">Google Maps share link (optional)</span>
                    <input
                      type="url"
                      value={googleMapsUrl}
                      onChange={(e) => setGoogleMapsUrl(e.target.value)}
                      placeholder="https://maps.app.goo.gl/…"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </label>
                  {googleMapsUrl.trim() && (
                    <p className={`text-[11px] font-medium ${validMapLink ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {validMapLink ? '✓ Valid Google Maps link' : 'Enter a valid https:// Google Maps share link'}
                    </p>
                  )}
                </div>
              </div>

              <label className="grid gap-1 text-xs">
                <span className="font-semibold text-slate-700">Highlights (one per line)</span>
                <textarea
                  rows={3}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  placeholder={'Dalai Lama Temple\nBhagsunag Waterfall'}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 resize-y"
                />
              </label>

              <div className="grid gap-4 lg:grid-cols-2">
                <ImageDropzone
                  value={image}
                  onChange={setImage}
                  onUploadingChange={setUploading}
                  label="Add-on cover photo (upload from device or paste URL)"
                />
                <GalleryEditor
                  cover={image}
                  value={gallery}
                  onChange={setGallery}
                  onBusyChange={setGalleryBusy}
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-600 mr-1">Allowed durations (optional):</span>
                {DURATION_OPTIONS.map((label) => {
                  const active = allowedDurations.includes(label)
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => toggleDuration(label)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'border-[#0b4941] bg-[#0b4941] text-white'
                          : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
                      }`}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploading || galleryBusy}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0b4941] px-5 py-2 text-xs font-semibold text-white hover:bg-[#072f2b] disabled:opacity-60"
              >
                <Icon name="check" size={14} />
                {saving ? 'Saving…' : uploading || galleryBusy ? 'Uploading photo…' : editingId ? 'Save Changes' : 'Save Add-on'}
              </button>
            </div>
          </form>
        </div>
      )}

      <AdminConfirmDialog
        open={Boolean(pendingDelete)}
        entityType="Add-on Location"
        itemName={pendingDelete?.name || ''}
        detail={pendingDelete?.subtitle}
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          const target = pendingDelete
          setPendingDelete(null)
          if (!target) return
          setLoadingMessage(`Deleting add-on “${target.name}”…`)
          try {
            await onDeleteAddon(target.id)
            onToast(`Deleted add-on “${target.name}”.`)
          } catch (err: any) {
            onToast(`Failed to delete add-on: ${err?.message || 'Unknown error'}`)
          } finally {
            setLoadingMessage(null)
          }
        }}
      />

      <AdminLoadingOverlay
        open={Boolean(loadingMessage || saving)}
        title={loadingMessage || 'Saving add-on location…'}
      />
    </div>
  )
}
