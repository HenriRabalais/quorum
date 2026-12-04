// Owner: Henri, from Nick's prototype (Following and You tabs): what a neighbour follows and has reported.
import { useEffect, useState } from 'react'
import { mySpots, onChanges, resetDemo } from '../../lib/api'
import type { Citizen, Spot } from '../../lib/types'
import { CATEGORY_PHOTO, progress } from '../../lib/steps'
import { signOut } from '../../lib/citizen'
import { SpotRow } from '../map/MapView'

function useMySpots(authorId: string) {
  const [spots, setSpots] = useState<Spot[] | null>(null)
  useEffect(() => {
    const load = () => mySpots(authorId).then(setSpots).catch(() => setSpots([]))
    load()
    return onChanges(load)
  }, [authorId])
  return spots
}

const Chevron = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8A919B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
)

export function Following({ citizen, onOpen }: { citizen: Citizen; onOpen: (id: string) => void }) {
  const spots = useMySpots(citizen.id)
  return (
    <div className="tab-page">
      <div className="stack-tight">
        <h1 className="page-h">Following</h1>
        <p className="muted-15">How the things you reported or backed are moving.</p>
      </div>
      {spots?.length === 0 && <p className="muted-15">Nothing yet. Back a spot on the map, or report something.</p>}
      {spots?.map((s) => <SpotRow key={s.id} spot={s} onOpen={onOpen} />)}
    </div>
  )
}

export function You({ citizen, onOpen, onAbout }: { citizen: Citizen; onOpen: (id: string) => void; onAbout: () => void }) {
  const spots = useMySpots(citizen.id)
  return (
    <div className="tab-page" style={{ gap: 28 }}>
      <div className="you-head">
        <span className="avatar" aria-hidden="true">{citizen.display_name.slice(0, 1).toUpperCase()}</span>
        <span className="stack-tight">
          <span className="page-h">{citizen.display_name}</span>
          <span className="muted-15">Dreta de l'Eixample neighbour</span>
        </span>
      </div>

      <div className="stack" style={{ gap: 16 }}>
        <h2 className="h15">Your reports</h2>
        {spots?.length === 0 && <p className="muted-15">None yet.</p>}
        {spots?.map((s) => (
          <button key={s.id} className="spot-row press" style={{ alignItems: 'center' }} onClick={() => onOpen(s.id)}>
            <span className="spot-photo" style={{ width: 64, height: 64, borderRadius: 14, backgroundImage: `url(${CATEGORY_PHOTO[s.category]})` }} aria-hidden="true" />
            <span className="spot-text">
              <span className="spot-title">{s.title}</span>
              <span className="muted-13">{progress(s).label}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="stack">
        <h2 className="h15">Settings</h2>
        <div className="settings">
          <div className="setting"><span>Language<span className="muted-13">English</span></span></div>
          <div className="setting"><span>Notifications<span className="muted-13">When the city replies, and when something you back reaches a step</span></span></div>
          <div className="setting"><span>Your name on petitions<span className="muted-13">Only the district sees it, once a petition reaches 25</span></span></div>
          <button className="setting" onClick={onAbout}><span>About Quorum</span><Chevron /></button>
          <button className="setting" onClick={() => resetDemo().then(() => location.reload())}><span>Reset the demo</span><Chevron /></button>
          <button className="setting" onClick={() => { signOut(); location.reload() }}><span>Sign out</span><Chevron /></button>
        </div>
      </div>
    </div>
  )
}
