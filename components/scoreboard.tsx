"use client"

import { useState } from "react"
import { ChevronDown, ExternalLink } from "lucide-react"
import { AnimatedGroup } from "@/components/motion/animated-group"
import { BorderTrail } from "@/components/motion/border-trail"
import { SlidingNumber } from "@/components/motion/sliding-number"
import { DIVISION_ORDER, divisionName, progressIn, progressSentence, type DivisionCode } from "@/lib/divisions"
import { paceSentence, paceToNext } from "@/lib/pace"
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

// The registry sends "1".."5" for places and "F" for a finals appearance.
function placement(result: string): string {
  if (result === "F") return "Finalled"
  const n = Number(result)
  if (!Number.isFinite(n)) return result
  const suffix = n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"
  return `${n}${suffix}`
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
  open,
  lit,
  onToggle,
  record,
  role,
}: {
  code: DivisionCode
  data: DivisionData
  current: boolean
  open: boolean
  lit: boolean
  onToggle: () => void
  record: unknown
  role: string
}) {
  const progress = progressIn(code, data.total_points)
  // Only worth showing on the division you are actually in. On the ones below,
  // how fast you are moving is a question nobody is asking.
  // The registry says "Leader"/"Follower" with a capital, so a strict compare
  // would quietly file every follower under leader and read the wrong history.
  const side = role.toLowerCase().includes("follow") ? "follower" : "leader"
  const pace = current ? paceToNext(record, side, code, data.total_points) : null
  const comps = data.competitions.length

  return (
    <div
      className={cn(
        "relative rounded-lg border transition-colors",
        lit ? "border-primary/40 bg-card" : "border-border/50 bg-card/40 hover:border-border",
      )}
    >
      {/* Follows what's open, so it reads as feedback rather than decoration.
          Falls back to the dancer's own division before anything is picked. */}
      {lit && <BorderTrail className="bg-primary/60" size={70} />}

      {/* The whole rung is the control, not just the chevron. */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full rounded-lg px-4 py-4 text-left sm:px-6"
      >
        <span className="flex items-baseline gap-4 sm:gap-6">
          <span className="min-w-0 flex-1">
            <span
              className={cn(
                "block font-mono text-[0.7rem] uppercase tracking-[0.18em]",
                current ? "text-primary" : "text-muted-foreground",
              )}
            >
              {divisionName(code)}
              {current && <span className="ml-2 normal-case tracking-normal opacity-70">· current</span>}
            </span>
          </span>

          <span className="flex items-baseline gap-1 font-mono tabular-nums">
            <span className={cn("text-3xl sm:text-4xl", current ? "text-foreground" : "text-foreground/70")}>
              <SlidingNumber value={data.total_points} />
            </span>
            <span className="text-xs text-muted-foreground">pts</span>
          </span>

          <span className="flex shrink-0 items-center gap-1.5 font-mono text-xs text-muted-foreground">
            <span className="tabular-nums">{comps}</span>
            <span className="hidden sm:inline">{comps === 1 ? "comp" : "comps"}</span>
            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
          </span>
        </span>

        {progress && (
          <span className="mt-3 block">
            <span className="block h-1 w-full overflow-hidden rounded-full bg-border/60">
              <span
                className={cn(
                  "block h-full rounded-full transition-[width] duration-1000 ease-out",
                  current ? "bg-primary" : "bg-foreground/25",
                )}
                style={{ width: `${progress.fraction * 100}%` }}
              />
            </span>
            <span className="mt-2 block font-mono text-[0.7rem] text-muted-foreground">
              {progressSentence(progress)}
            </span>
            {pace && (
              <span className="mt-1 block font-mono text-[0.7rem] text-muted-foreground/70">
                {paceSentence(pace)}
              </span>
            )}
          </span>
        )}
      </button>

      {open && (
        <ul className="mx-4 space-y-3 border-t border-border/50 pb-5 pt-4 sm:mx-6">
          {[...data.competitions]
            .sort((a, b) => new Date(b.event.date).getTime() - new Date(a.event.date).getTime())
            .map((comp, i) => (
              // Points sit on the right; on the left they read as a row number.
              <li key={`${comp.event.id}-${i}`} className="flex items-baseline gap-4 text-sm">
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
                    {placement(comp.result)} · {comp.event.date}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-xs tabular-nums text-primary">
                  +{comp.points}
                  <span className="ml-1 text-muted-foreground">pts</span>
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
  record,
  role,
}: {
  levels: Record<string, DivisionData>
  currentDivision: string
  // The whole record, because working out a rate needs the dates on each
  // competition, not just the totals shown on the rungs.
  record: unknown
  role: string
}) {
  // One open at a time, so the glow always has a single home.
  const [openCode, setOpenCode] = useState<DivisionCode | null>(null)

  return (
    <AnimatedGroup
      className="space-y-2"
      preset="blur-slide"
      variants={{ container: { visible: { transition: { staggerChildren: 0.08 } } } }}
    >
      {ordered(levels).map(([code, data]) => (
        <Rung
          key={code}
          code={code}
          data={data}
          current={code === currentDivision}
          open={openCode === code}
          lit={openCode ? openCode === code : code === currentDivision}
          onToggle={() => setOpenCode((prev) => (prev === code ? null : code))}
          record={record}
          role={role}
        />
      ))}
    </AnimatedGroup>
  )
}
