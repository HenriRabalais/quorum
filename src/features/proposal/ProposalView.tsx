// Owner: Henri. The AI-drafted proposal for a spot that reached its threshold, and the simulated send.
import { useEffect, useState } from 'react'
import { draftProposal, getProposal, onChanges, sendProposal } from '../../lib/api'
import type { Proposal, Spot } from '../../lib/types'
import { isFix } from '../../lib/steps'

const SPARK = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10 3l1.6 4.4L16 9l-4.4 1.6L10 15l-1.6-4.4L4 9l4.4-1.6z" /><path d="M18 13l.9 2.1L21 16l-2.1.9L18 19l-.9-2.1L15 16l2.1-.9z" /></svg>
)

export function ProposalView({ spot }: { spot: Spot }) {
  const [proposal, setProposal] = useState<Proposal | null>(null)
  const [drafting, setDrafting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showLetter, setShowLetter] = useState(false)

  // Keep the proposal current on every screen.
  useEffect(() => {
    const load = () => getProposal(spot.id).then(setProposal)
    load()
    return onChanges(load)
  }, [spot.id])

  // The database asks Claude for the proposal as soon as the spot reaches its threshold, and it
  // arrives here live. If nothing has arrived after 75 seconds, ask again from the app.
  useEffect(() => {
    if (spot.status !== 'drafting' || proposal || drafting) return
    const timer = setTimeout(() => {
      setDrafting(true)
      setError(null)
      draftProposal(spot.id)
        .then(setProposal)
        .catch((e) => setError(e.message ?? String(e)))
        .finally(() => setDrafting(false))
    }, 75_000)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spot.id, spot.status, proposal])

  if (isFix(spot.category) || spot.status === 'fixed') return null

  // Below 25 there is no petition to show. At 25 the petition appears; for the demo spot it is written ahead of time,
  // so it shows the moment the 25th neighbour adds their voice.
  if (spot.status === 'open') return null

  if (!proposal) {
    return (
      <section className="panel claude-wait" aria-live="polite">
        <span className="claude-spark" aria-hidden="true">{SPARK}</span>
        <strong>Claude is writing the petition…</strong>
        <span className="muted-13">
          {error ? `Couldn't draft it: ${error}` : `Reading ${spot.report_count} neighbours' reports and the city's own records for this corner.`}
        </span>
      </section>
    )
  }

  const ready = true // only shown once the spot reached 25, so the petition can be filed
  const sent = proposal.status === 'sent'
  const ev = proposal.evidence
  return (
    <section className="panel proposal stack">
      <span className="row muted-13" style={{ gap: 8 }}>
        {SPARK}
        {sent ? 'Sent' : ready ? 'Drafted by Claude' : 'Preview, drafted by Claude'} · to {proposal.department ?? 'the city'}
      </span>
      <h3>{proposal.title}</h3>
      <p>{proposal.summary}</p>
      <ol>
        {proposal.asks.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ol>
      <span className="muted">
        Evidence: {ev.voice ?? 0} voice notes · {ev.photo ?? 0} photos · {ev.text ?? 0} text notes
      </span>
      {ev.city && (
        <span className="muted">
          City records: {ev.city.total} requests to the council within {ev.city.radius_m} m, {ev.city.period}
        </span>
      )}
      {proposal.letter && (
        <>
          <button className="link" onClick={() => setShowLetter(!showLetter)}>
            {showLetter ? 'Hide the letter' : 'Read the petition (Catalan)'}
          </button>
          {showLetter && <p style={{ whiteSpace: 'pre-wrap' }}>{proposal.letter}</p>}
        </>
      )}
      {sent ? (
        <span>
          Filed {new Date(proposal.sent_at!).toLocaleString()}. The district must acknowledge it within 10 days and
          answer within 3 months.
        </span>
      ) : ready ? (
        <button className="black-btn press" onClick={() => sendProposal(proposal).catch((e) => setError(e.message))}>
          Send to the city
        </button>
      ) : (
        <span className="muted-13">It goes to the district once 25 neighbours back it. {Math.max(0, 25 - spot.report_count)} to go.</span>
      )}
      {error && <span className="muted">{error}</span>}
    </section>
  )
}
