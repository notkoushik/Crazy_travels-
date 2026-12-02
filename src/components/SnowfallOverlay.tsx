import { useEffect, useRef } from 'react'

interface Snowflake {
  x: number
  y: number
  radius: number
  speedY: number
  driftAmp: number
  driftFreq: number
  phase: number
  opacity: number
}

/**
 * Subtle, realistic snowfall canvas overlay for alpine destination cards.
 * Respects `prefers-reduced-motion: reduce` and pauses cleanly when hidden.
 */
export function SnowfallOverlay({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let width = 0
    let height = 0
    let flakes: Snowflake[] = []
    let rafId = 0
    let lastTime = 0

    const createFlake = (randomY: boolean): Snowflake => {
      // Depth-based sizing: smaller distant flakes fall slower and softer
      const depth = Math.random()
      const radius = 0.85 + depth * 1.65
      return {
        x: Math.random() * Math.max(width, 1),
        y: randomY ? Math.random() * Math.max(height, 1) : -radius * 2,
        radius,
        speedY: 16 + depth * 24, // px/sec: gentle natural drift
        driftAmp: 6 + depth * 10,
        driftFreq: 0.45 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        opacity: 0.22 + depth * 0.48,
      }
    }

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(rect.width, 1)
      height = Math.max(rect.height, 1)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const targetCount = Math.min(38, Math.max(20, Math.round((width * height) / 3400)))
      if (flakes.length === 0) {
        flakes = Array.from({ length: targetCount }, () => createFlake(true))
      } else if (flakes.length < targetCount) {
        while (flakes.length < targetCount) flakes.push(createFlake(true))
      } else if (flakes.length > targetCount) {
        flakes.length = targetCount
      }
    }

    const draw = (timeMs: number) => {
      const dt = lastTime ? Math.min((timeMs - lastTime) / 1000, 0.05) : 0.016
      lastTime = timeMs
      const t = timeMs / 1000

      ctx.clearRect(0, 0, width, height)

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        if (!reducedMotion) {
          f.y += f.speedY * dt
          if (f.y - f.radius > height) {
            flakes[i] = createFlake(false)
            continue
          }
        }

        const swayX = f.x + Math.sin(t * f.driftFreq + f.phase) * f.driftAmp
        const grad = ctx.createRadialGradient(swayX, f.y, 0, swayX, f.y, f.radius * 1.4)
        grad.addColorStop(0, `rgba(255, 255, 255, ${f.opacity})`)
        grad.addColorStop(0.6, `rgba(240, 248, 255, ${f.opacity * 0.55})`)
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)')

        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(swayX, f.y, f.radius * 1.4, 0, Math.PI * 2)
        ctx.fill()
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw)
      }
    }

    syncSize()
    const resizeObserver = new ResizeObserver(syncSize)
    resizeObserver.observe(canvas)

    if (reducedMotion) {
      draw(0)
    } else {
      rafId = window.requestAnimationFrame(draw)
    }

    return () => {
      resizeObserver.disconnect()
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  )
}
