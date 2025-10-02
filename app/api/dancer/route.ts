import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { wscid } = await request.json()

    if (!wscid) {
      return NextResponse.json({ error: "WSCID is required" }, { status: 400 })
    }

    // First, get the token by making a request to get the page with the token
    const tokenResponse = await fetch("https://points.worldsdc.com/lookup2020/", {
      headers: {
        "User-Agent": "WSDC Registry Lookup",
      },
    })

    if (!tokenResponse.ok) {
      throw new Error("Failed to get token")
    }

    // Extract token from the HTML response
    const tokenData = await tokenResponse.text()
    const tokenMatch = tokenData.match(/name="_token"\s+value="([^"]+)"/i)
    const token = tokenMatch ? tokenMatch[1] : "XYJsU1qJyntxKZQpAYrDfAUFC6k50SPMSR0U854x"

    // Now make the request with the new format
    const response = await fetch("https://points.worldsdc.com/lookup2020/find", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "WSDC Registry Lookup",
      },
      body: `num=${wscid}&_token=${token}`,
    })
    // console.log("Response:", response)
    if (!response.ok) {
      throw new Error("Failed to fetch dancer data")
    }

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    console.error("Error fetching dancer data:", error)
    return NextResponse.json({ error: "Failed to fetch dancer data" }, { status: 500 })
  }
}
