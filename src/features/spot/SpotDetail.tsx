// Owner: Alexis. A spot's voices and the button to add yours, in the design from prototype/App.dc.html.
import { useEffect, useState } from 'react'
import { getSpot, listReports, onChanges } from '../../lib/api'
import type { Report, Spot } from '../../lib/types'
import { CATEGORY_LABELS } from '../../lib/types'
import { CATEGORY_EMOJI, CATEGORY_PHOTO, isFix, progress } from '../../lib/steps'
import { Capture } from './Capture'
import { ProposalView } from '../proposal/ProposalView'

const KIND_LABEL = { photo: '📷 Photo', voice: '🎙️ Voice note', text: '✍️ Note' }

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

  const p = progress(spot)
  const latestPhoto = reports.find((r) => r.kind === 'photo' && r.media_url)?.media_url
  const left = Math.max(spot.threshold - spot.report_count, 0)

  return (
    <div className="stack">
      <div className="hero">
        <img src={latestPhoto ?? CATEGORY_PHOTO[spot.category]} alt="" />
        <button className="hero-back" onClick={onBack} aria-label="Back to the map">‹</button>
        <div className="row hero-chips">
          <span className="tag">
            {CATEGORY_EMOJI[spot.category]} {CATEGORY_LABELS[spot.category]}
          </span>
          <span className={`tag ${isFix(spot.category) ? 'tag-fix' : 'tag-change'}`}>{isFix(spot.category) ? 'Fix' : 'Change'}</span>
        </div>
      </div>

      <div>
        <h2 className="spot-title">{spot.title}</h2>
        <span className="muted">Dreta de l'Eixample</span>
      </div>

      <div className="row">
        <span className="faces" aria-hidden="true">
          <i /><i /><i />
        </span>
        <strong>
          {spot.report_count} neighbour{spot.report_count === 1 ? '' : 's'} added their voice
        </strong>
      </div>

      <div className="stack-tight">
        <span className="bar big">
          <span style={{ width: `${p.pct}%`, background: p.color }} />
        </span>
        <span className="muted small">
          {p.label}
          {spot.status === 'open' && left > 0 ? ` · ${left} more sends it to the city` : ''}
        </span>
      </div>

      {adding ? (
        <Capture spot={spot} authorId={authorId} onDone={() => setAdding(false)} />
      ) : (
        <button className="primary big" onClick={() => setAdding(true)}>+ Me too</button>
      )}

      <ProposalView spot={spot} />

      <h3 className="section-label">What neighbours said</h3>
      {reports.map((r) => (
        <div key={r.id} className="card stack-tight">
          <span className="muted small">{KIND_LABEL[r.kind]}</span>
          {(r.transcript ?? r.text) && <p>{r.transcript ?? r.text}</p>}
          {r.kind === 'photo' && r.media_url && <img src={r.media_url} alt={r.text ?? ''} />}
          {r.kind === 'voice' && r.media_url && <audio controls src={r.media_url} />}
        </div>
      ))}
    </div>
  )
}
