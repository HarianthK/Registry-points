import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const query = searchParams.get("q")

  if (!query || query.length < 2) {
    return NextResponse.json([])
  }

  try {
    const response = await fetch(`https://points.worldsdc.com/lookup2020/autocomplete?q=${encodeURIComponent(query)}`, {
      headers: {
        "User-Agent": "WSDC Registry Lookup",
      },
    })

    if (!response.ok) {
      throw new Error("Failed to fetch suggestions")
    }

    const data = await response.json()
    return NextResponse.json(data.slice(0, 8))
  } catch (error) {
    console.error("Error fetching suggestions:", error)
    return NextResponse.json({ error: "Failed to fetch suggestions" }, { status: 500 })
  }
}
