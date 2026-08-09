"use client"

import { useEffect, useState } from "react"
import WaveArcs from "@/components/originkit/wave-arcs"

// Originkit's Wave Arcs, themed. The converging fan is the slot, drawn.
export function WaveArcsBackground() {
  const [tone, setTone] = useState({ bg: "#0b0d12", line: "rgb(245,181,68)" })

  useEffect(() => {
    const read = () => {
      const dark = document.documentElement.classList.contains("dark")
      setTone(
        dark
          ? { bg: "#0b0d12", line: "rgb(245,181,68)" }
          : { bg: "#f7f8fa", line: "rgb(60,90,190)" },
      )
    }
    read()
    const observer = new MutationObserver(read)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    return () => observer.disconnect()
  }, [])

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 opacity-40">
      <WaveArcs
        backgroundColor={tone.bg}
        lineColor={tone.line}
        lineWidth={1.2}
        lineCount={64}
        speed={4}
        glow={10}
        interactive
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  )
}
