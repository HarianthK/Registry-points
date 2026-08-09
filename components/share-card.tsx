"use client"

import { useRef, useState } from "react"
import { Download } from "lucide-react"
import { Tilt } from "@/components/motion/tilt"
import { DIVISION_ORDER, divisionName, progressIn, progressSentence, type DivisionCode } from "@/lib/divisions"

type DivisionData = { total_points: number; competitions: unknown[] }

type Props = {
  name: string
  wscid: number
  role: string
  division: string
  year: string
  levels: Record<string, DivisionData>
}

const W = 1080
const H = 1080

// Drawn to a canvas rather than screenshotting the DOM, so there's no html2canvas
// dependency and the output is predictable at any screen size.
function paint(canvas: HTMLCanvasElement, props: Props) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  canvas.width = W
  canvas.height = H

  ctx.fillStyle = "#0b0d12"
  ctx.fillRect(0, 0, W, H)

  // The slot, tucked into a corner. Across the middle it cut straight through
  // the numbers, which is the one thing the card exists to show.
  ctx.strokeStyle = "rgba(245,181,68,0.07)"
  ctx.lineWidth = 2
  ctx.beginPath()
  for (let i = 0; i <= 240; i++) {
    const t = (i / 240) * Math.PI * 2
    const x = W - 210 + Math.sin(t) * 190
    const y = H - 190 + Math.sin(t * 2) * 74
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
  }
  ctx.stroke()

  ctx.fillStyle = "#8b93a5"
  ctx.font = "500 26px ui-monospace, monospace"
  ctx.fillText("WSDC REGISTRY", 88, 120)

  ctx.fillStyle = "#f7f8fa"
  ctx.font = "700 84px Inter, system-ui, sans-serif"
  ctx.fillText(props.name, 88, 250)

  ctx.fillStyle = "#f5b544"
  ctx.font = "500 30px ui-monospace, monospace"
  ctx.fillText(
    `${props.role.toUpperCase()}  ·  ${divisionName(props.division).toUpperCase()}  ·  #${props.wscid}`,
    88,
    308,
  )

  // Rungs, highest first — the same order as on the page.
  let y = 430
  for (const code of [...DIVISION_ORDER].reverse()) {
    const data = props.levels[code]
    if (!data) continue

    ctx.fillStyle = code === props.division ? "#f5b544" : "#8b93a5"
    ctx.font = "500 28px ui-monospace, monospace"
    ctx.fillText(divisionName(code).toUpperCase(), 88, y)

    ctx.fillStyle = "#f7f8fa"
    ctx.font = "700 62px Inter, system-ui, sans-serif"
    ctx.textAlign = "right"
    ctx.fillText(String(data.total_points), W - 88, y + 8)
    ctx.textAlign = "left"

    const progress = progressIn(code as DivisionCode, data.total_points)
    if (progress) {
      ctx.fillStyle = "rgba(255,255,255,0.08)"
      ctx.fillRect(88, y + 30, W - 176, 8)
      ctx.fillStyle = code === props.division ? "#f5b544" : "rgba(255,255,255,0.28)"
      ctx.fillRect(88, y + 30, (W - 176) * progress.fraction, 8)
    }

    y += 128
  }

  // The line worth posting is the nearest one still in play, not the current
  // division's — All-Star has no published threshold, so keying off it wrote
  // nothing at all for exactly the dancers with the most to show.
  const headline = [...DIVISION_ORDER]
    .reverse()
    .map((code) => {
      const data = props.levels[code]
      return data ? progressIn(code as DivisionCode, data.total_points) : null
    })
    .find((progress) => progress && progress.toMandatory !== 0)

  if (headline) {
    ctx.fillStyle = "#8b93a5"
    ctx.font = "400 30px Inter, system-ui, sans-serif"
    ctx.fillText(progressSentence(headline), 88, H - 120)
  }

  ctx.fillStyle = "#4b5262"
  ctx.font = "400 24px ui-monospace, monospace"
  ctx.fillText(`${props.year} · points from the WSDC registry`, 88, H - 70)
}

export function ShareCard(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [busy, setBusy] = useState(false)

  const download = () => {
    setBusy(true)
    const canvas = canvasRef.current ?? document.createElement("canvas")
    paint(canvas, props)
    const link = document.createElement("a")
    link.download = `${props.name.replace(/\s+/g, "-").toLowerCase()}-wsdc.png`
    link.href = canvas.toDataURL("image/png")
    link.click()
    setBusy(false)
  }

  return (
    <div className="inline-block">
      <canvas ref={canvasRef} className="hidden" />
      {/* The explanation lives on hover now — beside the button it was just
          telling you what the button already says. */}
      <Tilt rotationFactor={5} isRevese>
        <button
          type="button"
          onClick={download}
          disabled={busy}
          title="Saves a square image of this record, ready to post"
          className="group relative inline-flex items-center gap-2 rounded-md border border-border bg-card px-4 py-2.5 font-mono text-xs uppercase tracking-[0.15em] text-foreground transition-colors hover:border-primary/60 hover:text-primary"
        >
          <Download className="h-3.5 w-3.5" />
          Save card
          <span
            role="tooltip"
            className="pointer-events-none absolute bottom-full left-1/2 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded border border-border bg-popover px-2.5 py-1.5 font-mono text-[0.7rem] normal-case tracking-normal text-muted-foreground shadow-md group-hover:block"
          >
            A square image, ready to post
          </span>
        </button>
      </Tilt>
    </div>
  )
}
