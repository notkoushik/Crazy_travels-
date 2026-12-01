import { useEffect, useRef } from 'react'

interface AutoHorizontalScrollOptions {
  trackRef: React.RefObject<HTMLDivElement | null>
  enabled: boolean
  itemCount: number
  intervalMs?: number
}

/**
 * Smoothly auto-scrolls a horizontal carousel one card at a time when visible,
 * pausing automatically on touch, hover, or reduced-motion preference.
 */
export function useAutoHorizontalScroll({
  trackRef,
  enabled,
  itemCount,
  intervalMs = 3400,
}: AutoHorizontalScrollOptions) {
  const isPausedRef = useRef(false)
  const resumeTimerRef = useRef<number | null>(null)

  useEffect(() => {
    const track = trackRef.current
    if (!track || !enabled || itemCount < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const pause = () => {
      isPausedRef.current = true
      if (resumeTimerRef.current !== null) {
        window.clearTimeout(resumeTimerRef.current)
        resumeTimerRef.current = null
      }
    }

    const scheduleResume = () => {
      if (resumeTimerRef.current !== null) {
        window.clearTimeout(resumeTimerRef.current)
      }
      resumeTimerRef.current = window.setTimeout(() => {
        isPausedRef.current = false
      }, 2200)
    }

    track.addEventListener('pointerenter', pause)
    track.addEventListener('pointerleave', scheduleResume)
    track.addEventListener('touchstart', pause, { passive: true })
    track.addEventListener('touchend', scheduleResume, { passive: true })
    track.addEventListener('touchcancel', scheduleResume, { passive: true })

    const timer = window.setInterval(() => {
      if (isPausedRef.current) return
      const maxScroll = track.scrollWidth - track.clientWidth
      if (maxScroll <= 8) return

      if (track.scrollLeft >= maxScroll - 8) {
        track.scrollTo({ left: 0, behavior: 'smooth' })
        return
      }

      const first = track.children[0] as HTMLElement | undefined
      const second = track.children[1] as HTMLElement | undefined
      const step =
        first && second
          ? second.getBoundingClientRect().left - first.getBoundingClientRect().left
          : 260

      track.scrollBy({ left: Math.max(200, step), behavior: 'smooth' })
    }, intervalMs)

    return () => {
      window.clearInterval(timer)
      if (resumeTimerRef.current !== null) {
        window.clearTimeout(resumeTimerRef.current)
      }
      track.removeEventListener('pointerenter', pause)
      track.removeEventListener('pointerleave', scheduleResume)
      track.removeEventListener('touchstart', pause)
      track.removeEventListener('touchend', scheduleResume)
      track.removeEventListener('touchcancel', scheduleResume)
    }
  }, [trackRef, enabled, itemCount, intervalMs])
}
