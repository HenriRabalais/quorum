// Owner: Alexis. Add a photo or text note to a spot. Voice recording is the next step to build here.
import { useState } from 'react'
import { addReport, uploadMedia } from '../../lib/api'
import type { ReportKind, Spot } from '../../lib/types'

export function Capture({ spot, authorId, onDone }: { spot: Spot; authorId?: string; onDone: () => void }) {
  const [kind, setKind] = useState<ReportKind>('text')
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit() {
    setBusy(true)
    try {
      const mediaUrl = file ? await uploadMedia(file, file.name.split('.').pop() ?? 'bin') : undefined
      await addReport({ kind, lat: spot.lat, lng: spot.lng, category: spot.category, text, mediaUrl, authorId, spotId: spot.id })
      onDone()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card stack">
      <div className="row">
        {(['photo', 'voice', 'text'] as const).map((k) => (
          <button key={k} className={k === kind ? 'primary' : ''} onClick={() => setKind(k)}>{k}</button>
        ))}
      </div>
      {kind === 'photo' && <input type="file" accept="image/*" capture="environment" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />}
      {kind === 'voice' && <p className="muted">Voice recording goes here (MediaRecorder).</p>}
      <textarea placeholder={kind === 'photo' ? 'Caption' : 'What should change here?'} value={text} onChange={(e) => setText(e.target.value)} />
      <button className="primary" disabled={busy || (!text && !file)} onClick={submit}>Add to spot</button>
    </div>
  )
}
