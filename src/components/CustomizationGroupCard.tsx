import React, { useEffect, useState } from 'react'
import { CatalogPhoto } from './CatalogPhoto'
import { Icon } from './Icon'

export interface CustomizationGroupCardData {
  id: string
  badge: string
  title: string
  subtitle: string
  images: readonly string[]
  travelStyle: string
  icon: React.ReactNode
}

interface CustomizationGroupCardProps {
  card: CustomizationGroupCardData
  variant: 'tall' | 'compact'
  staggerOffsetMs?: number
  onSelect: (travelStyle: string) => void
}

/**
 * Editorial group showcase card with a smooth crossfade image carousel,
 * hover pause, and staggered cycle offset so adjacent cards transition gracefully.
 */
export function CustomizationGroupCard({
  card,
  variant,
  staggerOffsetMs = 0,
  onSelect,
}: CustomizationGroupCardProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const slideCount = card.images.length

  useEffect(() => {
    if (slideCount < 2 || isPaused) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let intervalId: number | undefined
    const delayTimer = window.setTimeout(() => {
      setActiveIndex((current) => (current + 1) % slideCount)
      intervalId = window.setInterval(() => {
        setActiveIndex((current) => (current + 1) % slideCount)
      }, 2400)
    }, 1200 + Math.round(staggerOffsetMs * 0.5))

    return () => {
      window.clearTimeout(delayTimer)
      if (intervalId !== undefined) window.clearInterval(intervalId)
    }
  }, [slideCount, isPaused, staggerOffsetMs])

  return (
    <article
      className={`custom-group-card ${variant}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      {/* Multi-layer Smooth Crossfade Carousel */}
      <div className="custom-group-slides" aria-hidden="true">
        {card.images.map((src, idx) => {
          const nextIndex = slideCount > 1 ? (activeIndex + 1) % slideCount : 0
          if (idx !== activeIndex && idx !== nextIndex) return null
          return (
            <CatalogPhoto
              key={src}
              src={src}
              alt={idx === 0 ? card.title : ''}
              loading={idx === 0 ? 'eager' : 'lazy'}
              decoding="async"
              className={`custom-group-slide ${idx === activeIndex ? 'is-active' : ''}`}
            />
          )
        })}
      </div>

      <div className="custom-group-scrim" aria-hidden="true" />

      <button type="button" aria-label={'Explore ' + card.title} onClick={() => onSelect(card.travelStyle)}
        className="absolute inset-0 z-[1] rounded-[inherit] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white" />

      {/* Top Row: Frosted Badge + Minimal Carousel Dots */}
      <div className="custom-group-top pointer-events-none z-20">
        <span className="custom-group-pill">
          {card.icon}
          <span>{card.badge}</span>
        </span>

        {slideCount > 1 && (
          <div className="custom-group-dots pointer-events-auto" role="group" aria-label={`${card.title} photo switcher`}>
            {card.images.map((src, idx) => (
              <button
                key={src}
                type="button"
                aria-pressed={idx === activeIndex}
                aria-label={`Show photo ${idx + 1} of ${slideCount} for ${card.title}`}
                className={`custom-group-dot ${idx === activeIndex ? 'active' : ''}`}
                onClick={() => setActiveIndex(idx)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Bottom Copy & Peach Circular Arrow */}
      <div className="custom-group-footer pointer-events-none z-20">
        <div className="custom-group-copy">
          <h3>{card.title}</h3>
          <p>{card.subtitle}</p>
        </div>
        <span className="custom-group-arrow" aria-hidden="true">
          <Icon name="arrow" size={16} />
        </span>
      </div>
    </article>
  )
}
