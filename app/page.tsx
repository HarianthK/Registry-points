"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import { Search, Moon, Sun } from "lucide-react"
import { Scoreboard } from "@/components/scoreboard"
import { ShareCard } from "@/components/share-card"
import { DancerName } from "@/components/dancer-name"
import { Comparison, type LoadedDancer } from "@/components/comparison"
import { divisionName } from "@/lib/divisions"

type AutocompleteResult = { name: string; wscid: number }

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

type DancerData = {
  dominate_data: {
    dancer: { first_name: string; last_name: string; wscid: number }
    level: { required: string; allowed: string; reason: string }
    placements: Record<string, Record<string, DivisionData>>
    recent_year: string
  }
  dominate_role: string
  recent_year: string
}

// "Primary Role Leader" → "Leader".
function shortRole(role: string) {
  return role?.replace(/^.*Role\s*/i, "") || ""
}

export default function WSDCRegistry() {
  const [searchTerm, setSearchTerm] = useState("")
  const [suggestions, setSuggestions] = useState<AutocompleteResult[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [selectedDancer, setSelectedDancer] = useState<DancerData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [darkMode, setDarkMode] = useState(true)
  const searchRef = useRef<HTMLDivElement>(null)
  const [roster, setRoster] = useState<LoadedDancer[]>([])
  const lastChosen = useRef("")

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode)
  }, [darkMode])

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener("mousedown", onClickOutside)
    return () => document.removeEventListener("mousedown", onClickOutside)
  }, [])

  // Debounced, so a fast typist doesn't fire a request per keystroke.
  useEffect(() => {
    if (searchTerm.trim().length < 2) {
      setSuggestions([])
      return
    }
    // Choosing a dancer writes their name into the box, which would otherwise
    // look like typing and immediately reopen the list over their record.
    if (searchTerm === lastChosen.current) return
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/autocomplete?q=${encodeURIComponent(searchTerm)}`)
        const data = await response.json()
        setSuggestions(Array.isArray(data) ? data : [])
        setShowSuggestions(true)
      } catch {
        setSuggestions([])
      }
    }, 180)
    return () => clearTimeout(timer)
  }, [searchTerm])

  const fetchDancer = async (wscid: number) => {
    setLoading(true)
    setError("")
    try {
      const response = await fetch(`/api/dancer?wscid=${encodeURIComponent(wscid)}`)
      if (!response.ok) throw new Error("lookup failed")
      const data = await response.json()
      setSelectedDancer(data)
      const who = data?.dominate_data?.dancer
      setRoster([
        { id: wscid, name: who ? `${who.first_name} ${who.last_name}` : "This dancer", record: data },
      ])
      setShowSuggestions(false)
    } catch {
      setError("Could not load that dancer's record. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const choose = (suggestion: AutocompleteResult) => {
    const name = suggestion.name.replace(/\s*\(\d+\)\s*$/, "")
    lastChosen.current = name
    setSearchTerm(name)
    setSuggestions([])
    setShowSuggestions(false)
    fetchDancer(suggestion.wscid)
  }

  const addToRoster = async (wscid: number, name: string) => {
    try {
      const response = await fetch(`/api/dancer?wscid=${encodeURIComponent(wscid)}`)
      if (!response.ok) return
      const record = await response.json()
      setRoster((prev) => (prev.some((d) => d.id === wscid) ? prev : [...prev, { id: wscid, name, record }]))
    } catch {
      // A dancer failing to load shouldn't disturb the ones already charted.
    }
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Enter" && suggestions.length > 0) choose(suggestions[0])
    if (event.key === "Escape") setShowSuggestions(false)
  }

  const record = selectedDancer?.dominate_data
  const dances = record ? Object.entries(record.placements) : []

  return (
    // No background here — body carries it, so the trails behind show through.
    <div className="min-h-screen">
      <header className="border-b border-border/60">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <div>
            <p className="font-mono text-sm font-semibold tracking-[0.2em] text-foreground">WSDC REGISTRY</p>
            <p className="mt-0.5 text-xs text-muted-foreground">World Swing Dance Council points</p>
          </div>
          <button
            type="button"
            onClick={() => setDarkMode((v) => !v)}
            aria-label="Switch theme"
            className="rounded-md border border-border/60 p-2 text-muted-foreground transition-colors hover:text-foreground"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 pb-24">
        <section className="py-14 sm:py-20">
          <h1 className="max-w-2xl text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-6xl">
            Every point, every division, every event.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground">
            Look up any registered dancer and see how far they are from the next division.
          </p>

          <div ref={searchRef} className="relative mt-10 max-w-xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={onKeyDown}
              onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
              placeholder="Search a dancer by name"
              className="h-14 w-full rounded-lg border border-border bg-card pl-11 pr-4 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary/60"
            />

            {showSuggestions && suggestions.length > 0 && (
              <ul className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-lg border border-border bg-card shadow-lg">
                {suggestions.map((suggestion) => (
                  <li key={suggestion.wscid}>
                    <button
                      type="button"
                      onClick={() => choose(suggestion)}
                      className="flex w-full items-baseline justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-muted/60"
                    >
                      <span className="text-sm text-foreground">
                        {suggestion.name.replace(/\s*\(\d+\)\s*$/, "")}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        {suggestion.wscid}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {loading && (
          <p className="font-mono text-sm text-muted-foreground">Looking up the registry…</p>
        )}

        {error && (
          <p className="rounded-lg border border-destructive/40 px-4 py-3 text-sm text-destructive">{error}</p>
        )}

        {record && !loading && (
          <section className="space-y-10">
            <div className="border-b border-border/60 pb-6">
              <div className="text-foreground">
                <DancerName name={`${record.dancer.first_name} ${record.dancer.last_name}`} />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs uppercase tracking-[0.15em] text-muted-foreground">
                <span className="text-primary">{shortRole(selectedDancer.dominate_role)}</span>
                <span>{divisionName(record.level.required)}</span>
                <span className="tabular-nums">#{record.dancer.wscid}</span>
                <span className="tabular-nums">{record.recent_year}</span>
              </div>
            </div>

            {roster.length > 0 && (
              <Comparison
                dancers={roster}
                onAdd={addToRoster}
                onRemove={(id) => setRoster((prev) => prev.filter((d) => d.id !== id))}
              />
            )}

            {dances.map(([dance, levels], index) => (
              <div key={dance}>
                <h3 className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
                  {dance}
                </h3>
                <Scoreboard
                  levels={levels}
                  currentDivision={record.level.required}
                  record={record}
                  role={shortRole(selectedDancer.dominate_role)}
                />

                {/* Only on the primary dance — one card per record, not per section. */}
                {index === 0 && (
                  <div className="mt-6">
                    <ShareCard
                      name={`${record.dancer.first_name} ${record.dancer.last_name}`}
                      wscid={record.dancer.wscid}
                      role={shortRole(selectedDancer.dominate_role)}
                      division={record.level.required}
                      year={record.recent_year}
                      levels={levels}
                    />
                  </div>
                )}
              </div>
            ))}

            <p className="font-mono text-[0.7rem] leading-relaxed text-muted-foreground/70">
              Points and eligibility come from the WSDC registry. Thresholds shown are the
              published ones; All-Star entry runs on a sliding scale and is not estimated here.
            </p>
          </section>
        )}
      </main>
    </div>
  )
}
