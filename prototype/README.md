# Quorum prototype

Clickable phone screens for Quorum, the same files as the frames on the Twombly canvas
(https://twombly.app/mvekf3383gtt). They're static HTML and don't touch Supabase.

## Open it

From the repo root: `python3 -m http.server 8000 --directory prototype`, then open
http://localhost:8000/App.dc.html. Opening the file straight from disk may not work, because
some browsers block its scripts.

Open `App.dc.html` (or `FixSee.dc.html`) to play the whole flow. Each other file starts the same app at one step:

| Story | Steps |
|---|---|
| Fix: full bins | `FixSee` sees an issue (Nick's video), `FixMap` opens Quorum, `FixChoose` fix or change, `FixCamera` takes a photo (screen recording), `FixReview` checks the photo (retake or use it), `FixNote` adds a note, `FixSent` sent |
| Vote: a bench | `VoteSee` sees a spot (Nick's video), `VoteIssue` opens the issue, `VoteIn` adds their voice, which tips it to 25, then `VotePetition` shows the AI drafting the petition, signing it with 25 names and filing it with the district |
| Tabs | `Following`, `You` |

The map moves like Google Maps: drag with one finger, pinch with two, double-tap or scroll to zoom.

- Each pin's ring fills towards the next step: a petition at 25, the neighbourhood council at 450, the
  district plenary agenda at 1,300 and a public hearing at 2,600 (`docs/civic-routes.md`). The step
  colours are pastel placeholders until the brand colours are set.
- The videos in `media/` and the bins and planter stills were shot in the Eixample. The other photos
  are placeholders; credits and the map's OpenStreetMap attribution are in `photos/CREDITS.txt`.
