// Owner: Henri, from Nick's core flow in prototype/App.dc.html (screens 4–6): after choosing Fix or Change on the
// map, the neighbour takes a photo, adds a note and sends it; then a confirmation. Fixes go on to the city's
// repair service from the spot's page; changes gather neighbours first.
import { useMemo, useState } from 'react'
import { addReport, uploadMedia } from '../../lib/api'
import { CATEGORY_LABELS, type Category } from '../../lib/types'
import { CATEGORY_EMOJI, CATEGORY_PHOTO, CITY_DAYS, FIX_CATEGORIES } from '../../lib/steps'
import { DEMO, stillAsFile, storyFor } from './demo'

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

export function NewReport({ track, authorId, onBack, onOpen }: { track: 'fix' | 'change'; authorId?: string; onBack: () => void; onOpen: (spotId: string) => void }) {
  const [category, setCategory] = useState<Category | null>(track === 'fix' ? 'litter' : 'other') // the demo's bins, or its bench
  const [file, setFile] = useState<File | null>(null)
  const [note, setNote] = useState(track === 'fix' ? 'The bins on this corner are full again. Bags end up on the pavement every evening.' : 'Older neighbours walk here every day and there is nowhere to sit.')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sentId, setSentId] = useState<string | null>(null)
  const [pending, setPending] = useState<File | null>(null) // a photo just taken, waiting for Retake or Use photo
  // The demo camera: Nick's recording of the phone taking the photo plays, then his still is the photo.
  const story = storyFor(track)
  const [shooting, setShooting] = useState(true)
  const shot = () => { setShooting(false); stillAsFile(story).then(setPending) }
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  const pendingUrl = useMemo(() => (pending ? URL.createObjectURL(pending) : null), [pending])
  const photo = preview ?? (category ? CATEGORY_PHOTO[category] : null)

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
      setSentId(report.spot_id)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  if (sentId && category) {
    const city = CITY_DAYS[category]
    return (
      <div className="sent">
        <div className="sent-mid">
          <span className="sent-photo" style={{ backgroundImage: photo ? `url(${photo})` : undefined }}>
            <span className="sent-check">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg>
            </span>
          </span>
          <div className="stack-tight" style={{ gap: 8, maxWidth: 300, textAlign: 'center' }}>
            <h1>On the map</h1>
            <p className="muted-15">
              {track === 'fix'
                ? `Neighbours can see it now. Next, report it to the city's repair service from its page.${city ? ` The city usually closes ${city.what} here within ${city.days} days.` : ''}`
                : 'Neighbours nearby can back it now. At 25 it becomes a formal petition to the Eixample District.'}
            </p>
          </div>
        </div>
        <button className="black-btn press" onClick={() => onOpen(sentId)}>{track === 'fix' ? 'Report it to the city' : 'See it'}</button>
        <button className="link muted" style={{ alignSelf: 'center' }} onClick={onBack}>Back to the map</button>
      </div>
    )
  }

  if (shooting) {
    return (
      <div className="camera">
        <video src={DEMO[story].camera} autoPlay muted playsInline onEnded={shot} aria-label="The phone camera taking a photo" />
        <button className="camera-skip" onClick={shot} aria-label="Skip to the photo" />
        <button className="round-btn camera-close" onClick={onBack} aria-label="Cancel and go back to the map">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0F1114" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
    )
  }

  // Nick's photo check (prototype screen 4b): the photo full screen, with Retake or Use photo.
  if (pending && pendingUrl) {
    return (
      <div className="review">
        <div className="review-photo" role="img" aria-label="The photo you just took" style={{ backgroundImage: `url(${pendingUrl})` }} />
        <div className="review-fade" aria-hidden="true" />
        <div className="review-body">
          <div className="stack-tight" style={{ gap: 6 }}>
            <h2 className="sheet-h">{track === 'fix' ? 'Can you see the problem clearly?' : 'Can you see the spot clearly?'}</h2>
            <span className="review-where">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.1-7-11.5a7 7 0 0 1 14 0C19 14.9 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
              {DEMO[story].where}
            </span>
          </div>
          <div className="row" style={{ gap: 10 }}>
            <button className="retake press" onClick={() => { setPending(null); setShooting(true) }}>Retake</button>
            <button className="use-photo press" onClick={() => { setFile(pending); setPending(null) }}>Use photo</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="note-page">
      <div className="note-photo" style={{ backgroundImage: preview ? `url(${preview})` : undefined }}>
        <button className="round-btn" onClick={onBack} aria-label="Discard and go back to the map">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0F1114" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      <div className="note-body">
        <label htmlFor="q-note" className="sheet-h">Add a note</label>
        <div className="chips">
          {(track === 'fix' ? FIX_CATEGORIES : CHANGE_CATEGORIES).map((c) => (
            <button key={c} className={`chip ${category === c ? 'on' : ''}`} aria-pressed={category === c} onClick={() => setCategory(c)}>
              {CATEGORY_EMOJI[c]} {CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
        <textarea id="q-note" rows={3} placeholder="What did you see?" value={note} onChange={(e) => setNote(e.target.value)} />
        {error && <span className="error small">{error}</span>}
        <span className="spacer" />
        <button className="black-btn press" disabled={busy || !category} onClick={send}>
          {busy ? 'Sending…' : !category ? 'Pick what it is' : track === 'fix' ? 'Put it on the map' : 'Ask neighbours to back it'}
        </button>
      </div>
    </div>
  )
}
