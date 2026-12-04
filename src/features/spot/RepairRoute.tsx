// A repair's route: the city's own incident service (IRIS), where one report is enough. IRIS has no API, so
// Quorum sends the neighbour to the city's form and keeps the tracking number the city gives back, so every
// neighbour can follow the same ticket instead of filing duplicates.
import { useEffect, useState } from 'react'
import { getTicket, onChanges, saveTicket } from '../../lib/api'
import type { CityTicket, Spot } from '../../lib/types'

const CITY_FORM = 'https://atencioenlinia.ajuntament.barcelona.cat/'

export function RepairRoute({ spot }: { spot: Spot }) {
  const [ticket, setTicket] = useState<CityTicket | null>(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const load = () => getTicket(spot.id).then(setTicket)
    load()
    return onChanges(load)
  }, [spot.id])

  const n = spot.report_count
  const confirmed = `${n} neighbour${n === 1 ? ' has' : 's have'} confirmed it here.`

  if (ticket) {
    return (
      <section className="panel route" aria-label="With the city">
        <strong>With the city's repair service</strong>
        <span className="small">
          Tracking number (codi IRIS) <strong>{ticket.code}</strong>, filed{' '}
          {new Date(ticket.filed_at).toLocaleDateString('en', { day: 'numeric', month: 'short' })}. The city aims to answer
          within 30 days. {confirmed}
        </span>
      </section>
    )
  }

  return (
    <section className="panel route" aria-label="Report it to the city">
      <strong>One report is enough</strong>
      <span className="small">
        Repairs go straight to the city's own incident service (IRIS), and one report gets it routed to the crew
        responsible. {confirmed}
      </span>
      {spot.category === 'fallen_tree' && <span className="small"><strong>If it's a danger right now, call 112.</strong></span>}
      <a className="route-btn" href={CITY_FORM} target="_blank" rel="noreferrer">
        Report it to the city
      </a>
      <span className="muted small">Or call 010, or use the Barcelona a la Butxaca app.</span>
      <form
        className="row route-code"
        onSubmit={(e) => {
          e.preventDefault()
          if (!code.trim()) return
          saveTicket(spot.id, code).catch((err) => setError(err.message))
        }}
      >
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Tracking number (codi IRIS)" aria-label="Tracking number from the city (codi IRIS)" />
        <button type="submit">Add</button>
      </form>
      <span className="muted small">Add the number the city gives you, so neighbours follow one ticket instead of filing again.</span>
      {error && <span className="error small">{error}</span>}
    </section>
  )
}
