"use client"

import { useEffect, useRef } from "react"

// Hand-drawn frames. Procedural limbs came out as spindly stick figures.
const FRAMES = [
  [
    "...###....",
    "...###....",
    "....#.....",
    "..#####...",
    ".#..#..#..",
    ".#..#..#..",
    "....#.....",
    "...###....",
    "...#.#....",
    "..#...#...",
    "..#...#...",
    ".##...##..",
  ],
  [
    "...###....",
    "...###....",
    "....#.....",
    ".######...",
    "#...#...#.",
    "....#.....",
    "....#.....",
    "...###....",
    "...#.#....",
    "..#...#...",
    ".#.....#..",
    ".##.....##",
  ],
  [
    "...###....",
    "...###....",
    "....#.....",
    "..#####...",
    ".#..#..#..",
    ".#..#..#..",
    "....#.....",
    "...###....",
    "....#.....",
    "...#.#....",
    "..#...#...",
    "..##..##..",
  ],
  [
    "...###....",
    "...###....",
    "....#.....",
    "..######..",
    ".#..#...#.",
    "....#...#.",
    "....#.....",
    "...###....",
    "...#.#....",
    "..#...#...",
    ".#.....#..",
    "##.....##.",
  ],
]

const SPRITE_W = FRAMES[0][0].length
const SPRITE_H = FRAMES[0].length
const PIXEL = 3

type Couple = {
  x: number
  y: number
  slot: number
  speed: number
  phase: number
  scale: number
  alpha: number
}

// Draws one frame at the given pixel size, mirrored when facing left.
function drawSprite(
  ctx: CanvasRenderingContext2D,
  frame: string[],
  x: number,
  y: number,
  size: number,
  flip: boolean,
) {
  for (let row = 0; row < frame.length; row++) {
    for (let col = 0; col < frame[row].length; col++) {
      if (frame[row][col] !== "#") continue
      const c = flip ? SPRITE_W - 1 - col : col
      ctx.fillRect(Math.round(x + c * size), Math.round(y + row * size), size, size)
    }
  }
}

export function PixelDancers() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let couples: Couple[] = []
    const layout = () => {
      const w = window.innerWidth
      const h = window.innerHeight
      canvas.width = w
      canvas.height = h
      // Sparse on purpose — a crowd behind a search box is noise, not charm.
      const count = w < 700 ? 2 : 4
      couples = Array.from({ length: count }, (_, i) => ({
        x: (w / (count + 1)) * (i + 1) + (Math.random() - 0.5) * 90,
        y: h * (0.2 + Math.random() * 0.55),
        slot: 50 + Math.random() * 40,
        speed: 1.4 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
        scale: (0.9 + Math.random() * 0.6) * PIXEL,
        alpha: 0.07 + Math.random() * 0.05,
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
      ctx.fillStyle = getComputedStyle(canvas).color

      for (const couple of couples) {
        const t = elapsed * couple.speed + couple.phase
        const step = FRAMES[Math.floor(t * 2) % FRAMES.length]
        const partnerStep = FRAMES[(Math.floor(t * 2) + 2) % FRAMES.length]
        // The swing-out: follower travels the slot and back, leader anchors.
        const travel = Math.sin(t) * couple.slot
        const bob = Math.abs(Math.cos(t * 2)) * couple.scale

        ctx.globalAlpha = couple.alpha
        const h = SPRITE_H * couple.scale
        drawSprite(ctx, step, couple.x - couple.slot * 0.45, couple.y - h, couple.scale, false)
        drawSprite(
          ctx,
          partnerStep,
          couple.x + travel,
          couple.y - h - bob,
          couple.scale,
          travel < 0,
        )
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
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full text-foreground"
    />
  )
}
