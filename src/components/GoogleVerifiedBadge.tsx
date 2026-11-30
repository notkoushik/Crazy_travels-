import React from 'react'

interface GoogleVerifiedBadgeProps {
  rating?: number
  reviewsCount?: number
  mapsUrl?: string
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

export function isGoogleMapsLink(value?: string) {
  if (!value) return false
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password) return false
    const google = /^(?:www\.)?google\.(?:com|[a-z]{2}|(?:co|com)\.[a-z]{2})$/.test(url.hostname)
    return url.hostname === 'maps.app.goo.gl' || url.hostname === 'maps.google.com' ||
      (url.hostname === 'goo.gl' && url.pathname.startsWith('/maps')) ||
      (google && /^\/maps(?:\/|$)/.test(url.pathname))
  } catch {
    return false
  }
}

export function GoogleVerifiedBadge({
  rating,
  reviewsCount,
  mapsUrl,
  className = '',
  size = 'md',
}: GoogleVerifiedBadgeProps) {
  if (rating == null || !Number.isFinite(rating) || rating < 1 || rating > 5 || !reviewsCount || reviewsCount < 1 || !isGoogleMapsLink(mapsUrl)) return null

  const sizeClasses = {
    sm: 'px-2 py-1 text-[10px] gap-1.5',
    md: 'px-3 py-1.5 text-xs gap-2',
    lg: 'px-4 py-2 text-sm gap-2.5',
  }

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-3.5 h-3.5',
    lg: 'w-4 h-4',
  }

  const starSizes = {
    sm: 'text-[10px]',
    md: 'text-xs',
    lg: 'text-sm',
  }

  return (
    <a
      href={mapsUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      className={`inline-flex items-center rounded-full bg-blue-50/90 backdrop-blur-md border border-blue-200 shadow-2xs hover:shadow-xs hover:border-blue-300 transition-all font-inter group ${sizeClasses[size]} ${className}`}
      title="See reviews on Google Maps"
    >
      {/* Official Google Brand Icon */}
      <svg className={`${iconSizes[size]} flex-none`} viewBox="0 0 24 24">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        />
      </svg>

      <div className="flex items-center gap-1.5 leading-none">
        <span className="font-bold text-slate-900 font-mono tracking-tight font-inter-tight">
          {rating.toFixed(1)}
        </span>
        <span aria-hidden="true" className={`text-amber-500 font-bold ${starSizes[size]}`}>
          ★
        </span>
        <span className="text-slate-500 font-medium">
          ({reviewsCount.toLocaleString('en-IN')})
        </span>
      </div>

      <span className="text-slate-400 group-hover:text-slate-700 transition-colors">↗</span>
    </a>
  )
}

export function GoogleMapsLocationCard({
  title,
  subtitle,
  rating,
  reviewsCount,
  mapsUrl,
  className = '',
}: {
  title: string
  subtitle?: string
  rating?: number
  reviewsCount?: number
  mapsUrl?: string
  className?: string
}) {
  if (!isGoogleMapsLink(mapsUrl)) return null
  const hasRating =
    rating != null && Number.isFinite(rating) && rating >= 1 && rating <= 5 && !!reviewsCount && reviewsCount >= 1

  return (
    <a
      href={mapsUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`group flex items-center justify-between gap-3 rounded-2xl border border-blue-200/80 bg-blue-50/60 p-3.5 transition-all hover:border-blue-300 hover:bg-blue-50 ${className}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white border border-blue-100 shadow-2xs">
          <svg className="size-5" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#1A73E8" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" />
            <circle cx="12" cy="9" r="2.5" fill="#FFFFFF" />
          </svg>
        </span>
        <div className="min-w-0">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-blue-700">
            Google Maps Location
          </span>
          <p className="truncate text-sm font-semibold text-slate-900">{title}</p>
          <p className="truncate text-xs text-slate-600">
            {hasRating
              ? `${rating.toFixed(1)} ★ (${reviewsCount.toLocaleString('en-IN')} Google reviews)`
              : subtitle || 'View pinned location, directions & photos'}
          </p>
        </div>
      </div>
      <span className="shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 border border-blue-200 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600 transition-colors">
        Open Map ↗
      </span>
    </a>
  )
}
