import { useEffect, useRef } from 'react'

interface AutoHorizontalScrollOptions {
  trackRef: React.RefObject<HTMLDivElement | null>
  enabled: boolean
  itemCount: number
  intervalMs?: number
}

/**
 * Efficiently auto-scrolls a horizontal snap carousel card-by-card when visible,
 * using zero-overhead timers instead of 60fps layout writes, and pausing on hover/touch.
 */
export function useAutoHorizontalScroll({
  trackRef,
  enabled,
  itemCount,
  intervalMs = 2800,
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
      }, 1600)
    }

    track.addEventListener('pointerenter', pause)
    track.addEventListener('pointerleave', scheduleResume)
    track.addEventListener('pointerdown', pause, { passive: true })
    track.addEventListener('pointerup', scheduleResume, { passive: true })
    track.addEventListener('touchstart', pause, { passive: true })
    track.addEventListener('touchend', scheduleResume, { passive: true })
    track.addEventListener('touchcancel', scheduleResume, { passive: true })

    const timerId = window.setInterval(() => {
      if (isPausedRef.current) return
      const maxScroll = track.scrollWidth - track.clientWidth
      if (maxScroll <= 8) return

      const first = track.children[0] as HTMLElement | undefined
      const second = track.children[1] as HTMLElement | undefined
      const step =
        first && second
          ? Math.max(180, second.getBoundingClientRect().left - first.getBoundingClientRect().left)
          : Math.max(240, track.clientWidth * 0.5)

      if (track.scrollLeft + step >= maxScroll - 6) {
        track.scrollTo({ left: 0, behavior: 'smooth' })
      } else {
        track.scrollBy({ left: step, behavior: 'smooth' })
      }
    }, intervalMs)

    return () => {
      window.clearInterval(timerId)
      if (resumeTimerRef.current !== null) {
        window.clearTimeout(resumeTimerRef.current)
      }
      track.removeEventListener('pointerenter', pause)
      track.removeEventListener('pointerleave', scheduleResume)
      track.removeEventListener('pointerdown', pause)
      track.removeEventListener('pointerup', scheduleResume)
      track.removeEventListener('touchstart', pause)
      track.removeEventListener('touchend', scheduleResume)
      track.removeEventListener('touchcancel', scheduleResume)
    }
  }, [trackRef, enabled, itemCount, intervalMs])
}
