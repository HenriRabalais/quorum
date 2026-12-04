# Quorum prototype

Clickable phone screens for Quorum, the same files as the frames on the Twombly canvas
(https://twombly.app/mvekf3383gtt). They're static HTML and don't touch Supabase.

## Open it

From the repo root: `python3 -m http.server 8000 --directory prototype`, then open
http://localhost:8000/App.dc.html. Opening the file straight from disk may not work, because
some browsers block its scripts.

`App.dc.html` is the latest version: the light map home, with Map, Following and You.
The other files are single screens and the earlier version (`Main.dc.html` and the screens it links to).

## The map home (App.dc.html)

- Each pin is an issue. Its ring fills towards the next step: a petition at 25 neighbours, the
  neighbourhood council at 450, the council agenda at 1,300 and a public hearing at 2,600. The step
  colours are pastel placeholders until the brand colours are set.
- The drawer shows the change most neighbours want. Swipe it up for every issue nearby, sorted by
  most popular or most recent.
- The photos in `photos/` are placeholders from Wikimedia Commons; credits are in `photos/CREDITS.txt`.
