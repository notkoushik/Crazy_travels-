import React from 'react'

interface AdminLoadingOverlayProps {
  open: boolean
  title?: string
  subtitle?: string
}

export function AdminLoadingOverlay({
  open,
  title = 'Processing request…',
  subtitle = 'Syncing changes with the live database. Please wait.',
}: AdminLoadingOverlayProps) {
  if (!open) return null

  return (
    <div
      role="status"
      aria-live="assertive"
      aria-busy="true"
      className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs font-inter"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl text-center space-y-3.5">
        <div className="mx-auto relative size-11">
          <div className="absolute inset-0 rounded-full border-4 border-slate-200" />
          <div className="absolute inset-0 rounded-full border-4 border-t-[#0b4941] border-r-transparent border-b-transparent border-l-transparent animate-spin" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-bold text-slate-950 font-inter-tight break-words">{title}</p>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
      </div>
    </div>
  )
}
