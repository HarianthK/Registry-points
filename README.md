# Registry Points

Look up a West Coast Swing dancer and see how their competition points are
going.

Live at **[registry-points.vercel.app](https://registry-points.vercel.app)**.

Every competitive West Coast Swing dancer has a points record with the World
Swing Dance Council. Points decide which division you compete in, so dancers
check them often. The official lookup works, but it hands you a wall of rows
and leaves you to add things up yourself.

This does the adding up.

## What you get

Type a name and you'll see:

- **Your points in every division**, newest first, with the division you're
  currently in lit up.
- **How close you are to moving up.** Not just "you have 22 points" but "8
  more and you're in Intermediate."
- **How long that is likely to take**, read from your rate over the last couple
  of years. "At about 7 points a year, Advanced is about a year and a half off."
  It says nothing at all rather than guessing when a guess would be invented:
  too few recent events to have a rate, already eligible, or a division with no
  published threshold.
- **A chart of your competitions over time**, so you can see whether you're
  climbing steadily or had one big year.
- **A comparison**, if you add other dancers. Everyone goes on one chart over
  the same span of years, so you can actually see who was where and when.
- **A card you can save**, sized for posting, with your name, division and
  points on it.

## How the divisions work

Points move you up a ladder: Novice, Intermediate, Advanced, then All-Star and
Champion at the top. Each rung has a number of points you need before you may
move up, and a higher number where you must.

All-Star and Champion work differently, there's no published number, it's
decided case by case. So the app shows no progress bar for those, rather than
inventing one. If you're an All-Star, the line it shows you is about the
nearest rung still in play, not the one you're on.

## Where the data comes from

Straight from the official WSDC registry, live, every time. Nothing is stored
here and nothing is guessed. If the registry is down, this is down.

Two things worth knowing:

**It's fast now.** The first version took about ten seconds per lookup because
it asked the registry for a session token before every search. It turned out
nothing ever checked that token, so the step came out. Lookups now take about
a seventh of a second, and repeat searches are cached for an hour to keep the
load off the registry.

**Search is forgiving.** Accents are ignored, and you can type a name in
whatever order comes to mind, "smith john" finds John Smith just as well as
"john smith" does.

## Running it

```bash
npm install
npm run dev
```

Then open <http://localhost:3000>. There's nothing to configure and no API key
to get, the registry's endpoints are public.

## Built with

Next.js, TypeScript and Tailwind. Animation by [Motion](https://motion.dev),
with a few pieces from [motion-primitives](https://motion-primitives.com) and
[OriginKit](https://www.originkit.dev/) copied in rather than installed.

The dependency list is deliberately short, ten packages. An earlier version
had fifty-three, including twenty-eight separate Radix UI packages for
components that are a few lines of plain markup each. Removing them took a
hundred and thirty-one packages out of the install and changed nothing on
screen.

## A note on fairness

This reads a public registry and shows you your own numbers more clearly. It
doesn't scrape in bulk, store anything, or pretend to be an official source.
Points shown here are whatever the WSDC registry says at the moment you look.
