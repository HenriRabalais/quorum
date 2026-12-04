// Owner: Alexis. A spot's voices and the button to add yours.
import { useEffect, useState } from 'react'
import { getSpot, listReports, onChanges } from '../../lib/api'
import type { Report, Spot } from '../../lib/types'
import { Capture } from './Capture'
import { ProposalView } from '../proposal/ProposalView'

export function SpotDetail({ id, authorId, onBack }: { id: string; authorId?: string; onBack: () => void }) {
  const [spot, setSpot] = useState<Spot | null>(null)
  const [reports, setReports] = useState<Report[]>([])
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    const load = () => {
      getSpot(id).then(setSpot)
      listReports(id).then(setReports)
    }
    load()
    return onChanges(load)
  }, [id])

  if (!spot) return <p className="muted">Loading…</p>

  const left = Math.max(spot.threshold - spot.report_count, 0)
  return (
    <div className="stack">
      <button className="link" onClick={onBack}>← Map</button>
      <h2>{spot.title}</h2>
      <div className="card row">
        <span className="ring">{spot.report_count}</span>
        <span>{left > 0 ? `${left} more voice${left === 1 ? '' : 's'} sends this to the city.` : `Threshold reached: ${spot.status}.`}</span>
      </div>
      <ProposalView spot={spot} />
      {adding ? (
        <Capture spot={spot} authorId={authorId} onDone={() => setAdding(false)} />
      ) : (
        <button className="primary" onClick={() => setAdding(true)}>+ Add your voice</button>
      )}
      <h3>What neighbours said</h3>
      {reports.map((r) => (
        <div key={r.id} className="card">
          <span className="muted">{r.kind}</span>
          <p>{r.transcript ?? r.text}</p>
          {r.kind === 'photo' && r.media_url && <img src={r.media_url} alt={r.text ?? ''} />}
          {r.kind === 'voice' && r.media_url && <audio controls src={r.media_url} />}
        </div>
      ))}
    </div>
  )
}
