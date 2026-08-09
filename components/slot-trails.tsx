"use client"

import { useEffect, useRef } from "react"

type Trail = {
  cx: number
  cy: number
  rx: number
  ry: number
  speed: number
  phase: number
  tilt: number
  alpha: number
  points: { x: number; y: number }[]
}

const TAIL = 90

// A 1:2 Lissajous — the follower travelling the slot while the leader redirects.
function pathPoint(trail: Trail, t: number) {
  const x = Math.sin(t) * trail.rx
  const y = Math.sin(t * 2) * trail.ry
  const cos = Math.cos(trail.tilt)
  const sin = Math.sin(trail.tilt)
  return { x: trail.cx + x * cos - y * sin, y: trail.cy + x * sin + y * cos }
}

export function SlotTrails() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let trails: Trail[] = []
    const layout = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = window.innerWidth
      const h = window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const count = w < 700 ? 2 : 3
      trails = Array.from({ length: count }, (_, i) => ({
        cx: w * (0.2 + (0.6 * i) / Math.max(1, count - 1)),
        cy: h * (0.3 + Math.random() * 0.4),
        rx: w * (0.12 + Math.random() * 0.1),
        ry: h * (0.05 + Math.random() * 0.05),
        speed: 0.22 + Math.random() * 0.12,
        phase: Math.random() * Math.PI * 2,
        tilt: (Math.random() - 0.5) * 0.5,
        alpha: 0.1 + Math.random() * 0.06,
        points: [],
      }))
    }
    layout()
    window.addEventListener("resize", layout)

    let raf = 0
    let running = true
    const onVisibility = () => {
      running = !document.hidden
      if (running) raf = requestAnimationFrame(frame)
    }
    document.addEventListener("visibilitychange", onVisibility)

    const start = performance.now()

    const frame = (now: number) => {
      if (!running) return
      const elapsed = (now - start) / 1000
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      const stroke = getComputedStyle(canvas).color

      for (const trail of trails) {
        const head = pathPoint(trail, elapsed * trail.speed + trail.phase)
        trail.points.push(head)
        if (trail.points.length > TAIL) trail.points.shift()

        ctx.lineCap = "round"
        ctx.strokeStyle = stroke

        // Drawn as fading segments — the tail thins and dims like a long exposure.
        for (let i = 1; i < trail.points.length; i++) {
          const life = i / trail.points.length
          ctx.globalAlpha = trail.alpha * life * life
          ctx.lineWidth = 0.5 + life * 2
          ctx.beginPath()
          ctx.moveTo(trail.points[i - 1].x, trail.points[i - 1].y)
          ctx.lineTo(trail.points[i].x, trail.points[i].y)
          ctx.stroke()
        }

        // A soft point of light where the dancer currently is.
        ctx.globalAlpha = trail.alpha * 1.6
        ctx.beginPath()
        ctx.arc(head.x, head.y, 1.6, 0, Math.PI * 2)
        ctx.fillStyle = stroke
        ctx.fill()
      }

      ctx.globalAlpha = 1
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("resize", layout)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full text-primary"
    />
  )
}
