'use client'

import React, { useEffect, useRef } from 'react'

/**
 * 1:1 Port of Flutter's `WavePainter` (`lib/widgets/painter/wave_painter.dart`).
 *
 * It draws 20 wavy quadratic bezier curves across the canvas, and on each path
 * animates a glowing salmon/coral line segment ("car") traveling along the wave
 * over a repeating 3-second cycle.
 *
 * By running on an HTML5 Canvas with `requestAnimationFrame` tied to React's
 * component lifecycle (`useEffect`), the animation:
 * 1. Starts immediately upon mounting or refreshing.
 * 2. Cleans up gracefully on page unmount.
 * 3. Restarts automatically when returning to the Home page from another route.
 * 4. Never stalls, freezes, or desyncs across client-side page transitions.
 */

// Seeded pseudorandom generator so line parameters remain deterministic per line index
function seededRandom(seed: number) {
  const s = Math.sin(seed + 1) * 10000
  return s - Math.floor(s)
}

export function WaveCanvas({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animId: number
    let isRunning = true

    // Cache precomputed line parameters
    const linesCount = 20
    const lineParams = Array.from({ length: linesCount }, (_, i) => {
      const r1 = seededRandom(i * 13 + 1)
      const r2 = seededRandom(i * 17 + 2)
      const r3 = seededRandom(i * 23 + 3)

      const sizeFactor = 0.05 + r1 * 0.1 // 5% to 15% of length
      const offset = r2
      const isForward = r3 > 0.5

      return { sizeFactor, offset, isForward }
    })

    const resize = () => {
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      canvas.width = Math.floor(rect.width * dpr)
      canvas.height = Math.floor(rect.height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    window.addEventListener('resize', resize)

    // Evaluate quadratic bezier curve point
    const getQuadPoint = (
      p0x: number,
      p0y: number,
      p1x: number,
      p1y: number,
      p2x: number,
      p2y: number,
      u: number
    ) => {
      const inv = 1 - u
      return {
        x: inv * inv * p0x + 2 * inv * u * p1x + u * u * p2x,
        y: inv * inv * p0y + 2 * inv * u * p1y + u * u * p2y,
      }
    }

    const DURATION = 3000 // 3 seconds matching Flutter AnimationController

    const render = (time: number) => {
      if (!isRunning || !canvas) return

      const rect = canvas.getBoundingClientRect()
      const w = rect.width
      const h = rect.height

      if (w === 0 || h === 0) {
        animId = requestAnimationFrame(render)
        return
      }

      ctx.clearRect(0, 0, w, h)

      const animProgress = (time % DURATION) / DURATION

      for (let i = 0; i < linesCount; i++) {
        const startY = h * 0.05 + i * 30
        const p0 = { x: w, y: startY }
        const p1 = { x: w * 0.75, y: h * 0.4 + i * 10 }
        const p2 = { x: w * 0.5, y: h * 0.3 + i * 10 }
        const p3 = { x: w * 0.5, y: h * 0.2 + i * 40 }
        const p4 = { x: 0, y: h * 0.3 + i * 10 }

        // 1. Draw the road (white with 0.5 opacity, 2px stroke)
        ctx.beginPath()
        ctx.moveTo(p0.x, p0.y)
        ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y)
        ctx.quadraticCurveTo(p3.x, p3.y, p4.x, p4.y)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)'
        ctx.lineWidth = 2
        ctx.lineCap = 'butt'
        ctx.stroke()

        // 2. Pre-sample path points to extract the car segment accurately
        const SAMPLES = 60
        const points: { x: number; y: number }[] = []
        for (let s = 0; s <= SAMPLES; s++) {
          const t = s / SAMPLES
          if (t <= 0.5) {
            const u = t * 2
            points.push(getQuadPoint(p0.x, p0.y, p1.x, p1.y, p2.x, p2.y, u))
          } else {
            const u = (t - 0.5) * 2
            points.push(getQuadPoint(p2.x, p2.y, p3.x, p3.y, p4.x, p4.y, u))
          }
        }

        const { sizeFactor, offset, isForward } = lineParams[i]
        const progress = isForward
          ? (animProgress + offset) % 1.0
          : (1.0 - animProgress + offset) % 1.0

        const carPointsCount = Math.max(2, Math.round(SAMPLES * sizeFactor))
        const centerIdx = Math.round(progress * SAMPLES)

        // Draw car subsegment with wrap-around
        const drawSegment = (startIdx: number, endIdx: number) => {
          if (startIdx >= endIdx || startIdx < 0 || endIdx > SAMPLES) return
          ctx.beginPath()
          ctx.moveTo(points[startIdx].x, points[startIdx].y)
          for (let k = startIdx + 1; k <= endIdx; k++) {
            ctx.lineTo(points[k].x, points[k].y)
          }
          ctx.strokeStyle = 'rgba(242, 140, 130, 0.65)'
          ctx.lineWidth = 4
          ctx.lineCap = 'round'
          ctx.stroke()
        }

        const half = Math.floor(carPointsCount / 2)
        const start = centerIdx - half
        const end = centerIdx + half

        if (start < 0) {
          drawSegment(SAMPLES + start, SAMPLES)
          drawSegment(0, end)
        } else if (end > SAMPLES) {
          drawSegment(start, SAMPLES)
          drawSegment(0, end - SAMPLES)
        } else {
          drawSegment(start, end)
        }
      }

      animId = requestAnimationFrame(render)
    }

    animId = requestAnimationFrame(render)

    return () => {
      isRunning = false
      window.removeEventListener('resize', resize)
      cancelAnimationFrame(animId)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none absolute inset-0 h-full w-full ${className ?? ''}`}
      aria-hidden="true"
    />
  )
}
