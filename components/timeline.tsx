"use client"

import { useMemo, useState } from "react"
import type { Bucket, Series } from "@/lib/timeline"
import { cn } from "@/lib/utils"

const W = 900
const H = 260
const PAD = { top: 16, right: 12, bottom: 30, left: 34 }

type Props = {
  buckets: Bucket[]
  series: Series[]
  granularity: "month" | "year"
}

export function Timeline({ buckets, series, granularity }: Props) {
  const [hover, setHover] = useState<number | null>(null)

  const max = useMemo(() => {
    const peak = Math.max(1, ...series.flatMap((s) => s.points.map((p) => p.points)))
    // Round up to something the axis can label cleanly.
    const step = peak <= 20 ? 5 : peak <= 60 ? 10 : 20
    return Math.ceil(peak / step) * step
  }, [series])

  if (buckets.length === 0 || series.length === 0) return null

  const plotW = W - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const x = (i: number) =>
    PAD.left + (buckets.length === 1 ? plotW / 2 : (i / (buckets.length - 1)) * plotW)
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH

  // Only label as many ticks as will fit without colliding.
  const tickEvery = Math.max(1, Math.ceil(buckets.length / (granularity === "year" ? 8 : 10)))

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="Points earned over time"
        onMouseLeave={() => setHover(null)}
      >
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(max * f)}
              y2={y(max * f)}
              className="stroke-border"
              strokeWidth={1}
            />
            <text
              x={PAD.left - 8}
              y={y(max * f) + 3}
              textAnchor="end"
              className="fill-muted-foreground font-mono text-[9px]"
            >
              {Math.round(max * f)}
            </text>
          </g>
        ))}

        {buckets.map((b, i) =>
          i % tickEvery === 0 ? (
            <text
              key={b.key}
              x={x(i)}
              y={H - 10}
              textAnchor="middle"
              className="fill-muted-foreground font-mono text-[9px]"
            >
              {b.label}
            </text>
          ) : null,
        )}

        {series.map((s) => {
          const line = s.points.map((p, i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(p.points)}`).join(" ")
          const area = `${line} L ${x(s.points.length - 1)} ${y(0)} L ${x(0)} ${y(0)} Z`
          return (
            <g key={`${s.id}-${s.role}`}>
              <path d={area} fill={s.colour} opacity={0.07} />
              <path d={line} fill="none" stroke={s.colour} strokeWidth={2} strokeLinejoin="round" />
              {s.points.map((p, i) =>
                p.points > 0 ? (
                  <circle key={p.key} cx={x(i)} cy={y(p.points)} r={hover === i ? 4 : 2.5} fill={s.colour} />
                ) : null,
              )}
            </g>
          )
        })}

        {/* Invisible columns give the whole height as a hover target. */}
        {buckets.map((b, i) => (
          <rect
            key={`hit-${b.key}`}
            x={x(i) - plotW / Math.max(1, buckets.length) / 2}
            y={PAD.top}
            width={plotW / Math.max(1, buckets.length)}
            height={plotH}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
          />
        ))}

        {hover !== null && (
          <line
            x1={x(hover)}
            x2={x(hover)}
            y1={PAD.top}
            y2={PAD.top + plotH}
            className="stroke-border"
            strokeWidth={1}
          />
        )}
      </svg>

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
        {series.map((s) => {
          const cell = hover !== null ? s.points[hover] : null
          return (
            <span key={`${s.id}-${s.role}-key`} className="flex items-baseline gap-2 font-mono text-xs">
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: s.colour }} />
              <span className="text-foreground">{s.name}</span>
              <span className="text-muted-foreground">{s.role}</span>
              <span className={cn("tabular-nums", cell ? "text-primary" : "text-muted-foreground")}>
                {cell ? `${cell.points} pts` : `${s.total} total`}
              </span>
            </span>
          )
        })}
        {hover !== null && (
          <span className="font-mono text-xs text-muted-foreground">— {buckets[hover].label}</span>
        )}
      </div>
    </div>
  )
}
