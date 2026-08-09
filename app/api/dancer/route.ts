import { type NextRequest, NextResponse } from "next/server"

const WSDC_FIND = "https://points.worldsdc.com/lookup2020/find"

// Points only move when an event submits results — hours of staleness is fine.
const CACHE_SECONDS = 3600

export async function GET(request: NextRequest) {
  const wscid = request.nextUrl.searchParams.get("wscid")

  if (!wscid || !/^\d+$/.test(wscid)) {
    return NextResponse.json({ error: "A numeric wscid is required" }, { status: 400 })
  }

  try {
    // No `_token` needed — the endpoint never checked it. See DOCS.md.
    const response = await fetch(WSDC_FIND, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "WSDC Registry Lookup",
      },
      body: `num=${encodeURIComponent(wscid)}`,
      next: { revalidate: CACHE_SECONDS },
    })

    if (!response.ok) {
      return NextResponse.json({ error: "The WSDC registry did not respond" }, { status: 502 })
    }

    const data = await response.json()

    // A GET so the edge can cache it; nothing caches a POST.
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=86400`,
      },
    })
  } catch {
    return NextResponse.json({ error: "Could not reach the WSDC registry" }, { status: 502 })
  }
}
