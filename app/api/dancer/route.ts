import { type NextRequest, NextResponse } from "next/server"

const WSDC_FIND = "https://points.worldsdc.com/lookup2020/find"

/**
 * How long a dancer's record is considered current.
 *
 * Points only move when someone competes and an event submits results, which
 * happens on the order of weeks. An hour of staleness is invisible to a dancer
 * and turns almost every lookup into a cache hit.
 */
const CACHE_SECONDS = 3600

/**
 * A dancer's competition record, straight from the WSDC registry.
 *
 * This used to do two round trips. The first fetched the registry's HTML purely
 * to scrape a `_token` out of it, and the second sent that token along with the
 * query. It was the single reason the page took ten seconds to answer.
 *
 * Two things turned out to be true. There is no `_token` in that page any more,
 * so the scrape always failed and always fell through to a hard-coded token
 * committed in the source. And the endpoint does not check the token at all —
 * the same request with no token whatsoever returns byte-for-byte the same
 * response. The fallback "worked" only because nothing was ever validating it.
 *
 * So the first request is gone, and with it the hard-coded value. One call,
 * roughly six hundred milliseconds instead of ten seconds.
 */
export async function GET(request: NextRequest) {
  const wscid = request.nextUrl.searchParams.get("wscid")

  if (!wscid || !/^\d+$/.test(wscid)) {
    return NextResponse.json({ error: "A numeric wscid is required" }, { status: 400 })
  }

  try {
    const response = await fetch(WSDC_FIND, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "WSDC Registry Lookup",
      },
      body: `num=${encodeURIComponent(wscid)}`,
      // Next's own data cache, keyed on this request. Survives between
      // invocations on the same instance, unlike anything held in memory.
      next: { revalidate: CACHE_SECONDS },
    })

    if (!response.ok) {
      return NextResponse.json(
        { error: "The WSDC registry did not respond" },
        { status: 502 },
      )
    }

    const data = await response.json()

    /*
      This is a GET so that it can actually be cached. The old route was a POST,
      and no CDN caches those — every lookup went all the way to the registry
      even when ten people asked for the same dancer in the same minute.

      `stale-while-revalidate` means a repeat visitor gets an instant answer
      from the edge while the refresh happens behind them.
    */
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=86400`,
      },
    })
  } catch {
    return NextResponse.json({ error: "Could not reach the WSDC registry" }, { status: 502 })
  }
}
