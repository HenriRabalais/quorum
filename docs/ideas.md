# Ideas: residents and the city improving Barcelona together

Written 2026-12-04 to turn Quorum from a list of complaints into a shared channel between neighbours and
the city. It builds on [landscape.md](landscape.md) (what exists, what moves a decision-maker) and
[civic-routes.md](civic-routes.md) (routes, thresholds, deadlines) and does not repeat them.

**The principles these ideas serve**, in Henri's words: "a system for collaboration and communication,
open channels of communication"; "we don't want to step on their toes and create an alternative"; "not
fighting the government, but actually helping them work alongside its citizens"; "transparent and easy to
use"; "knowing where the funds of your city are going"; "they're participating in a system, they're
enacting their civic duty"; and "how do we work together to make the city a better place to live for all
of us".

**How to read the data notes.** Every dataset below was queried through the Open Data BCN CKAN API
(`https://opendata-ajuntament.barcelona.cat/data/api/3/action/`) on 2026-12-04. ⚠️ marks something that
could not be confirmed. *Inferred* marks a conclusion drawn from the data rather than stated in it.

**Sizes.** "Tonight" means under 30 minutes, before the 20:00 feature freeze, and back end or data only
(Henri's `supabase/` and `src/lib/`), since Alexis and Valky own the screens. "After" means after the
hackathon.

## Tonight: the top three

### 1. The petition offers to work with the district, not only asks

**What the resident sees.** The Catalan letter that the 25th voice produces reads as neighbours offering
help: it names what the city already did nearby, asks for one specific, cheap measure at this corner, and
offers what the neighbours will do in return (present it at the Consell de Barri de la Dreta de
l'Eixample, take part in the school-environments table, volunteer at drop-off and pick-up).

**Why it serves the principles.** This is the single place where Quorum speaks to the city, so its tone
decides whether Quorum reads as an ally or an alternative. Landscape.md found that going around the AVV
makes enemies and that the *Protegim les escoles* programme works "amb les comunitats educatives", so a
letter that offers hands and names existing allies is both kinder and more likely to get a real answer.

**What it needs.** A prompt change only, in `supabase/functions/draft-proposal/index.ts` (the system
prompt beside the IRIS instruction on line 57):

- Open by acknowledging the city's own work nearby (idea 2 supplies it), framed as "building on".
- Ask for one concrete measure (a raised crossing, a 20 km/h sign, an orange-painted school plaza, which
  are all in the programme's own toolkit per civic-routes.md §2), never "fix the area".
- Add a closing paragraph of offers: the neighbours ask to present at the next Consell de Barri, offer to
  join the district's school-environments table, and name the AVV Dreta de l'Eixample and the school's AFA
  as invited co-petitioners.
- Keep the existing rules: never name a person or business, cite IRIS as history, not as reports of this
  problem.

No new table, no screen change: the letter is already shown on the spot page.

### 2. "What the city is already doing here": public works and their cost within 100 m

**What the resident sees.** Next to the spot, and cited in the letter: the city's public works nearby,
each with its title, what it cost, when it started and finished, and who ran it. At Provença × Girona
that includes the Girona green axis (Diputació–Gran Via, finished July 2023) and the €2.45 million
pacification in front of the Sagrada Família (Marina, Provença–Mallorca, finished May 2026).

**Why it serves the principles.** It answers "where are the funds of my city going" with real euros at the
resident's own corner, and it turns the petition from "you did nothing" into "you did this, here is the
next step". It also shows residents that work is already happening, which is the honest picture.

**What it needs.** Dataset **Obres a l'espai públic** (`obres`), resource
`4e6b3bfe-2f47-4d35-aa7d-3e4bcc930cea` (CSV, datastore active), queried with `datastore_search_sql` the same
way the IRIS lookup works in `draft-proposal`.

| Field | What it holds |
|---|---|
| `titol`, `descripcio`, `ubicacio` | What the work is and where |
| `pressupost_licitacio`, `pressupost_adjudicacio` | Tendered and awarded cost in euros, as text |
| `data_inici`, `data_fi` | Start and planned or actual end |
| `estat` | `Finalitzada` or `En execució` |
| `promotor`, `constructor` | Who ordered it (BIMSA, the district, AGBAR, Endesa…) and who built it |
| `nom_districte`, `nom_barri` | District and barri names |
| `geometria_wgs84` | Polygon in WGS84 longitude/latitude, as WKT text |
| `url_web_obres` | The city's page for the work, when there is one |

Coverage, checked 2026-12-04: **the Eixample is covered**, with 240 works (210 finished, 30 under way),
starting from August 2021 to 23 November 2026. Only 89 of the 240 carry a cost: 42 of BIMSA's 93, 3 of the
district's own 15, none of Endesa's 11. *Inferred:* costs are published for public works, and utility and
private works mostly have none, so show "cost not published" rather than hiding the row. The resource's
own date says 11 March 2025, but its rows reach November 2026, so it is being refreshed; the dataset also
publishes quarterly ZIP snapshots (latest `2026_3T`, 1 October 2026).

**The cheapest version tonight:** a text match on `ubicacio` for the spot's two street names inside the
spot's district (the query above found the Girona and Provença works this way), added to the context the
Edge Function sends Claude, plus a `cityWorks(lat, lng)` call in `src/lib/api.ts` so Alexis can show it
later. A true 100 m match needs the polygon parsed, which is "after". ⚠️ The SQL endpoint's PostGIS support
was not tested.

### 3. A finished, thanked spot in the demo data

**What the resident sees.** On the map, beside the spots still gathering voices, one spot marked fixed: an
earlier problem the city solved, with a neighbour's photo of the result and a short thank-you to the crew,
and the city's answer time ("answered in 3 days").

**Why it serves the principles.** It shows the whole loop in the demo, so judges see a city that answers
and neighbours who say thank you, instead of a wall of complaints. It costs no screen work, because spot
status `fixed` already exists in the schema and the map already reads it.

**What it needs.** Rows in `supabase/seed.sql` only: one spot with `status = 'fixed'`, a handful of reports
on it, and one report whose `text` is a thank-you. Use a real, typical answer time from the city's own
data: for incidents in the Eixample closed in 2025, the median was **3 days** from filing to closing for
cleaning and for street maintenance, and **5.5 days** for mobility (IRIS file
`efc9fd4d-a812-427c-846d-a086d22012a4`, computed from the `*_DATA_ALTA` and `*_DATA_TANCAMENT` day, month
and year fields, filtering `DISTRICTE = 'Eixample'` and `TIPUS IN ('INCIDENCIA','ISSUE')`). *Inferred:*
closing a ticket in IRIS is not always the same as the physical fix, so the seed text says "the city
answered", not "fixed in 3 days".

**Also tonight if time is left:** the answer clock (idea 4) is a view of a few lines.

## The rest, ranked

### 4. The city's answer clock on every sent spot

**What the resident sees.** On a spot that has been sent: "Acknowledgement due by 14 December, answer due
by 4 March", turning to "answered" or "overdue, next step: the Síndic".

**Why.** It makes the city's side of the bargain visible without accusing anyone, and it is the
follow-through landscape.md says moves a decision-maker.

**Size.** Tonight, in principle: a view over `proposals` adding `sent_at + 10 days` and
`sent_at + 3 months` (civic-routes.md §4). Ranked below the top three because the prototype does not send
for real (Decision 2 in civic-routes.md), so the demo only shows it on a seeded sent spot.

### 5. A reply channel for the district

**What the resident sees.** The district's answer appears on the spot itself, from a verified district
account, and moves the spot to `seen`, `scheduled` or `fixed`. Residents can reply.

**Why.** "Open channels of communication" in the literal sense: one shared thread per place, where the
city can say "scheduled for March" without a formal letter. Better Reykjavik worked because the city
committed to answer (landscape.md §1).

**Size.** After. Needs a district role, a status change by that role, and an agreement with the district.
The statuses already exist in `spots.status`.

### 6. A weekly summary for the district

**What the district sees.** Once a week, one email or page for district staff: the places with the most
backing, each with its evidence already grouped (photos, voice transcripts, the city's own IRIS history
nearby), which route it belongs to, and how far each spot is from the next step on the scale.

**Why.** It saves the district work instead of adding to it, which is "helping them work alongside its
citizens" in practice: staff get sorted, located evidence in place of scattered single reports, on their
schedule. *Inferred:* a district that finds Quorum useful is more likely to answer in it (idea 5).

**Size.** After: a scheduled query over `spots_with_counts` and `proposals`, and an agreement on who
receives it.

### 7. Join the campaign that already exists

**What the resident sees.** On the spot: "Part of the AVV Dreta de l'Eixample's campaign for a calm
carrer de Girona", with a link to join the association or its next meeting, and the association listed as
co-petitioner.

**Why.** It hands existing groups Quorum's evidence instead of competing with them, which is the
"don't step on their toes" principle, and landscape.md found that going around the AVV is the main
political trap.

**Size.** After: a `campaigns` table linked to spots, filled by hand at first. ⚠️ No open dataset of
associations' live campaigns was looked for.

### 8. Offers, not only problems

**What the resident sees.** A fourth thing to pin besides a problem: an offer ("I can help at the school
crossing at 9:00", "I'll water this tree pit", "I can translate the letter to Urdu"). Offers gather on
the same spot as the problem and are listed in the petition as what the neighbours bring.

**Why.** It makes the act of participating constructive and gives the district something concrete to
accept; *Protegim les escoles* already relies on volunteers at drop-off and pick-up (civic-routes.md §2).

**Size.** After: a new report kind or category, which changes `src/lib/types.ts` and the capture screen.

### 9. Wishes, not only problems

**What the resident sees.** A way to pin an improvement they would like, with no fault behind it: a
bench, a tree, a play corner, a water fountain. Wishes gather backing on the spot like problems do, and
the petition presents them as proposals.

**Why.** It is the most direct way to show residents making the city better rather than reporting what is
wrong, and it gives the district ideas it can say yes to.

**Size.** After: a new report kind or category, which changes `src/lib/types.ts` and the capture screen,
like idea 8. Wishes that need money point to the participatory budget when one is open (civic-routes.md
§2).

### 10. Thank the crew, through the city's own channel

**What the resident sees.** When a spot is fixed, every backer is asked once: "Say thanks to the crew?"
One tap files a thank-you to the city.

**Why.** The city does record thanks, and almost nobody sends them: the IRIS file of requests closed in
2025 holds 531 thanks (392 `AGRAIMENT`, 139 `GRATITUDE`) against about 287,000 other records city-wide.
Thanks reaching the crews is a cheap, real way to work alongside them.

**Size.** After: IRIS has no write API (civic-routes.md §6), so the app would prefill the city's form.
⚠️ Whether the thanks are passed to the crew was not found.

### 11. Typical time to fix, before a repair is filed

**What the resident sees.** When filing a repair: "In the Eixample, the city closes street-maintenance
requests in a median of 3 days; this goes to the city's IRIS service, not to a petition."

**Why.** It sets honest expectations, routes repairs to the city's own channel instead of duplicating
it, and shows that the city usually responds quickly.

**Size.** The numbers are ready (idea 3); showing them needs Alexis's capture screen, so after. Medians by
area for the Eixample, incidents closed in 2025:

| Area | Requests | Median days | Mean days |
|---|---|---|---|
| Recollida i neteja de l'espai urbà | 17,577 | 3 | 4.2 |
| Manteniment de l'espai urbà | 7,776 | 3 | 6.9 |
| Mobilitat | 1,566 | 5.5 | 10.5 |
| Sanitat i salut pública | 627 | 8 | 9.7 |
| Medi ambient | 258 | 3 | 7.9 |
| Transports públics | 118 | 14.5 | 27.0 |
| Urbanisme | 19 | 14 | 27.5 |

Every Eixample barri with more than one record, la Dreta de l'Eixample included (7,041 requests), has a median of 3 days. The 2025 file mixes Catalan
and English type names (`INCIDENCIA` and `ISSUE`), so both must be filtered.

### 12. Your district's budget, in one line

**What the resident sees.** On the district page: "The Eixample district spent €48.1 million in 2024:
€46.7 million running costs and €1.4 million investment. Larger works here are paid through the city's
public works company, BIMSA."

**Why.** "Knowing where the funds of your city are going", at the scale a resident can picture.

**Data.** Dataset **Evolució de les despeses per classificació orgànica del pressupost**
(`evolucio-despeses-per-unitats-organiques`), resource `e5b68206-8b65-4049-b51a-c308da116b72`, fields
`Any`, `Tipus_Despesa`, `Codi_Organic`, `Descripcio_Organic`, `Imports_Milions€`. **Covers the Eixample**
(`Codi_Organic` 602), 2010 to 2024, executed spending, updated 9 June 2026. *Inferred:* the district's own
small investment figure and BIMSA's role as promoter of most priced works (idea 2) mean the district line
understates what is spent in the district. ⚠️ No dataset of the city's investment plan by district or by
project was found (searches for "inversions" and "pressupost districte" returned nothing).

**Size.** After (screen), though the query is ready.

### 13. Turn up together

**What the resident sees.** "The Consell de Barri de la Dreta de l'Eixample meets 14 December at 18:00.
6 neighbours from this spot are going." A one-tap "I'll go" and a reminder.

**Why.** Landscape.md's main finding: people who show up move decisions more than counts do. This turns
backing into civic presence.

**Size.** After. ⚠️ Reading meetings from decidim.barcelona's GraphQL API was not tested.

### 14. Bring a neighbour from your building

**What the resident sees.** After backing a spot, a share card with the spot's photo and a QR code to
print for the building's lobby or the shop window on the corner.

**Why.** The incentive is the change itself and the people around you, not points. A printed notice also
reaches neighbours without the app.

**Size.** After: a share screen and a public spot link.

### 15. Your civic record, without a leaderboard

**What the resident sees.** A private page: "You backed 4 spots; 2 were answered, 1 was fixed", with the
city's answers and the before-and-after photos.

**Why.** It rewards coming back with evidence that participation works ("enacting their civic duty"),
while avoiding points, badges and rankings that would turn reports into noise.

**Size.** After: a query over `reports` by `author_id` plus a screen.

### 16. Who did the work

**What the resident sees.** On a fixed spot or a nearby work: who built it and who ordered it.

**Data.** `promotor` and `constructor` in `obres` (idea 2). The dataset **Relació de contractistes**
(`relacio-contractistes`, latest resource `2f9b8c35-dcde-436a-8cd6-3eeaccd38701`, 2024 awards, updated
17 November 2026) has `Organ_Contractant`, `Nom_Proveidor`, `NIF`, `Nombre_de_Contractes`,
`Import_Total_Adjudicat` per supplier; districts are grouped as "Ajuntament de Barcelona
(Gerències+Districtes)", so it does not split out the Eixample.

**Size.** After. Low priority: it informs more than it brings people together.

### 17. Minor contracts by district

**Not usable now.** The dataset **Contractes menors** (`contractes-menors`) stops at its 2018 file
(resource `69ae574f-adfc-4660-8f81-73103de169ff`, last modified 9 January 2020), and the quarterly
contracting summaries (`resums-trimestrals-contractacio`) were not opened. ⚠️ No current open dataset of
minor contracts by district was found.

## Found in passing

The `draft-proposal` Edge Function leaves out questions and thanks by matching `TIPUS` against
`CONSULTA`, `QUERY`, `AGRAIMENT` and `THANKS`, but the 2025 IRIS file uses `GRATITUDE`, not `THANKS`, so
English-language thanks near a spot are counted as problems. *Inferred* to be rare near any one spot (139
city-wide). Not changed here.
