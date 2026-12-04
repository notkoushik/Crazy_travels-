import React from 'react'
import { Icon } from '../../../components/Icon'

interface AdminConfirmDialogProps {
  open: boolean
  entityType: string
  itemName: string
  detail?: string
  onCancel: () => void
  onConfirm: () => void
}

export function AdminConfirmDialog({
  open,
  entityType,
  itemName,
  detail,
  onCancel,
  onConfirm,
}: AdminConfirmDialogProps) {
  if (!open) return null

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="admin-confirm-title"
      aria-describedby="admin-confirm-desc"
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs font-inter"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
        <div className="flex items-start gap-3.5">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-red-50 border border-red-200 text-red-600">
            <Icon name="trash" size={20} />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <h2 id="admin-confirm-title" className="text-base font-bold text-slate-950 font-inter-tight">
              Do you want to delete this {entityType.toLowerCase()}?
            </h2>
            <p id="admin-confirm-desc" className="text-xs leading-relaxed text-slate-600">
              This will permanently remove the selected record from your live website and database.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50/70 px-4 py-3 space-y-0.5">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-red-700">
            {entityType} to delete
          </span>
          <p className="text-sm font-bold text-slate-950 break-words">{itemName}</p>
          {detail && <p className="font-mono text-[11px] text-slate-500 break-all">{detail}</p>}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-red-700"
          >
            <Icon name="trash" size={14} />
            <span>Yes, Delete {entityType}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
