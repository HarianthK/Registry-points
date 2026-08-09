"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Plus, X } from "lucide-react"
import { Timeline } from "@/components/timeline"
import {
  RANGES,
  SERIES_COLOURS,
  buildAxis,
  competitionsFor,
  parseEventDate,
  rangeStart,
  seriesFrom,
  type RangeKey,
  type Role,
  type Series,
} from "@/lib/timeline"
import { cn } from "@/lib/utils"

export type LoadedDancer = { id: number; name: string; record: unknown }

const ROLES: Role[] = ["leader", "follower"]

export function Comparison({
  dancers,
  onAdd,
  onRemove,
}: {
  dancers: LoadedDancer[]
  onAdd: (wscid: number, name: string) => void
  onRemove: (wscid: number) => void
}) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<{ name: string; wscid: number }[]>([])
  const [open, setOpen] = useState(false)
  const [roles, setRoles] = useState<Role[]>(["leader", "follower"])
  const [range, setRange] = useState<RangeKey>("all")
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const away = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", away)
    return () => document.removeEventListener("mousedown", away)
  }, [])

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([])
      return
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/autocomplete?q=${encodeURIComponent(query)}`)
        const data = await res.json()
        setResults(Array.isArray(data) ? data : [])
        setOpen(true)
      } catch {
        setResults([])
      }
    }, 180)
    return () => clearTimeout(timer)
  }, [query])

  // Only offer a role somebody actually competed in — every record carries both
  // keys, but most dancers have nothing at all under one of them.
  const rolesWithData = useMemo(() => {
    const present = new Set<Role>()
    for (const d of dancers) {
      for (const role of ROLES) if (competitionsFor(d.record, role).length > 0) present.add(role)
    }
    return ROLES.filter((r) => present.has(r))
  }, [dancers])

  const { buckets, granularity, series, hiddenBefore } = useMemo(() => {
    const active = roles.filter((r) => rolesWithData.includes(r))
    const since = rangeStart(range)

    const all = dancers
      .flatMap((d) => active.flatMap((r) => competitionsFor(d.record, r)))
      .map((c: any) => parseEventDate(c?.event?.date ?? ""))
      .filter((d): d is Date => Boolean(d))

    const dates = since ? all.filter((d) => d >= since) : all
    const axis = buildAxis(dates)

    const out: Series[] = []
    dancers.forEach((d, i) => {
      for (const role of active) {
        if (competitionsFor(d.record, role).length === 0) continue
        out.push(
          seriesFrom(
            d.record,
            role,
            axis.buckets,
            axis.granularity,
            { id: String(d.id), name: d.name, colour: SERIES_COLOURS[i % SERIES_COLOURS.length] },
            since,
          ),
        )
      }
    })
    return {
      buckets: axis.buckets,
      granularity: axis.granularity,
      series: out,
      hiddenBefore: all.length - dates.length,
    }
  }, [dancers, roles, rolesWithData, range])

  return (
    // Solid backing — the background effect shines straight through a chart
    // and makes the lines almost impossible to follow.
    <section className="space-y-5 rounded-xl border border-border/60 bg-card/95 p-5 backdrop-blur-sm sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Points over time
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {granularity === "year" ? "By year" : "By month"} · add dancers to compare paths
            {hiddenBefore > 0 && ` · ${hiddenBefore} earlier ${hiddenBefore === 1 ? "result" : "results"} not shown`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex gap-1.5">
            {RANGES.map((r) => {
              const on = range === r.key
              return (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => setRange(r.key)}
                  aria-pressed={on}
                  className={cn(
                    "rounded-full border px-3 py-1 font-mono text-[0.7rem] transition-colors",
                    on
                      ? "border-primary/50 bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {r.label}
                </button>
              )
            })}
          </div>

        {rolesWithData.length > 1 && (
          <div className="flex gap-1.5">
            {rolesWithData.map((role) => {
              const on = roles.includes(role)
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() =>
                    setRoles((prev) =>
                      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
                    )
                  }
                  aria-pressed={on}
                  className={cn(
                    "rounded-full border px-3 py-1 font-mono text-[0.7rem] uppercase tracking-[0.12em] transition-colors",
                    on
                      ? "border-primary/50 bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {role}
                </button>
              )
            })}
          </div>
        )}
        </div>
      </div>

      <Timeline buckets={buckets} series={series} granularity={granularity} />

      <div className="flex flex-wrap items-center gap-2">
        {dancers.map((d, i) => (
          <span
            key={d.id}
            className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs"
          >
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ background: SERIES_COLOURS[i % SERIES_COLOURS.length] }}
            />
            <span className="text-foreground">{d.name}</span>
            {/* The first dancer is the record being viewed, so it stays. */}
            {i > 0 && (
              <button
                type="button"
                onClick={() => onRemove(d.id)}
                aria-label={`Remove ${d.name}`}
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </span>
        ))}

        <div ref={boxRef} className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            <Plus className="h-3.5 w-3.5" />
          </span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => results.length > 0 && setOpen(true)}
            placeholder="Add a dancer"
            className="h-8 w-48 rounded-full border border-dashed border-border bg-transparent pl-8 pr-3 text-xs text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/60"
          />

          {open && results.length > 0 && (
            <ul className="absolute bottom-full left-0 z-40 mb-2 w-72 overflow-hidden rounded-lg border border-border bg-card shadow-lg">
              {results
                .filter((r) => !dancers.some((d) => d.id === r.wscid))
                .slice(0, 6)
                .map((r) => {
                  const name = r.name.replace(/\s*\(\d+\)\s*$/, "")
                  return (
                    <li key={r.wscid}>
                      <button
                        type="button"
                        onClick={() => {
                          onAdd(r.wscid, name)
                          setQuery("")
                          setOpen(false)
                        }}
                        className="flex w-full items-baseline justify-between gap-3 px-3 py-2 text-left text-xs transition-colors hover:bg-muted/60"
                      >
                        <span className="text-foreground">{name}</span>
                        <span className="font-mono tabular-nums text-muted-foreground">{r.wscid}</span>
                      </button>
                    </li>
                  )
                })}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
