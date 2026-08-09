import { type NextRequest, NextResponse } from "next/server"

const WSDC_AUTOCOMPLETE = "https://points.worldsdc.com/lookup2020/autocomplete"

/** Names change far more slowly than points do. */
const CACHE_SECONDS = 86400

type Suggestion = { name: string; wscid: number }

/**
 * Strips accents and punctuation so that what someone types can be compared
 * against what the registry stores.
 *
 * The registry itself only holds, in its own words, "transliteral english
 * names" — José is filed as Jose, Müller as Muller. So a dancer searching for
 * their own name the way they spell it finds nothing, which WSDC have publicly
 * acknowledged as a source of confusion alongside nicknames and changed
 * surnames. Normalising both sides makes the accented spelling work.
 */
function fold(value: string): string {
  return value
    .normalize("NFD")
    // The combining-marks block, written as escapes rather than literal
    // characters so it survives copying between editors and encodings.
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

/** Registry entries arrive as "First Last (12345)"; we only want the name. */
function bareName(entry: Suggestion): string {
  return entry.name.replace(/\s*\(\d+\)\s*$/, "")
}

/**
 * Ranks a suggestion against the query. Lower sorts first.
 *
 * The registry's own search matches from the start of the string, so typing a
 * surname returns everyone whose *first* name begins with those letters and
 * buries the person you meant. Scoring locally puts whole-word and surname
 * matches above incidental prefix ones.
 */
function score(entry: Suggestion, folded: string, terms: string[]): number {
  const name = fold(bareName(entry))
  const words = name.split(" ")

  if (name === folded) return 0
  if (words.some((w) => w === folded)) return 1
  if (name.startsWith(folded)) return 2
  // Every term present somewhere — handles "sebastian gabriel" typed backwards.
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
    /*
      Several phrasings of the same question, merged.

      The registry matches from the start of the full name and returns at most
      ten results, ordered by surname. That combination is what makes it feel
      broken: searching "gabriel" does not surface Gabriel Sebastian, because
      ten dancers whose surnames begin earlier in the alphabet fill the list
      first. Searching the full "gabriel sebastian" finds him immediately.

      So the whole phrase is asked first, then the same words the other way
      round — people type surnames first all the time — and finally the leading
      term on its own to keep partial typing responsive. Duplicates collapse on
      the way out, and every one of these is cached for a day.
    */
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
      // Anything that matches nothing at all is noise from the per-term fan-out.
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
