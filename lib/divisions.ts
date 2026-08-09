export type DivisionCode = "NEW" | "NOV" | "INT" | "ADV" | "ALS" | "CHMP"

export type Division = {
  code: DivisionCode
  name: string
  // Points that open the next division.
  advanceAt: number | null
  // Points at which promotion stops being a choice.
  mandatoryAt: number | null
  next: DivisionCode | null
}

// Thresholds per DOCS.md. All-Star runs on a sliding scale, so it has none.
export const DIVISIONS: Record<DivisionCode, Division> = {
  NEW: { code: "NEW", name: "Newcomer", advanceAt: 1, mandatoryAt: 1, next: "NOV" },
  NOV: { code: "NOV", name: "Novice", advanceAt: 16, mandatoryAt: 30, next: "INT" },
  INT: { code: "INT", name: "Intermediate", advanceAt: 30, mandatoryAt: 45, next: "ADV" },
  ADV: { code: "ADV", name: "Advanced", advanceAt: 60, mandatoryAt: 90, next: "ALS" },
  ALS: { code: "ALS", name: "All-Star", advanceAt: null, mandatoryAt: null, next: "CHMP" },
  CHMP: { code: "CHMP", name: "Champion", advanceAt: null, mandatoryAt: null, next: null },
}

export const DIVISION_ORDER: DivisionCode[] = ["NEW", "NOV", "INT", "ADV", "ALS", "CHMP"]

export type Progress = {
  division: Division
  points: number
  toAdvance: number | null
  toMandatory: number | null
  // 0–1 along the run from nothing to mandatory promotion.
  fraction: number
  // Next division is open but not yet forced.
  canMoveUp: boolean
}

// Null where no threshold is published, so callers draw nothing.
export function progressIn(code: DivisionCode, points: number): Progress | null {
  const division = DIVISIONS[code]
  if (!division || division.advanceAt === null || division.mandatoryAt === null) return null

  const toAdvance = Math.max(0, division.advanceAt - points)
  const toMandatory = Math.max(0, division.mandatoryAt - points)

  return {
    division,
    points,
    toAdvance,
    toMandatory,
    fraction: Math.min(1, points / division.mandatoryAt),
    canMoveUp: toAdvance === 0 && toMandatory > 0,
  }
}

// Phrased the way a dancer would say it, not as a raw number.
export function progressSentence(progress: Progress): string {
  const { division, toAdvance, toMandatory } = progress
  const nextName = division.next ? DIVISIONS[division.next].name : null

  if (toMandatory === 0) {
    return `Past ${division.mandatoryAt} points — ${nextName ?? "the next division"} from here.`
  }
  if (toAdvance === 0) {
    return `Eligible for ${nextName}. ${toMandatory} more and the move is automatic.`
  }
  return `${toAdvance} ${toAdvance === 1 ? "point" : "points"} to ${nextName}.`
}

export function divisionName(code: string): string {
  return DIVISIONS[code as DivisionCode]?.name ?? code
}
