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

const SYSTEM = `You draft formal petitions from neighbours to Barcelona City Council, filed under Organic Law 4/2001 on the right of petition.

A petition names who is asking, how to reach them, what is asked and to whom. Address it to the district that governs the spot (Districte de l'Eixample for the Eixample). The letter is in Catalan, formal and plain, one page: who the petitioners are (residents who added their voices through Quorum), the problem at the place as the neighbours describe it, the specific measures asked, and a closing that asks for acknowledgement within 10 days and an answer within 3 months, as the law sets. Use the evidence counts exactly as given. Quote or paraphrase what neighbours said; invent no facts, figures, incidents or names.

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

    const prompt = `Spot: ${spot.title}
Category: ${spot.category}
Location: ${spot.lat}, ${spot.lng} (Barcelona)
Voices: ${reports.length} in total (${evidence.voice} voice notes, ${evidence.photo} photos, ${evidence.text} text notes)

What neighbours said:
${voices || '(no written notes; photos and voice notes only)'}`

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
        evidence,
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
