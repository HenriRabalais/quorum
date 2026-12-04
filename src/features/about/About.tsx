// Owner: Henri. What Quorum is for: the mission page, with a reset for demo rehearsals at the bottom.
import { useState } from 'react'
import { resetDemo } from '../../lib/api'

export function About({ onBack }: { onBack: () => void }) {
  const [reset, setReset] = useState('')
  return (
    <div className="stack">
      <button className="link" onClick={onBack}>← Back</button>
      <h2>About Quorum</h2>
      <p>Quorum helps neighbours improve the place they live, together with the city.</p>

      <div className="card stack-tight">
        <strong>Start with what you see.</strong>
        <p>
          A photo, a voice note or a few words adds your voice to a place on the map. Neighbours who care about the
          same corner find each other there.
        </p>
      </div>

      <div className="card stack-tight">
        <strong>Turn voices into a proposal.</strong>
        <p>
          When enough neighbours back a place, Quorum drafts a formal proposal to the district. It includes your
          evidence, the city's own records for that spot and the deadlines the law sets for an answer.
        </p>
      </div>

      <div className="card stack-tight">
        <strong>Work with the city, not around it.</strong>
        <p>
          Repairs go to the city's own incident service. Bigger changes go to the district, the neighbourhood council
          and the city's participation platform, decidim.barcelona. Quorum brings people and evidence to those
          channels.
        </p>
      </div>

      <div className="card stack-tight">
        <strong>See where things stand.</strong>
        <p>
          Every proposal shows who received it, when the answer is due and what happened next. Coming next: what
          fixes cost, how long they take and where the district's budget goes.
        </p>
      </div>

      <div className="card stack-tight">
        <strong>Build, not just report.</strong>
        <p>
          A better street is something we make together: residents, neighbourhood associations and the people who
          run the city.
        </p>
      </div>

      <button
        className="link muted small"
        onClick={() =>
          resetDemo()
            .then(() => setReset('The demo corner is back to 24 voices.'))
            .catch((e) => setReset(`Couldn't reset: ${e.message}`))
        }
      >
        Reset the demo
      </button>
      {reset && <span className="muted small">{reset}</span>}
    </div>
  )
}
