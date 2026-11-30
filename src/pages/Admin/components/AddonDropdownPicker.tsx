import { useState } from 'react'
import { Icon } from '../../../components/Icon'
import type { DestinationCustomizationStop } from '../../../types/travel'

interface AddonDropdownPickerProps {
  library: DestinationCustomizationStop[]
  selected: DestinationCustomizationStop[]
  onChange: (next: DestinationCustomizationStop[]) => void
  onOpenAddonsPage?: () => void
  emptyMessage?: string
}

export function AddonDropdownPicker({
  library,
  selected,
  onChange,
  onOpenAddonsPage,
  emptyMessage = 'No add-ons linked yet. Pick one from the dropdown above.',
}: AddonDropdownPickerProps) {
  const [chosenId, setChosenId] = useState('')

  const available = library.filter(
    (item) => !selected.some((s) => s.name.trim().toLowerCase() === item.name.trim().toLowerCase())
  )

  const addById = (id: string) => {
    const match = library.find((item) => item.id === id)
    if (!match) return
    if (selected.some((s) => s.name.trim().toLowerCase() === match.name.trim().toLowerCase())) return
    onChange([...selected, match])
    setChosenId('')
  }

  const move = (index: number, offset: number) => {
    const target = index + offset
    if (target < 0 || target >= selected.length) return
    const next = [...selected]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    onChange(next)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2.5 rounded-xl border border-blue-100 bg-blue-50/45 p-3.5">
        <label className="grid flex-1 min-w-[220px] gap-1 text-xs">
          <span className="font-semibold text-slate-800">Select from saved Add-on Locations</span>
          <select
            value={chosenId}
            onChange={(e) => {
              const val = e.target.value
              setChosenId(val)
              if (val) addById(val)
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="">
              {available.length > 0
                ? `Choose an add-on location (${available.length} available)…`
                : 'All saved add-ons are already linked'}
            </option>
            {available.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} (+{item.extraDays ?? 0}D / +{item.extraNights ?? 0}N
                {(item.priceDelta ?? 0) > 0 ? ` · +₹${(item.priceDelta ?? 0).toLocaleString('en-IN')}` : ''})
              </option>
            ))}
          </select>
        </label>

        {onOpenAddonsPage && (
          <button
            type="button"
            onClick={onOpenAddonsPage}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-600 hover:text-white transition-colors"
          >
            <Icon name="plus" size={14} /> Manage Add-ons Library
          </button>
        )}
      </div>

      {selected.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-5 text-center text-xs text-slate-500">
          {emptyMessage}
        </p>
      ) : (
        <div className="space-y-2">
          {selected.map((stop, idx) => (
            <div
              key={stop.id + idx}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-2xs"
            >
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 truncate">{stop.name}</p>
                <p className="text-[11px] text-slate-500 truncate">
                  +{stop.extraDays ?? 0}D / +{stop.extraNights ?? 0}N
                  {(stop.priceDelta ?? 0) > 0 ? ` · +₹${(stop.priceDelta ?? 0).toLocaleString('en-IN')}` : ''}
                  {stop.subtitle ? ` · ${stop.subtitle}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => move(idx, -1)}
                  className="rounded px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                  aria-label={`Move ${stop.name} up`}
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={idx === selected.length - 1}
                  onClick={() => move(idx, 1)}
                  className="rounded px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                  aria-label={`Move ${stop.name} down`}
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => onChange(selected.filter((_, i) => i !== idx))}
                  className="rounded px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
