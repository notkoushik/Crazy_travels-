import React, { useEffect, useRef, useState } from 'react'

interface LazyReelVideoProps {
  videoUrl: string
  posterUrl?: string
  alt: string
  active: boolean
  muted: boolean
  className?: string
}

/**
 * Memory-efficient reel preview: renders only a lightweight lazy-loaded poster
 * image when idle/off-screen, and mounts/decodes at most the active <video>
 * element—releasing its decoder buffer immediately when deactivated.
 */
export function LazyReelVideo({
  videoUrl,
  posterUrl,
  alt,
  active,
  muted,
  className = 'w-full h-full object-cover',
}: LazyReelVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (!active || !video) {
      setIsReady(false)
      return
    }

    video.muted = muted
    video.play().catch(() => {})

    return () => {
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
  }, [active, videoUrl])

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = muted
    }
  }, [muted])

  return (
    <>
      {posterUrl && (
        <img
          src={posterUrl}
          alt={alt}
          loading="lazy"
          decoding="async"
          className={className}
        />
      )}
      {active && videoUrl && (
        <video
          ref={videoRef}
          src={videoUrl}
          poster={posterUrl}
          playsInline
          autoPlay
          muted={muted}
          loop
          preload="metadata"
          onLoadedData={() => setIsReady(true)}
          className={`${className} absolute inset-0 transition-opacity duration-200 ${
            isReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </>
  )
}
