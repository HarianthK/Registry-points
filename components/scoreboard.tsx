"use client"

import { useState } from "react"
import { ChevronDown, ExternalLink } from "lucide-react"
import { AnimatedGroup } from "@/components/motion/animated-group"
import { BorderTrail } from "@/components/motion/border-trail"
import { SlidingNumber } from "@/components/motion/sliding-number"
import { DIVISION_ORDER, divisionName, progressIn, progressSentence, type DivisionCode } from "@/lib/divisions"
import { cn } from "@/lib/utils"

type Competition = {
  role: string
  points: number
  result: string
  event: { id: number; name: string; location: string; url: string; date: string }
}

type DivisionData = {
  division: { id: number; name: string; abbreviation: string }
  total_points: number
  competitions: Competition[]
}

// Highest division first — a ladder reads top down, not left to right.
function ordered(levels: Record<string, DivisionData>) {
  return [...DIVISION_ORDER]
    .reverse()
    .filter((code) => levels[code])
    .map((code) => [code as DivisionCode, levels[code]] as const)
}

function Rung({
  code,
  data,
  current,
}: {
  code: DivisionCode
  data: DivisionData
  current: boolean
}) {
  const [open, setOpen] = useState(false)
  const progress = progressIn(code, data.total_points)
  const comps = data.competitions.length

  return (
    <div
      className={cn(
        "relative rounded-lg border px-4 py-4 sm:px-6",
        current ? "border-primary/40 bg-card" : "border-border/50 bg-card/40",
      )}
    >
      {/* Only the division the dancer actually stands in gets marked. */}
      {current && <BorderTrail className="bg-primary/60" size={70} />}

      <div className="flex items-baseline gap-4 sm:gap-6">
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "font-mono text-[0.7rem] uppercase tracking-[0.18em]",
              current ? "text-primary" : "text-muted-foreground",
            )}
          >
            {divisionName(code)}
          </p>
        </div>

        <div className="flex items-baseline gap-1 font-mono tabular-nums">
          <span className={cn("text-3xl sm:text-4xl", current ? "text-foreground" : "text-foreground/70")}>
            <SlidingNumber value={data.total_points} />
          </span>
          <span className="text-xs text-muted-foreground">pts</span>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex shrink-0 items-center gap-1.5 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
          aria-expanded={open}
        >
          <span className="tabular-nums">{comps}</span>
          <span className="hidden sm:inline">{comps === 1 ? "comp" : "comps"}</span>
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
        </button>
      </div>

      {progress && (
        <div className="mt-3">
          <div className="h-1 w-full overflow-hidden rounded-full bg-border/60">
            <div
              className={cn("h-full rounded-full transition-[width] duration-1000 ease-out", current ? "bg-primary" : "bg-foreground/25")}
              style={{ width: `${progress.fraction * 100}%` }}
            />
          </div>
          <p className="mt-2 font-mono text-[0.7rem] text-muted-foreground">{progressSentence(progress)}</p>
        </div>
      )}

      {open && (
        <ul className="mt-5 space-y-3 border-t border-border/50 pt-4">
          {[...data.competitions]
            .sort((a, b) => new Date(b.event.date).getTime() - new Date(a.event.date).getTime())
            .map((comp, i) => (
              <li key={`${comp.event.id}-${i}`} className="flex items-baseline gap-3 text-sm">
                <span className="w-8 shrink-0 font-mono tabular-nums text-primary">{comp.points}</span>
                <span className="min-w-0 flex-1">
                  {comp.event.url ? (
                    <a
                      href={comp.event.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-foreground hover:text-primary"
                    >
                      {comp.event.name}
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  ) : (
                    <span className="text-foreground">{comp.event.name}</span>
                  )}
                  <span className="block font-mono text-[0.7rem] text-muted-foreground">
                    {comp.event.date} · placed {comp.result}
                  </span>
                </span>
              </li>
            ))}
        </ul>
      )}
    </div>
  )
}

export function Scoreboard({
  levels,
  currentDivision,
}: {
  levels: Record<string, DivisionData>
  currentDivision: string
}) {
  return (
    <AnimatedGroup
      className="space-y-2"
      preset="blur-slide"
      // Staggered down the ladder, so the eye travels it in order.
      variants={{
        container: { visible: { transition: { staggerChildren: 0.08 } } },
      }}
    >
      {ordered(levels).map(([code, data]) => (
        <Rung key={code} code={code} data={data} current={code === currentDivision} />
      ))}
    </AnimatedGroup>
  )
}
