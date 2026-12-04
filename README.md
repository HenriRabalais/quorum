# Quorum

Walk the city, pin a photo, voice note or text to the spot you want changed. When 25 neighbours pile
onto the same spot, AI drafts the proposal and sends it to the city. The concept, demo story and
data model are in the team hub artifact.

Live app: https://quorum-chi-black.vercel.app (every push to `main` updates it within a minute).

Repo: https://github.com/HenriRabalais/quorum

## Run it

1. `git clone https://github.com/HenriRabalais/quorum.git`, then `cd quorum`
2. `npm install`
3. `npm run dev`, then open the address it prints.

`.env` holds the Supabase URL and public key. That key is meant to ship inside the app, and the
database rules decide what it can do.

Everyone's app talks to the same Supabase database, so a report one person adds shows up on every
screen within a second.

## Who owns what

Each person works in their own folder, so we can all push to `main` without stepping on each other.

| Folder | Owner | What |
|---|---|---|
| `src/features/auth` | Henri | DNI/NIE neighbour check |
| `src/features/map` | Valky | Map of spots, progress rings, "close to you" list |
| `src/features/spot` | Alexis | Spot detail, capture (photo, voice, text) |
| `src/lib` | Henri | Database calls (`api.ts`) and the shared types (`types.ts`) |
| `supabase` | Henri | Schema and demo data |

`src/lib/types.ts` is the data contract. Ask Henri before changing it, because the database has to
change with it.

## Working together

- Pull before you start and before you push: `git pull --rebase`.
- Commit small and often, straight to `main`.
- Feature freeze at 2:00. After that, only fixes for the demo.

## Database

`supabase/schema.sql` builds the tables, and `supabase/seed.sql` loads the demo data: run both in
the Supabase SQL Editor. Running the seed again resets the demo. The demo spot ("Unsafe crossing by
the school", Provença × Girona) starts at 24 of 25 voices, so the report added on stage tips it into
drafting. To rehearse again, call `resetDemo()` (or run `select reset_demo();` in the SQL Editor):
it removes the voices added since seeding and puts the spot back to 24.

Calls the app can make (all in `src/lib/api.ts`): `listSpots`, `getSpot`, `listReports`,
`nearbySpots`, `addReport` (joins the nearest matching spot within 30 m or starts a new one),
`uploadMedia`, `getProposal`, `onChanges` (live updates), `resetDemo`.
