export type Role = "leader" | "follower"

export type Bucket = { key: string; label: string; start: number }

export type Point = { key: string; points: number; comps: number }

export type Series = {
  id: string
  name: string
  role: Role
  colour: string
  points: Point[]
  total: number
}

type Competition = { points: number; event: { date: string } }

// Months while the span is short enough to read, years once it isn't.
const MONTHLY_LIMIT_MONTHS = 36

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

// Registry dates look like "July 2026" — Date parses these reliably.
export function parseEventDate(date: string): Date | null {
  const d = new Date(date)
  return Number.isNaN(d.getTime()) ? null : d
}

function monthsBetween(a: Date, b: Date) {
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth())
}

/** The shared axis: every bucket from the earliest event to the latest. */
export function buildAxis(dates: Date[]): { buckets: Bucket[]; granularity: "month" | "year" } {
  if (dates.length === 0) return { buckets: [], granularity: "year" }

  const sorted = [...dates].sort((a, b) => a.getTime() - b.getTime())
  const first = sorted[0]
  const last = sorted[sorted.length - 1]
  const granularity = monthsBetween(first, last) <= MONTHLY_LIMIT_MONTHS ? "month" : "year"

  const buckets: Bucket[] = []
  if (granularity === "year") {
    for (let y = first.getFullYear(); y <= last.getFullYear(); y++) {
      buckets.push({ key: String(y), label: String(y), start: new Date(y, 0, 1).getTime() })
    }
    return { buckets, granularity }
  }

  const cursor = new Date(first.getFullYear(), first.getMonth(), 1)
  const end = new Date(last.getFullYear(), last.getMonth(), 1)
  while (cursor <= end) {
    const y = cursor.getFullYear()
    const m = cursor.getMonth()
    buckets.push({
      key: `${y}-${String(m + 1).padStart(2, "0")}`,
      // Only label the year on January, otherwise the axis is unreadable.
      label: m === 0 ? `${MONTHS[m]} ${y}` : MONTHS[m],
      start: new Date(y, m, 1).getTime(),
    })
    cursor.setMonth(m + 1)
  }
  return { buckets, granularity }
}

export function bucketKey(date: Date, granularity: "month" | "year"): string {
  return granularity === "year"
    ? String(date.getFullYear())
    : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
}

/** Flattens one role's placements into competitions, across every division. */
export function competitionsFor(record: unknown, role: Role): Competition[] {
  const side = (record as Record<string, any>)?.[role]
  const placements = side?.placements
  if (!placements) return []

  const out: Competition[] = []
  for (const divisions of Object.values(placements as Record<string, any>)) {
    for (const division of Object.values(divisions as Record<string, any>)) {
      for (const comp of division?.competitions ?? []) out.push(comp)
    }
  }
  return out
}

/** Points earned per bucket — not a running total, which would hide quiet years. */
export function seriesFrom(
  record: unknown,
  role: Role,
  buckets: Bucket[],
  granularity: "month" | "year",
  meta: { id: string; name: string; colour: string },
  since: Date | null = null,
): Series {
  const tally = new Map<string, { points: number; comps: number }>()

  for (const comp of competitionsFor(record, role)) {
    const date = parseEventDate(comp.event?.date ?? "")
    if (!date) continue
    if (since && date < since) continue
    const key = bucketKey(date, granularity)
    const cell = tally.get(key) ?? { points: 0, comps: 0 }
    cell.points += comp.points ?? 0
    cell.comps += 1
    tally.set(key, cell)
  }

  const points = buckets.map((b) => ({
    key: b.key,
    points: tally.get(b.key)?.points ?? 0,
    comps: tally.get(b.key)?.comps ?? 0,
  }))

  return {
    ...meta,
    role,
    points,
    total: points.reduce((sum, p) => sum + p.points, 0),
  }
}

/** Enough hues to stay distinguishable without turning into a rainbow. */
export const SERIES_COLOURS = ["#f5b544", "#4bb3a5", "#c96a8a", "#7c9cf5", "#9d8ae0"]

export type RangeKey = "12m" | "3y" | "all"

// Defaults to everything: WSDC points never expire, so the career total is the
// record. A 12-month default hid 82% of the reference dancer's history.
export const RANGES: { key: RangeKey; label: string; months: number | null }[] = [
  { key: "12m", label: "12 months", months: 12 },
  { key: "3y", label: "3 years", months: 36 },
  { key: "all", label: "All", months: null },
]

/** Cut-off for a range, or null when everything is wanted. */
export function rangeStart(key: RangeKey, now = new Date()): Date | null {
  const months = RANGES.find((r) => r.key === key)?.months
  if (!months) return null
  const start = new Date(now)
  start.setMonth(start.getMonth() - months)
  return start
}
