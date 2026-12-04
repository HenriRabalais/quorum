// Owner: Alexis. A spot's page, in Valky's issue design (prototype/App.dc.html): photo, the steps towards a
// hearing, what neighbours said, and the back-this button pinned at the bottom.
import { useEffect, useState } from 'react'
import { addReport, getSpot, listReports, onChanges } from '../../lib/api'
import type { Report, Spot } from '../../lib/types'
import { CATEGORY_PHOTO, CITY_DAYS, STEPS, isFix } from '../../lib/steps'
import { Capture } from './Capture'
import { ProposalView } from '../proposal/ProposalView'
import { CityWorksView } from '../city/CityWorksView'
import { RepairRoute } from './RepairRoute'

const KIND_LABEL = { photo: 'Photo', voice: 'Voice', text: 'Note' }

export function SpotDetail({ id, authorId, onBack }: { id: string; authorId?: string; onBack: () => void }) {
  const [spot, setSpot] = useState<Spot | null>(null)
  const [reports, setReports] = useState<Report[]>([])
  const [adding, setAdding] = useState(false)
  const [joined, setJoined] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const load = () => {
      getSpot(id).then(setSpot)
      listReports(id).then(setReports)
    }
    load()
    return onChanges(load)
  }, [id])

  if (!spot) return <p className="muted">Loading…</p>

  const n = spot.report_count
  const photos = reports.filter((r) => r.kind === 'photo' && r.media_url)
  const next = STEPS.find((s) => n < s.at) ?? STEPS[STEPS.length - 1]
  const toGo = next.at - n
  const city = isFix(spot.category) ? CITY_DAYS[spot.category] : undefined
  const said = reports.map((r) => r.transcript ?? r.text).filter(Boolean) as string[]
  const headline = said[0]

  return (
    <div className="issue">
      <div className="issue-hero" style={{ backgroundImage: `url(${photos[0]?.media_url ?? CATEGORY_PHOTO[spot.category]})` }}>
        <button className="round-btn" onClick={onBack} aria-label="Back to the map">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0F1114" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>
        </button>
        {photos.length > 0 && <span className="photo-count">{photos.length} photo{photos.length === 1 ? '' : 's'}</span>}
      </div>

      <div className="issue-body">
        <div className="stack-tight">
          <h1 className="issue-title">{spot.title}</h1>
          <div className="row between" style={{ gap: 12 }}>
            <p className="muted-15" style={{ minWidth: 0 }}>Dreta de l'Eixample</p>
            <a
              className="nav-chip press"
              aria-label={`Walking directions to ${spot.title}`}
              href={`https://www.google.com/maps/dir/?api=1&destination=${spot.lat},${spot.lng}&travelmode=walking`}
              target="_blank"
              rel="noreferrer"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="#4C8DFF" aria-hidden="true"><path d="M21 3 3 10.5l7.5 3 3 7.5z" /></svg>
              Navigate
            </a>
          </div>
          {city && (
            <p className="city-time">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5F6673" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M9 2h6" /></svg>
              <span>
                The city typically closes {city.what} in the Eixample within <strong>{city.days} days</strong>. Source: IRIS open
                data, 2025.
              </span>
            </p>
          )}
        </div>

        {spot.status === 'fixed' ? (
          <section className="panel fixed-panel" aria-label="Fixed">
            <strong>Fixed by the city</strong>
            <span className="small">
              {n} neighbour{n === 1 ? '' : 's'} backed this, and the city fixed it.
            </span>
          </section>
        ) : isFix(spot.category) ? (
          <RepairRoute spot={spot} />
        ) : (
          <section className="panel steps" aria-label="Progress">
            <div className="row between steps-head">
              <span>
                <span className="steps-n">{n}</span>
                <span className="muted">/{next.at.toLocaleString('en')}</span>
              </span>
              <span className="steps-togo">{toGo > 0 ? `${toGo.toLocaleString('en')} more for ${next.name}` : `Ready for ${next.name}`}</span>
            </div>
            <div className="steps-grid">
              {STEPS.map((s, i) => {
                const prev = i === 0 ? 0 : STEPS[i - 1].at
                const pct = Math.max(0, Math.min(100, Math.round(((n - prev) / (s.at - prev)) * 100)))
                return (
                  <div key={s.at} className="step">
                    <span className="bar big"><span style={{ width: `${pct}%`, background: s.color }} /></span>
                    <span className={`step-at ${pct >= 100 || s === next ? 'on' : ''}`}>{s.at.toLocaleString('en')}</span>
                    <span className="step-name">{s.label}</span>
                  </div>
                )
              })}
            </div>
            <p className="muted small">{next.note}</p>
          </section>
        )}

        <ProposalView spot={spot} />

        {headline && (
          <section className="panel said" aria-label="What neighbours said">
            <button className="said-head" aria-expanded={open} onClick={() => setOpen(!open)}>
              <span className="row said-label">
                <strong>What neighbours said</strong>
                <span className="muted small grow">{reports.length} report{reports.length === 1 ? '' : 's'}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#5F6673" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ transform: `rotate(${open ? 180 : 0}deg)`, transition: 'transform .2s' }} aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
              </span>
              <span className={open ? 'said-text' : 'said-text clamp'}>{headline}</span>
            </button>
            {open && (
              <div className="said-list">
                <span className="muted small">From the original reports</span>
                {reports.map((r) => (
                  <div key={r.id} className="said-item">
                    <span className="said-kind">{KIND_LABEL[r.kind]}</span>
                    <span className="stack-tight grow">
                      {(r.transcript ?? r.text) && <span>{r.transcript ?? r.text}</span>}
                      {r.kind === 'photo' && r.media_url && <img src={r.media_url} alt={r.text ?? ''} />}
                      {r.kind === 'voice' && r.media_url && <audio controls src={r.media_url} />}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <CityWorksView lat={spot.lat} lng={spot.lng} />

        {adding && (
          <Capture
            spot={spot}
            authorId={authorId}
            onDone={() => {
              setAdding(false)
              setJoined(true)
            }}
          />
        )}
      </div>

      {!adding && spot.status !== 'fixed' && (
        <div className="back-it">
          {joined ? (
            <div className="back-btn joined" role="status">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0B7A53" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg>
              Your voice is in. We'll keep you posted.
            </div>
          ) : null}
          {joined ? (
            <button className="link accent add-more" onClick={() => setAdding(true)}>Add a photo or note</button>
          ) : (
            <button
              className="back-btn"
              onClick={() => {
                setJoined(true)
                addReport({ kind: 'text', lat: spot.lat, lng: spot.lng, category: spot.category, authorId, spotId: spot.id }).catch(() => setJoined(false))
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
              {isFix(spot.category) ? "Me too, I've seen it" : 'Add your voice'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
