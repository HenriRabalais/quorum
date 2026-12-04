// Owner: Henri, from Nick's core flow in prototype/ (FixChoose, FixCamera, FixNote): report something new from
// the map. Fixes go to the city's repair service; changes gather neighbours first.
import { useState } from 'react'
import { addReport, uploadMedia } from '../../lib/api'
import { CATEGORY_LABELS, type Category } from '../../lib/types'
import { CATEGORY_EMOJI, FIX_CATEGORIES } from '../../lib/steps'

const CHANGE_CATEGORIES: Category[] = ['crossing', 'bike_lane', 'other']
const DEMO_CORNER = { lat: 41.39841, lng: 2.16654 } // Provença × Girona, when the phone won't share its location

function here(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(DEMO_CORNER)
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve(DEMO_CORNER),
      { timeout: 5000 },
    )
  })
}

export function NewReport({ authorId, onBack, onDone }: { authorId?: string; onBack: () => void; onDone: (spotId: string) => void }) {
  const [track, setTrack] = useState<'fix' | 'change' | null>(null)
  const [category, setCategory] = useState<Category | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function send() {
    if (!category) return
    setBusy(true)
    setError('')
    try {
      const where = await here()
      const mediaUrl = file ? await uploadMedia(file, file.name.split('.').pop() ?? 'jpg') : undefined
      const report = await addReport({
        kind: file ? 'photo' : 'text', ...where, category, text: note || undefined, mediaUrl, authorId,
        title: note ? note.slice(0, 60) : `${CATEGORY_LABELS[category]} here`,
      })
      onDone(report.spot_id)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="stack">
      <button className="link" onClick={onBack}>← Back to the map</button>
      <h2 className="issue-title">What did you notice?</h2>

      <button className={`choice ${track === 'fix' ? 'on' : ''}`} onClick={() => { setTrack('fix'); setCategory(null) }}>
        <strong>🔧 Something is broken or dirty</strong>
        <span className="muted small">It goes to the city's repair service. One report is enough.</span>
      </button>
      <button className={`choice ${track === 'change' ? 'on' : ''}`} onClick={() => { setTrack('change'); setCategory(null) }}>
        <strong>🌱 Something could be better</strong>
        <span className="muted small">Neighbours back it first. At 25 it becomes a petition to the district.</span>
      </button>

      {track && (
        <div className="row chips wrap">
          {(track === 'fix' ? FIX_CATEGORIES : CHANGE_CATEGORIES).map((c) => (
            <button key={c} className={`chip ${category === c ? 'on' : ''}`} onClick={() => setCategory(c)}>
              {CATEGORY_EMOJI[c]} {CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
      )}

      {category && (
        <div className="panel route">
          <label className="stack-tight">
            <strong>Add a photo</strong>
            <input type="file" accept="image/*" capture="environment" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
          <textarea placeholder="What did you see? (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="back-btn" disabled={busy} onClick={send}>
            {busy ? 'Sending…' : track === 'fix' ? 'Put it on the map' : 'Ask neighbours to back it'}
          </button>
          {error && <span className="error small">{error}</span>}
        </div>
      )}
    </div>
  )
}
