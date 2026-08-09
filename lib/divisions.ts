/**
 * The competitive ladder, and how close a dancer is to the next rung.
 *
 * This is the part of the app that has to be right. Dancers know these numbers
 * by heart — they are the thing people talk about at events — and a tool that
 * gets them wrong is worse than no tool at all. So two rules are followed
 * throughout:
 *
 * 1. Where WSDC state something themselves, their answer wins. The registry
 *    returns which division a dancer is *required* to enter and which they are
 *    *allowed* to enter. Those are never recalculated here, only displayed.
 *
 * 2. Where a number is derived, it is derived from published thresholds and
 *    presented as an estimate rather than a verdict.
 *
 * All-Star and Champion are deliberately left without progress bars. Entry to
 * All-Star runs on a sliding scale over a time window rather than a simple
 * total, and the registry's own `adv_sliding` and `as_sliding` fields come back
 * empty for many dancers, so any bar drawn there would be a guess wearing the
 * costume of a fact.
 */

export type DivisionCode = "NEW" | "NOV" | "INT" | "ADV" | "ALS" | "CHMP"

export type Division = {
  code: DivisionCode
  name: string
  /** Points within this division that make the next one available. */
  advanceAt: number | null
  /** Points at which a dancer is moved up whether they want it or not. */
  mandatoryAt: number | null
  next: DivisionCode | null
}

export const DIVISIONS: Record<DivisionCode, Division> = {
  NEW: { code: "NEW", name: "Newcomer", advanceAt: 1, mandatoryAt: 1, next: "NOV" },
  NOV: { code: "NOV", name: "Novice", advanceAt: 16, mandatoryAt: 30, next: "INT" },
  INT: { code: "INT", name: "Intermediate", advanceAt: 30, mandatoryAt: 45, next: "ADV" },
  ADV: { code: "ADV", name: "Advanced", advanceAt: 60, mandatoryAt: 90, next: "ALS" },
  // Sliding scale, not a flat total — see the note at the top of this file.
  ALS: { code: "ALS", name: "All-Star", advanceAt: null, mandatoryAt: null, next: "CHMP" },
  CHMP: { code: "CHMP", name: "Champion", advanceAt: null, mandatoryAt: null, next: null },
}

/** Ladder order, lowest first. */
export const DIVISION_ORDER: DivisionCode[] = ["NEW", "NOV", "INT", "ADV", "ALS", "CHMP"]

export type Progress = {
  division: Division
  points: number
  /** Points still needed before the next division opens up. */
  toAdvance: number | null
  /** Points before promotion stops being a choice. */
  toMandatory: number | null
  /** 0–1 along the run from nothing to mandatory promotion. */
  fraction: number
  /** True once the next division is available but not yet forced. */
  canMoveUp: boolean
}

/**
 * Where a dancer stands within one division.
 *
 * Returns null for divisions with no published threshold, so callers render
 * nothing rather than an invented bar.
 */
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

/**
 * The sentence that goes under the bar.
 *
 * Written the way a dancer would say it out loud, because the number on its own
 * means nothing to someone who has to translate it into "how many more events".
 */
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

/** Full name for a division code, falling back to the code itself. */
export function divisionName(code: string): string {
  return DIVISIONS[code as DivisionCode]?.name ?? code
}
