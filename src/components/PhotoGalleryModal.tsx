import { useEffect, useState } from 'react'
import { CatalogPhoto } from './CatalogPhoto'
import { Icon } from './Icon'

interface PhotoGalleryModalProps {
  title: string
  photos: string[]
  initialIndex?: number | null
  onClose: () => void
}

export function PhotoGalleryModal({
  title,
  photos,
  initialIndex = null,
  onClose,
}: PhotoGalleryModalProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(initialIndex)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (activeIndex !== null && photos.length > 1) {
          setActiveIndex(null)
        } else {
          onClose()
        }
      } else if (activeIndex !== null && event.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? 0 : (prev + 1) % photos.length))
      } else if (activeIndex !== null && event.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev === null ? 0 : (prev - 1 + photos.length) % photos.length))
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeIndex, photos.length, onClose])

  return (
    <div
      className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex flex-col p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} photo gallery`}
      onClick={onClose}
    >
      {/* Top Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 text-white pb-4 border-b border-white/15 shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-serif font-normal text-white truncate">
            {title}
          </h2>
          <p className="text-xs text-white/65">
            {activeIndex !== null
              ? `Photo ${activeIndex + 1} of ${photos.length}`
              : `All ${photos.length} ${photos.length === 1 ? 'photo' : 'photos'}`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeIndex !== null && photos.length > 1 && (
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors"
            >
              <Icon name="grid" size={14} />
              <span>View all ({photos.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gallery"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
          >
            <Icon name="x" size={18} />
          </button>
        </div>
      </div>

      {/* Content: Grid of all images OR Single Lightbox */}
      {activeIndex === null ? (
        <div
          className="flex-1 overflow-y-auto pt-5"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pb-8">
            {photos.map((src, idx) => (
              <button
                key={`${src}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className="group relative aspect-16/10 rounded-2xl overflow-hidden bg-white/5 border border-white/15 hover:border-white/50 transition-all text-left"
              >
                <CatalogPhoto
                  src={src}
                  alt={`${title} photo ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-xs text-white text-[11px] font-semibold">
                  {idx === 0 ? 'Cover' : `#${idx + 1}`}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div
          className="flex-1 flex flex-col justify-between pt-4 min-h-0"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="relative flex-1 flex items-center justify-center min-h-0 my-2">
            <CatalogPhoto
              src={photos[activeIndex]}
              alt={`${title} photo ${activeIndex + 1}`}
              className="max-h-full max-w-full rounded-2xl object-contain shadow-2xl"
            />

            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveIndex((activeIndex - 1 + photos.length) % photos.length)}
                  aria-label="Previous photo"
                  className="absolute left-2 sm:left-4 w-11 h-11 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center border border-white/20"
                >
                  <Icon name="chevron" size={20} className="rotate-180" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIndex((activeIndex + 1) % photos.length)}
                  aria-label="Next photo"
                  className="absolute right-2 sm:right-4 w-11 h-11 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center border border-white/20"
                >
                  <Icon name="chevron" size={20} />
                </button>
              </>
            )}
          </div>

          {photos.length > 1 && (
            <div className="flex items-center justify-center gap-2 overflow-x-auto pt-2 shrink-0">
              {photos.map((src, idx) => (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`View photo ${idx + 1}`}
                  className={`w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${
                    idx === activeIndex
                      ? 'border-[#ef4934] scale-105'
                      : 'border-white/20 opacity-60 hover:opacity-100'
                  }`}
                >
                  <CatalogPhoto src={src} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
