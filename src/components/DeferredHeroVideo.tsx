import { useEffect, useState, type ReactEventHandler } from 'react'

interface DeferredHeroVideoProps {
  src: string
  poster?: string
  muted: boolean
  className?: string
  posterClassName?: string
  onLoadedMetadata?: ReactEventHandler<HTMLVideoElement>
}

/**
 * Renders the hero poster immediately at full priority, then defers streaming
 * the full-quality video until initial page images have settled and fades it in.
 */
export function DeferredHeroVideo({
  src,
  poster,
  muted,
  className = '',
  posterClassName,
  onLoadedMetadata,
}: DeferredHeroVideoProps) {
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false)
  const [videoReady, setVideoReady] = useState(false)

  useEffect(() => {
    setShouldLoadVideo(false)
    setVideoReady(false)

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }

    let cancelled = false
    let timerId: number | undefined

    const activate = () => {
      if (!cancelled) setShouldLoadVideo(true)
    }

    const scheduleActivation = () => {
      if ('requestIdleCallback' in window) {
        ;(window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(
          activate,
          { timeout: 1200 },
        )
      } else {
        timerId = window.setTimeout(activate, 900)
      }
    }

    if (document.readyState === 'complete') {
      timerId = window.setTimeout(scheduleActivation, 400)
    } else {
      window.addEventListener('load', scheduleActivation, { once: true })
      timerId = window.setTimeout(scheduleActivation, 1500)
    }

    return () => {
      cancelled = true
      window.removeEventListener('load', scheduleActivation)
      if (timerId !== undefined) window.clearTimeout(timerId)
    }
  }, [src])

  return (
    <>
      {poster && (
        <img
          src={poster}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          fetchPriority="high"
          className={`${posterClassName || className} transition-opacity duration-700 ${videoReady ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
        />
      )}
      {shouldLoadVideo && (
        <video
          key={src}
          src={src}
          poster={poster}
          autoPlay
          loop
          muted={muted}
          playsInline
          preload="metadata"
          onCanPlay={() => setVideoReady(true)}
          onLoadedMetadata={onLoadedMetadata}
          className={`${className} transition-opacity duration-700 ${videoReady ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </>
  )
}
