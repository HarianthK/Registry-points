"use client"

import { useEffect, useState } from "react"
import LetterSwing from "@/components/originkit/letter-swing"

// Originkit's Letter Swing on the dancer's name — letters swing down into
// place, which is a fair thing to do on a west coast swing site.
export function DancerName({ name }: { name: string }) {
  const [still, setStill] = useState(false)
  const [size, setSize] = useState(56)

  useEffect(() => {
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    const fit = () => setSize(window.innerWidth < 640 ? 34 : window.innerWidth < 1024 ? 46 : 60)
    fit()
    window.addEventListener("resize", fit)
    return () => window.removeEventListener("resize", fit)
  }, [])

  if (still) {
    return (
      <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">{name}</h2>
    )
  }

  return (
    <LetterSwing
      // Keyed on the name so it replays when a different dancer is looked up.
      key={name}
      text={name}
      tag="h2"
      color="currentColor"
      font={{
        fontFamily: "inherit",
        fontWeight: 600,
        fontSize: size,
        lineHeight: "1.05em",
        letterSpacing: "-0.02em",
        textAlign: "left",
      }}
      startRotation={78}
      stagger={0.045}
      transformOrigin="top center"
    />
  )
}
