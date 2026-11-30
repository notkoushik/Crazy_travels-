import { useState, type FormEvent } from 'react'
import { Icon } from '../../../components/Icon'
import type { DestinationCustomizationStop } from '../../../types/travel'

const DURATION_OPTIONS = ['3D / 2N', '4D / 3N', '5D / 4N', '6D / 5N', '7D / 6N'] as const

interface AddonsTabProps {
  addons: DestinationCustomizationStop[]
  onSaveAddon: (addon: DestinationCustomizationStop) => Promise<void>
  onDeleteAddon: (id: string) => Promise<void>
  onToast: (msg: string) => void
}

export function AddonsTab({ addons, onSaveAddon, onDeleteAddon, onToast }: AddonsTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [subtitle, setSubtitle] = useState('')
  const [extraDays, setExtraDays] = useState('1')
  const [extraNights, setExtraNights] = useState('1')
  const [priceDelta, setPriceDelta] = useState('0')
  const [highlightsText, setHighlightsText] = useState('')
  const [allowedDurations, setAllowedDurations] = useState<string[]>([])
  const [search, setSearch] = useState('')
  const [saving, setSaving] = useState(false)

  const resetForm = () => {
    setEditingId(null)
    setName('')
    setSubtitle('')
    setExtraDays('1')
    setExtraNights('1')
    setPriceDelta('0')
    setHighlightsText('')
    setAllowedDurations([])
  }

  const startEdit = (addon: DestinationCustomizationStop) => {
    setEditingId(addon.id)
    setName(addon.name)
    setSubtitle(addon.subtitle ?? '')
    setExtraDays(String(addon.extraDays ?? 1))
    setExtraNights(String(addon.extraNights ?? 1))
    setPriceDelta(String(addon.priceDelta ?? 0))
    setHighlightsText((addon.highlights ?? []).join('\n'))
    setAllowedDurations(addon.allowedDurations ?? [])
    window.scrollTo({ top: 0, behavior: 'smooth' })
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
        subtitle: subtitle.trim() || undefined,
        extraDays: Math.max(0, Number.parseInt(extraDays, 10) || 0),
        extraNights: Math.max(0, Number.parseInt(extraNights, 10) || 0),
        priceDelta: Math.max(0, Math.round(Number(priceDelta) || 0)),
        highlights: highlightsText
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean),
        allowedDurations: allowedDurations.length > 0 ? allowedDurations : undefined,
      })
      onToast(editingId ? `Updated add-on “${cleanName}”.` : `Saved add-on “${cleanName}” to library.`)
      resetForm()
    } catch (err: any) {
      onToast(err?.message || 'Could not save add-on location.')
    } finally {
      setSaving(false)
    }
  }

  const filtered = addons.filter((addon) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      addon.name.toLowerCase().includes(q) ||
      (addon.subtitle ?? '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl text-[#072f2b]">Add-on Locations Library</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create reusable add-on destinations here, then pick them from the dropdown inside any Destination or Tour Package.
          </p>
        </div>
        <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          {addons.length} saved add-on{addons.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Add / Edit Add-on Form */}
      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">
            {editingId ? `Editing: ${name}` : 'Create new add-on location'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline"
            >
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="grid gap-1 text-xs lg:col-span-2">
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
          <label className="grid gap-1 text-xs">
            <span className="font-semibold text-slate-700">Price delta (₹)</span>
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
          <label className="grid gap-1 text-xs">
            <span className="font-semibold text-slate-700">Highlights (one per line)</span>
            <textarea
              rows={2}
              value={highlightsText}
              onChange={(e) => setHighlightsText(e.target.value)}
              placeholder={'Dalai Lama Temple\nBhagsunag Waterfall'}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 resize-y"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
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
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0b4941] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#072f2b] disabled:opacity-60"
          >
            <Icon name="check" size={14} />
            {saving ? 'Saving…' : editingId ? 'Update Add-on' : 'Save Add-on to Library'}
          </button>
        </div>
      </form>

      {/* Search + Saved Add-ons Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search saved add-ons…"
            className="w-full max-w-xs rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
            No add-on locations found. Create one above and it will appear in the dropdown for all Destinations and Packages.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((addon) => (
              <div
                key={addon.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-semibold text-sm text-slate-950">{addon.name}</h4>
                    <span className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                      +{addon.extraDays}D / +{addon.extraNights}N
                    </span>
                  </div>
                  {addon.subtitle && <p className="mt-1 text-xs text-slate-600">{addon.subtitle}</p>}
                  {(addon.priceDelta ?? 0) > 0 && (
                    <p className="mt-1.5 text-xs font-semibold text-emerald-800">
                      +₹{(addon.priceDelta ?? 0).toLocaleString('en-IN')} per booking
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => startEdit(addon)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm(`Delete add-on “${addon.name}” from the library?`)) return
                      await onDeleteAddon(addon.id)
                      onToast(`Deleted add-on “${addon.name}”.`)
                    }}
                    className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
