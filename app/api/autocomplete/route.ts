import { type NextRequest, NextResponse } from "next/server"

const WSDC_AUTOCOMPLETE = "https://points.worldsdc.com/lookup2020/autocomplete"

// Names change far more slowly than points do.
const CACHE_SECONDS = 86400

type Suggestion = { name: string; wscid: number }

// The registry stores plain english spellings only, so fold both sides.
function fold(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

// Entries arrive as "First Last (12345)".
function bareName(entry: Suggestion): string {
  return entry.name.replace(/\s*\(\d+\)\s*$/, "")
}

// Lower sorts first. Puts whole-word and surname matches above prefix noise.
function score(entry: Suggestion, folded: string, terms: string[]): number {
  const name = fold(bareName(entry))
  const words = name.split(" ")

  if (name === folded) return 0
  if (words.some((w) => w === folded)) return 1
  if (name.startsWith(folded)) return 2
  if (terms.every((t) => words.some((w) => w.startsWith(t)))) return 3
  if (name.includes(folded)) return 4
  return 5
}

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q") ?? ""
  const folded = fold(query)

  if (folded.length < 2) return NextResponse.json([])

  const terms = folded.split(" ").filter(Boolean)

  try {
    // Upstream matches from the name's start and caps at 10 by surname, so ask
    // several phrasings and merge — see DOCS.md.
    const phrasings = new Set<string>([folded])
    if (terms.length === 2) phrasings.add(`${terms[1]} ${terms[0]}`)
    if (terms.length > 1) phrasings.add(terms[0])

    const responses = await Promise.all(
      [...phrasings].slice(0, 3).map((phrase) =>
        fetch(`${WSDC_AUTOCOMPLETE}?q=${encodeURIComponent(phrase)}`, {
          headers: { "User-Agent": "WSDC Registry Lookup" },
          next: { revalidate: CACHE_SECONDS },
        })
          .then((r) => (r.ok ? (r.json() as Promise<Suggestion[]>) : []))
          .catch(() => [] as Suggestion[]),
      ),
    )

    const byId = new Map<number, Suggestion>()
    for (const list of responses) {
      for (const entry of list) if (entry?.wscid) byId.set(entry.wscid, entry)
    }

    const ranked = [...byId.values()]
      .map((entry) => ({ entry, rank: score(entry, folded, terms) }))
      // Rank 5 is noise pulled in by the per-term fan-out.
      .filter(({ rank }) => rank < 5)
      .sort((a, b) => a.rank - b.rank || bareName(a.entry).localeCompare(bareName(b.entry)))
      .slice(0, 8)
      .map(({ entry }) => entry)

    return NextResponse.json(ranked, {
      headers: {
        "Cache-Control": `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=604800`,
      },
    })
  } catch {
    return NextResponse.json({ error: "Could not reach the WSDC registry" }, { status: 502 })
  }
}
