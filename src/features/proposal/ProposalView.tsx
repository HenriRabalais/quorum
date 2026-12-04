// Owner: Henri. The AI-drafted proposal for a spot that reached its threshold, and the simulated send.
import { useEffect, useState } from 'react'
import { draftProposal, getProposal, onChanges, sendProposal } from '../../lib/api'
import type { Proposal, Spot } from '../../lib/types'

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

  if (spot.status === 'open') return null
  if (!proposal && spot.status !== 'drafting') return null

  if (!proposal) {
    return (
      <div className="card stack-tight">
        <strong>Drafting the proposal to the city…</strong>
        <span className="muted">
          {error ? `Couldn't draft it: ${error}` : `Claude is turning ${spot.report_count} voices into a formal petition.`}
        </span>
      </div>
    )
  }

  const sent = proposal.status === 'sent'
  const ev = proposal.evidence
  return (
    <div className="card stack">
      <span className="muted">
        {sent ? 'Sent' : 'Draft'} · to {proposal.department ?? 'the city'}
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
      ) : (
        <button className="primary" onClick={() => sendProposal(proposal).catch((e) => setError(e.message))}>
          Send to the city
        </button>
      )}
      {error && <span className="muted">{error}</span>}
    </div>
  )
}
