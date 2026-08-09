"use client"

import { useEffect, useState } from "react"
import RibbonTrails from "@/components/originkit/ribbon-trails"

// Originkit's Ribbon Trails on the pointer. Desktop only — there's no cursor
// to trail on a touch screen, and it would just burn battery.
export function RibbonCursor() {
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    setEnabled(fine && !still)
  }, [])

  if (!enabled) return null

  return (
    // Below the content, not above it. At z-50 the ribbons drew straight across
    // the chart and obscured the lines they were meant to decorate.
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0">
      {/* Restrained on purpose — there's already a strong effect behind the
          page, and two loud ones fight each other. */}
      <RibbonTrails
        colors={["#f5b544", "#e08b2f", "#c2703a"]}
        colorShift={2}
        opacity={14}
        thickness={1}
        trails={14}
        trailLength={26}
        label={false}
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  )
}
