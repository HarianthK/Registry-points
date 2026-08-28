import { DIVISIONS, progressIn, type DivisionCode } from "@/lib/divisions"
import { competitionsFor, parseEventDate, type Role } from "@/lib/timeline"

// How far back to read someone's rate from. A year is too short — a dancer who
// happened to miss one event looks stalled — and everything is too long, since
// people compete more as they improve.
const WINDOW_MONTHS = 24

// Below this there is no rate worth extrapolating, only noise.
const MIN_COMPETITIONS = 3

export type Pace = {
  pointsPerYear: number
  competitions: number
  pointsNeeded: number
  monthsToGo: number
  nextName: string
}

/**
 * How long until the next division, at the rate of the last couple of years.
 * Deliberately null rather than a guess whenever the answer would be made up:
 * too few events to have a rate, no published threshold to aim at, or already
 * past it.
 */
export function paceToNext(
  record: unknown,
  role: Role,
  code: DivisionCode,
  points: number,
  now = new Date(),
): Pace | null {
  const progress = progressIn(code, points)
  if (!progress) return null // All-Star and Champion publish no threshold.

  const pointsNeeded = progress.toAdvance
  if (pointsNeeded === null || pointsNeeded === 0) return null // Already there.

  const nextName = progress.division.next ? DIVISIONS[progress.division.next].name : null
  if (!nextName) return null

  const cutoff = new Date(now)
  cutoff.setMonth(cutoff.getMonth() - WINDOW_MONTHS)

  let earned = 0
  let competitions = 0
  let earliest: Date | null = null

  for (const comp of competitionsFor(record, role)) {
    const date = parseEventDate(comp.event?.date ?? "")
    if (!date || date < cutoff || date > now) continue
    earned += Number(comp.points) || 0
    competitions += 1
    if (!earliest || date < earliest) earliest = date
  }

  if (competitions < MIN_COMPETITIONS || earned <= 0 || !earliest) return null

  // Measured from the first event in the window rather than the window itself,
  // so somebody who only started competing last spring is not treated as having
  // been slow for the eighteen months before that.
  const years = Math.max((now.getTime() - earliest.getTime()) / (365.25 * 24 * 3600 * 1000), 0.5)
  const pointsPerYear = earned / years
  if (pointsPerYear <= 0) return null

  return {
    pointsPerYear,
    competitions,
    pointsNeeded,
    monthsToGo: Math.round((pointsNeeded / pointsPerYear) * 12),
    nextName,
  }
}

/** Phrased as a dancer would say it, and vague where the estimate is vague. */
export function paceSentence(pace: Pace): string {
  const { monthsToGo, nextName, pointsPerYear } = pace
  const rate = `about ${Math.round(pointsPerYear)} points a year`

  if (monthsToGo <= 2) return `At ${rate}, ${nextName} is a couple of months away.`
  if (monthsToGo < 12) return `At ${rate}, that is roughly ${monthsToGo} months to ${nextName}.`
  if (monthsToGo < 24) return `At ${rate}, ${nextName} is about a year and a half off.`

  const years = Math.round(monthsToGo / 12)
  return `At ${rate}, ${nextName} is ${years} or so years away.`
}
