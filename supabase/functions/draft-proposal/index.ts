// Drafts the formal proposal for a spot that reached its threshold, and saves it to `proposals`.
// The app calls it when a spot turns `drafting`. Safe to call twice: an existing proposal is returned as is.
// Secrets: ANTHROPIC_API_KEY (set in Supabase → Edge Functions → Secrets). SUPABASE_URL and
// SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
import Anthropic from 'npm:@anthropic-ai/sdk@1.17.0'
import { betaZodOutputFormat } from 'npm:@anthropic-ai/sdk@1.17.0/helpers/beta/zod'
import { z } from 'npm:zod@4'
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const Draft = z.object({
  department: z.string().describe('The municipal body the petition is addressed to'),
  title: z.string().describe('Short title of the proposal, in English'),
  summary: z.string().describe('Two or three sentences in English: the problem and what is asked'),
  asks: z.array(z.string()).describe('Two to four concrete measures the city is asked to take, in English'),
  letter: z.string().describe('The full formal petition letter in Catalan, ready to file'),
})

// Barcelona's IRIS open data: past incident reports, complaints and suggestions, one file per closing year.
// Read-only history; it can't be filed to. https://opendata-ajuntament.barcelona.cat/data/en/dataset/iris
const IRIS_SQL = 'https://opendata-ajuntament.barcelona.cat/data/api/3/action/datastore_search_sql'
const IRIS_FILES = ['efc9fd4d-a812-427c-846d-a086d22012a4', 'eae9a19a-4543-45db-bc13-3e3073b58324'] // closed in 2025, closed Jan–Mar 2026
const IRIS_PERIOD = 'January 2025 to March 2026'
const NOT_A_PROBLEM = ['CONSULTA', 'QUERY', 'AGRAIMENT', 'THANKS'] // questions and thanks

// Counts the city's own records within about 100 m of a point, by area. Null if the city's server fails.
async function cityRecords(lat: number, lng: number) {
  const box = `"LATITUD" BETWEEN ${lat - 0.0009} AND ${lat + 0.0009} AND "LONGITUD" BETWEEN ${lng - 0.0012} AND ${lng + 0.0012}`
  const skip = NOT_A_PROBLEM.map((t) => `'${t}'`).join(',')
  try {
    const results = await Promise.all(
      IRIS_FILES.map(async (file) => {
        const sql = `SELECT "AREA", count(*) n FROM "${file}" WHERE ${box} AND "TIPUS" NOT IN (${skip}) GROUP BY 1`
        const res = await fetch(`${IRIS_SQL}?sql=${encodeURIComponent(sql)}`, { signal: AbortSignal.timeout(10_000) })
        const body = await res.json()
        return body.result.records as { AREA: string; n: string }[]
      }),
    )
    const by_area: Record<string, number> = {}
    for (const r of results.flat()) by_area[r.AREA] = (by_area[r.AREA] ?? 0) + Number(r.n)
    const total = Object.values(by_area).reduce((a, b) => a + b, 0)
    return { total, by_area, period: IRIS_PERIOD, radius_m: 100 }
  } catch (err) {
    console.error('IRIS open data failed', err)
    return null
  }
}


// Barcelona's public works ("Obres a l'espai públic") whose outline passes within 150 m of a point, with
// their awarded cost when published. Null if the city's server fails. Same logic as src/lib/cityWorks.ts.
const WORKS_FILE = '4e6b3bfe-2f47-4d35-aa7d-3e4bcc930cea'
async function cityWorks(lat: number, lng: number, withinM = 150) {
  try {
    const sql = `SELECT "titol","estat","pressupost_adjudicacio","data_fi","promotor","geometria_wgs84" FROM "${WORKS_FILE}" WHERE "nom_districte"='Eixample'`
    const res = await fetch(`${IRIS_SQL}?sql=${encodeURIComponent(sql)}`, { signal: AbortSignal.timeout(10_000) })
    const rows = (await res.json()).result.records as Record<string, string | null>[]
    const kx = 111320 * Math.cos((lat * Math.PI) / 180), ky = 111320
    const near = (wkt: string) => {
      const p = [...wkt.matchAll(/(-?\d+\.\d+) (-?\d+\.\d+)/g)].map((m) => [(+m[1] - lng) * kx, (+m[2] - lat) * ky])
      for (let i = 1; i < p.length; i++) {
        const [ax, ay] = p[i - 1], [dx, dy] = [p[i][0] - ax, p[i][1] - ay]
        const len = dx * dx + dy * dy
        const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0
        if (Math.hypot(ax + t * dx, ay + t * dy) <= withinM) return true
      }
      return false
    }
    const seen = new Set<string>()
    return rows
      .filter((r) => r.geometria_wgs84 && near(r.geometria_wgs84))
      .filter((r) => { const t = (r.titol ?? '').trim(); if (!t || seen.has(t)) return false; seen.add(t); return true })
      .map((r) => ({
        title: (r.titol ?? '').trim(),
        status: r.estat === 'En execució' ? 'under way' : 'finished',
        cost: Number(r.pressupost_adjudicacio) > 0 ? Number(r.pressupost_adjudicacio) : null,
        end: (r.data_fi ?? '').slice(0, 7),
        promoter: r.promotor ?? '',
      }))
  } catch (err) {
    console.error('Public works open data failed', err)
    return null
  }
}

const SYSTEM = `You draft formal petitions from neighbours to Barcelona City Council, filed under Organic Law 4/2001 on the right of petition.

A petition names who is asking, how to reach them, what is asked and to whom. Address it to the district that governs the spot (Districte de l'Eixample for the Eixample). The letter is in Catalan, formal and plain, one page: who the petitioners are (residents who added their voices through Quorum), the problem at the place as the neighbours describe it, the specific measures asked, and a closing that asks for acknowledgement within 10 days and an answer within 3 months, as the law sets. Use the evidence counts exactly as given. Quote or paraphrase what neighbours said; invent no facts, figures, incidents or names.

When city records are given, cite them in the letter as the City Council's own IRIS records for the period stated, within about 100 m, naming the areas that bear on the request. They show the place has a history with the city; they are past requests of many kinds, so never present them as reports about this exact problem.

The letter offers to work with the district, not only asks. Open by acknowledging, in a sentence or two, what the city has already done near the spot when public works are given, framed as something this request builds on; name one or two of the most relevant works and their cost when published, and invent none. Lead the asks with one concrete, specific measure for this exact place (for a crossing, for example: a raised crossing, a 30 km/h or 20 km/h limit, repainted lines, a kerb extension), never a vague "fix the area"; at most three asks. Close with what the neighbours offer in return: to present the petition at the next Consell de Barri of the neighbourhood, and an invitation to the neighbourhood association (for the Dreta de l'Eixample, the AVV Dreta de l'Eixample) to co-sign. Never name a private person or business.

The title, summary and asks are in English for the app.`

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

  try {
    const { spot_id } = await req.json()
    if (!spot_id) return json({ error: 'spot_id is required' }, 400)

    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

    const existing = await db.from('proposals').select('*').eq('spot_id', spot_id).maybeSingle()
    if (existing.data) return json(existing.data)

    const { data: spot, error: spotError } = await db.from('spots').select('*').eq('id', spot_id).single()
    if (spotError) throw spotError
    const { data: reports, error: reportsError } = await db
      .from('reports').select('kind, text, transcript, created_at').eq('spot_id', spot_id).order('created_at')
    if (reportsError) throw reportsError

    // Counts come from the database, never from the model.
    const evidence = { voice: 0, photo: 0, text: 0 } as Record<string, number>
    for (const r of reports) evidence[r.kind] = (evidence[r.kind] ?? 0) + 1

    const voices = reports
      .map((r) => r.transcript ?? r.text)
      .filter(Boolean)
      .map((t) => `- ${t}`)
      .join('\n')

    const city = await cityRecords(spot.lat, spot.lng)
    const cityText = city
      ? `City records (IRIS open data, requests closed ${city.period}, within about ${city.radius_m} m): ${city.total} in total. By area: ${Object.entries(city.by_area).sort((a, b) => b[1] - a[1]).map(([a, n]) => `${a} ${n}`).join('; ')}.`
      : 'City records: unavailable.'

    const works = await cityWorks(spot.lat, spot.lng)
    const euros = (n: number) => `${Math.round(n).toLocaleString('ca-ES')} €`
    const worksText = works?.length
      ? `Public works within about 150 m (Open Data BCN, since 2021):\n${works.map((w) => `- ${w.title}: ${w.status}${w.end ? ` (end ${w.end})` : ''}, ${w.cost ? `awarded ${euros(w.cost)}` : 'cost not published'}, by ${w.promoter}`).join('\n')}`
      : 'Public works nearby: none found or unavailable.'

    const prompt = `Spot: ${spot.title}
Category: ${spot.category}
Location: ${spot.lat}, ${spot.lng} (Barcelona)
Voices: ${reports.length} in total (${evidence.voice} voice notes, ${evidence.photo} photos, ${evidence.text} text notes)

What neighbours said:
${voices || '(no written notes; photos and voice notes only)'}

${cityText}

${worksText}`

    const client = new Anthropic() // reads ANTHROPIC_API_KEY
    const response = await client.beta.messages.parse({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: betaZodOutputFormat(Draft) },
      system: SYSTEM,
      messages: [{ role: 'user', content: prompt }],
    })

    if (response.stop_reason === 'refusal' || !response.parsed_output) {
      return json({ error: `No draft (stop reason: ${response.stop_reason})` }, 502)
    }
    const draft = response.parsed_output

    const { data: proposal, error: insertError } = await db
      .from('proposals')
      .insert({
        spot_id,
        department: draft.department,
        title: draft.title,
        summary: draft.summary,
        asks: draft.asks,
        letter: draft.letter,
        evidence: city ? { ...evidence, city } : evidence,
      })
      .select()
      .single()
    if (insertError) {
      // Two calls raced: the other one saved first, so return its proposal.
      const again = await db.from('proposals').select('*').eq('spot_id', spot_id).maybeSingle()
      if (again.data) return json(again.data)
      throw insertError
    }
    return json(proposal)
  } catch (err) {
    console.error(err)
    if (err instanceof Anthropic.AuthenticationError) return json({ error: 'ANTHROPIC_API_KEY is missing or wrong' }, 500)
    if (err instanceof Anthropic.RateLimitError) return json({ error: 'Rate limited, try again' }, 429)
    if (err instanceof Anthropic.APIError) return json({ error: `Claude API error ${err.status}: ${err.message}` }, 502)
    return json({ error: err instanceof Error ? err.message : String(err) }, 500)
  }
})
