import { useEffect, useRef } from 'react'

interface AutoHorizontalScrollOptions {
  trackRef: React.RefObject<HTMLDivElement | null>
  enabled: boolean
  itemCount: number
  speedPxPerSec?: number
}

/**
 * Smoothly auto-scrolls a horizontal carousel from right to left using
 * requestAnimationFrame when visible, pausing on touch, hover, or reduced-motion.
 */
export function useAutoHorizontalScroll({
  trackRef,
  enabled,
  itemCount,
  speedPxPerSec = 42,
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
      }, 1500)
    }

    track.addEventListener('pointerenter', pause)
    track.addEventListener('pointerleave', scheduleResume)
    track.addEventListener('pointerdown', pause, { passive: true })
    track.addEventListener('pointerup', scheduleResume, { passive: true })
    track.addEventListener('touchstart', pause, { passive: true })
    track.addEventListener('touchend', scheduleResume, { passive: true })
    track.addEventListener('touchcancel', scheduleResume, { passive: true })

    let rafId = 0
    let lastTime = performance.now()
    let carry = 0

    const tick = (now: number) => {
      const dt = Math.min(0.08, Math.max(0, (now - lastTime) / 1000))
      lastTime = now

      if (!isPausedRef.current) {
        const maxScroll = track.scrollWidth - track.clientWidth
        if (maxScroll > 8) {
          carry += speedPxPerSec * dt
          if (carry >= 1) {
            const wholePx = Math.floor(carry)
            carry -= wholePx
            if (track.scrollLeft + wholePx >= maxScroll - 2) {
              track.scrollLeft = 0
            } else {
              track.scrollLeft += wholePx
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(rafId)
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
  }, [trackRef, enabled, itemCount, speedPxPerSec])
}
